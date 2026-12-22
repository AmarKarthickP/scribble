import json
import secrets

import frappe
from frappe.model.document import Document
from frappe.utils import now_datetime


def _is_privileged(user: str) -> bool:
	return user == "Administrator" or "System Manager" in frappe.get_roles(user)


def _compute_node_count(scene_json: str | None) -> int:
	if not scene_json:
		return 0
	try:
		data = json.loads(scene_json) if isinstance(scene_json, str) else scene_json
	except (TypeError, ValueError):
		return 0
	if isinstance(data, dict) and isinstance(data.get("items"), dict):
		return len(data["items"])
	return 0


def _get_user_share_permission(space_name: str, user: str) -> str | None:
	"""Return highest permission ('Edit' > 'Comment' > 'View') granted via Scribble Share."""
	if not space_name or not user or user == "Guest":
		return None
	roles = frappe.get_roles(user)
	rank = {"View": 1, "Comment": 2, "Edit": 3}
	best: str | None = None

	user_perms = frappe.get_all(
		"Scribble Share",
		filters={"space": space_name, "share_type": "User", "user": user},
		pluck="permission",
	)
	role_perms = (
		frappe.get_all(
			"Scribble Share",
			filters={"space": space_name, "share_type": "Role", "role": ["in", roles]},
			pluck="permission",
		)
		if roles
		else []
	)
	for perm in [*user_perms, *role_perms]:
		if best is None or rank.get(perm, 0) > rank.get(best, 0):
			best = perm
	return best


class ScribbleSpace(Document):
	def before_insert(self):
		if not self.share_token:
			self.share_token = secrets.token_urlsafe(16)
		if not self.title:
			self.title = "Untitled"
		if not self.schema_version:
			self.schema_version = 2
		if self.scene_json:
			self.node_count = _compute_node_count(self.scene_json)
		self.last_edited_by = frappe.session.user
		self.last_edited_at = now_datetime()

	def validate(self):
		self.title = (self.title or "").strip() or "Untitled"
		if self.scene_json:
			self.node_count = _compute_node_count(self.scene_json)
		self.last_edited_by = frappe.session.user
		self.last_edited_at = now_datetime()


def get_permission_query_conditions(user: str | None = None) -> str:
	user = user or frappe.session.user
	if user == "Guest":
		return "1=0"
	if _is_privileged(user):
		return ""
	escaped_user = frappe.db.escape(user)
	roles = frappe.get_roles(user)
	if roles:
		escaped_roles = ", ".join(frappe.db.escape(r) for r in roles)
		role_clause = f"OR (`ss`.share_type = 'Role' AND `ss`.role IN ({escaped_roles}))"
	else:
		role_clause = ""
	return (
		f"(`tabScribble Space`.owner = {escaped_user} "
		f"OR EXISTS (SELECT 1 FROM `tabScribble Share` `ss` "
		f"WHERE `ss`.space = `tabScribble Space`.name "
		f"AND ((`ss`.share_type = 'User' AND `ss`.user = {escaped_user}) {role_clause})))"
	)


def has_permission(doc: Document, ptype: str = "read", user: str | None = None) -> bool:
	user = user or frappe.session.user
	if user == "Guest":
		return ptype == "read" and bool(doc.is_public)
	if _is_privileged(user):
		return True
	if ptype == "create":
		return frappe.db.get_value("User", user, "user_type") == "System User"
	if doc.owner == user:
		return True
	share_perm = _get_user_share_permission(doc.name, user)
	if not share_perm:
		return False
	if ptype == "read":
		return share_perm in ("View", "Comment", "Edit")
	if ptype == "write":
		return share_perm == "Edit"
	# Only owner or privileged users may delete/share
	return False
