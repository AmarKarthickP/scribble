import frappe
from frappe import _
from frappe.model.document import Document


def _is_privileged(user: str) -> bool:
	return user == "Administrator" or "System Manager" in frappe.get_roles(user)


class ScribbleFolder(Document):
	def validate(self):
		self.folder_name = (self.folder_name or "").strip()
		if not self.folder_name:
			frappe.throw(_("Folder name cannot be empty."))
		if self.parent_folder and self.parent_folder == self.name:
			frappe.throw(_("A folder cannot be its own parent."))


def get_permission_query_conditions(user: str | None = None) -> str:
	user = user or frappe.session.user
	if user == "Guest":
		return "1=0"
	if _is_privileged(user):
		return ""
	return f"`tabScribble Folder`.owner = {frappe.db.escape(user)}"


def has_permission(doc: Document, ptype: str = "read", user: str | None = None) -> bool:
	user = user or frappe.session.user
	if user == "Guest":
		return False
	if _is_privileged(user):
		return True
	if ptype == "create":
		return frappe.db.get_value("User", user, "user_type") == "System User"
	return doc.owner == user
