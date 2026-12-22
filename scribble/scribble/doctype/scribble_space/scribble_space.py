import secrets

import frappe
from frappe.model.document import Document
from frappe.utils import now_datetime


def _is_privileged(user: str) -> bool:
	return user == "Administrator" or "System Manager" in frappe.get_roles(user)


class ScribbleSpace(Document):
	def before_insert(self):
		if not self.share_token:
			self.share_token = secrets.token_urlsafe(16)
		if not self.title:
			self.title = "Untitled"
		if not self.schema_version:
			self.schema_version = 2
		self.last_edited_by = frappe.session.user
		self.last_edited_at = now_datetime()

	def validate(self):
		self.title = (self.title or "").strip() or "Untitled"
		self.last_edited_by = frappe.session.user
		self.last_edited_at = now_datetime()


def get_permission_query_conditions(user: str | None = None) -> str:
	user = user or frappe.session.user
	if user == "Guest":
		return "1=0"
	if _is_privileged(user):
		return ""
	return f"`tabScribble Space`.owner = {frappe.db.escape(user)}"


def has_permission(doc: Document, ptype: str = "read", user: str | None = None) -> bool:
	user = user or frappe.session.user
	if user == "Guest":
		return ptype == "read" and bool(doc.is_public)
	if _is_privileged(user):
		return True
	if ptype == "create":
		return frappe.db.get_value("User", user, "user_type") == "System User"
	return doc.owner == user
