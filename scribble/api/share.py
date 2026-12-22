import frappe
from frappe import _

from scribble.api import check_app_permission
from scribble.scribble.doctype.scribble_space.scribble_space import _is_privileged

VALID_PERMISSIONS = ("View", "Comment", "Edit")
VALID_SHARE_TYPES = ("User", "Role")


def _require_app_permission():
	if not check_app_permission():
		frappe.throw(_("You are not permitted to access Scribble."), frappe.PermissionError)


def _require_manage_share(space_name: str):
	doc = frappe.get_doc("Scribble Space", space_name)
	user = frappe.session.user
	if not (_is_privileged(user) or doc.owner == user):
		frappe.throw(_("Only the space owner or an administrator can manage sharing."), frappe.PermissionError)
	return doc


@frappe.whitelist()
def list_shares(space: str):
	"""List granular User/Role shares for a Scribble Space."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", space)
	doc.check_permission("read")
	rows = frappe.get_all(
		"Scribble Share",
		filters={"space": space},
		fields=["name", "space", "share_type", "user", "role", "permission", "modified"],
		order_by="creation asc",
	)
	for row in rows:
		if row.get("share_type") == "User" and row.get("user"):
			user_info = frappe.db.get_value("User", row["user"], ["full_name", "user_image"], as_dict=True)
			if user_info:
				row["display_name"] = user_info.full_name or row["user"]
				row["user_image"] = user_info.user_image
		else:
			row["display_name"] = row.get("role") or ""
	return rows


@frappe.whitelist(methods=["POST"])
def add_share(
	space: str,
	share_type: str,
	permission: str = "View",
	user: str | None = None,
	role: str | None = None,
):
	"""Grant a User or Role access to a Scribble Space."""
	_require_app_permission()
	_require_manage_share(space)
	if share_type not in VALID_SHARE_TYPES:
		frappe.throw(_("Invalid share type. Must be 'User' or 'Role'."))
	if permission not in VALID_PERMISSIONS:
		frappe.throw(_("Invalid permission. Must be 'View', 'Comment', or 'Edit'."))

	filters: dict[str, str] = {"space": space, "share_type": share_type}
	if share_type == "User":
		if not user:
			frappe.throw(_("User is required."))
		filters["user"] = user
	else:
		if not role:
			frappe.throw(_("Role is required."))
		filters["role"] = role

	existing = frappe.db.get_value("Scribble Share", filters, "name")
	if existing:
		doc = frappe.get_doc("Scribble Share", existing)
		doc.permission = permission
		doc.save(ignore_permissions=True)
	else:
		doc = frappe.get_doc(
			{
				"doctype": "Scribble Share",
				"space": space,
				"share_type": share_type,
				"user": user if share_type == "User" else None,
				"role": role if share_type == "Role" else None,
				"permission": permission,
			}
		)
		doc.insert(ignore_permissions=True)

	display_name = doc.role or doc.user or ""
	user_image = None
	if doc.share_type == "User" and doc.user:
		user_info = frappe.db.get_value("User", doc.user, ["full_name", "user_image"], as_dict=True)
		if user_info:
			display_name = user_info.full_name or doc.user
			user_image = user_info.user_image
	return {
		"name": doc.name,
		"space": doc.space,
		"share_type": doc.share_type,
		"user": doc.user,
		"role": doc.role,
		"permission": doc.permission,
		"display_name": display_name,
		"user_image": user_image,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def update_share(name: str, permission: str):
	"""Update the permission level of an existing Scribble Share."""
	_require_app_permission()
	if permission not in VALID_PERMISSIONS:
		frappe.throw(_("Invalid permission. Must be 'View', 'Comment', or 'Edit'."))
	doc = frappe.get_doc("Scribble Share", name)
	_require_manage_share(doc.space)
	doc.permission = permission
	doc.save(ignore_permissions=True)
	return {"name": doc.name, "permission": doc.permission, "modified": doc.modified}


@frappe.whitelist(methods=["POST"])
def remove_share(name: str):
	"""Revoke a Scribble Share entry."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Share", name)
	_require_manage_share(doc.space)
	frappe.delete_doc("Scribble Share", name, ignore_permissions=True)
	return {"deleted": name}


@frappe.whitelist()
def search_share_targets(share_type: str = "User", query: str = ""):
	"""Search enabled System Users or Roles for the sharing dialog."""
	_require_app_permission()
	q = (query or "").strip()
	if share_type == "Role":
		filters: dict = {"disabled": 0}
		if q:
			filters["name"] = ["like", f"%{q}%"]
		roles = frappe.get_all("Role", filters=filters, fields=["name"], order_by="name asc", limit=15)
		return [{"value": r.name, "label": r.name} for r in roles]

	or_filters = None
	if q:
		or_filters = [["full_name", "like", f"%{q}%"], ["name", "like", f"%{q}%"]]
	users = frappe.get_all(
		"User",
		filters={"enabled": 1, "name": ["not in", ["Guest"]]},
		or_filters=or_filters,
		fields=["name", "full_name", "user_image"],
		order_by="full_name asc",
		limit=15,
	)
	return [
		{
			"value": u.name,
			"label": u.full_name or u.name,
			"subtitle": u.name,
			"image": u.user_image,
		}
		for u in users
	]
