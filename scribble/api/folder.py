import frappe
from frappe import _

from scribble.api import check_app_permission


def _require_app_permission():
	if not check_app_permission():
		frappe.throw(_("You are not permitted to access Scribble."), frappe.PermissionError)


@frappe.whitelist()
def list_folders():
	"""List Scribble Folders accessible to the current user."""
	_require_app_permission()
	return frappe.get_list(
		"Scribble Folder",
		fields=["name", "folder_name", "parent_folder", "color", "owner", "modified"],
		order_by="folder_name asc",
		limit_page_length=200,
	)


@frappe.whitelist(methods=["POST"])
def create_folder(folder_name: str, parent_folder: str | None = None, color: str = "#6b7280"):
	"""Create a new Scribble Folder."""
	_require_app_permission()
	clean = (folder_name or "").strip()
	if not clean:
		frappe.throw(_("Folder name cannot be empty."))
	if parent_folder:
		parent = frappe.get_doc("Scribble Folder", parent_folder)
		parent.check_permission("write")
	doc = frappe.get_doc(
		{
			"doctype": "Scribble Folder",
			"folder_name": clean,
			"parent_folder": parent_folder or None,
			"color": color or "#6b7280",
		}
	)
	doc.insert()
	return {
		"name": doc.name,
		"folder_name": doc.folder_name,
		"parent_folder": doc.parent_folder,
		"color": doc.color,
		"owner": doc.owner,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def rename_folder(name: str, folder_name: str, color: str | None = None):
	"""Rename a Scribble Folder."""
	_require_app_permission()
	clean = (folder_name or "").strip()
	if not clean:
		frappe.throw(_("Folder name cannot be empty."))
	doc = frappe.get_doc("Scribble Folder", name)
	doc.check_permission("write")
	doc.folder_name = clean
	if color:
		doc.color = color
	doc.save()
	return {
		"name": doc.name,
		"folder_name": doc.folder_name,
		"parent_folder": doc.parent_folder,
		"color": doc.color,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def delete_folder(name: str):
	"""Delete a Scribble Folder and unassign spaces inside it."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Folder", name)
	doc.check_permission("delete")
	spaces = frappe.get_all("Scribble Space", filters={"folder": name}, pluck="name")
	for space_name in spaces:
		frappe.db.set_value("Scribble Space", space_name, "folder", None, update_modified=False)
	children = frappe.get_all("Scribble Folder", filters={"parent_folder": name}, pluck="name")
	for child_name in children:
		frappe.db.set_value(
			"Scribble Folder", child_name, "parent_folder", doc.parent_folder or None, update_modified=False
		)
	frappe.delete_doc("Scribble Folder", name)
	return {"deleted": name}
