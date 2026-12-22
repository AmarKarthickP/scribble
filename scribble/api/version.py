import json

import frappe
from frappe import _
from frappe.utils import now_datetime

from scribble.api import check_app_permission
from scribble.scribble.doctype.scribble_space.scribble_space import _compute_node_count

SCENE_FILE_OFFLOAD_BYTES = 512 * 1024


def _require_app_permission():
	if not check_app_permission():
		frappe.throw(_("You are not permitted to access Scribble."), frappe.PermissionError)


def read_scene_payload(scene_json: str | None, scene_file: str | None) -> str:
	if scene_json:
		return scene_json
	if scene_file:
		try:
			file_doc = frappe.get_doc("File", {"file_url": scene_file})
			content = file_doc.get_content()
			if isinstance(content, bytes):
				return content.decode("utf-8")
			return str(content or "")
		except Exception:
			return ""
	return ""


def create_version_snapshot(
	space_doc,
	label: str | None = None,
	is_auto: bool = False,
	scene_json: str | None = None,
):
	payload = scene_json if scene_json is not None else read_scene_payload(space_doc.scene_json, space_doc.scene_file)
	last_num = (
		frappe.db.get_value(
			"Scribble Space Version",
			{"space": space_doc.name},
			"version_number",
			order_by="version_number desc",
		)
		or 0
	)
	next_num = int(last_num) + 1
	node_count = _compute_node_count(payload)
	version_doc = frappe.get_doc(
		{
			"doctype": "Scribble Space Version",
			"space": space_doc.name,
			"version_number": next_num,
			"label": (label or "").strip() or (f"Auto snapshot v{next_num}" if is_auto else f"Version {next_num}"),
			"is_auto": 1 if is_auto else 0,
			"node_count": node_count,
			"created_by": frappe.session.user,
			"scene_json": payload if len(payload.encode("utf-8")) <= SCENE_FILE_OFFLOAD_BYTES else "",
		}
	)
	version_doc.insert(ignore_permissions=True)
	if len(payload.encode("utf-8")) > SCENE_FILE_OFFLOAD_BYTES:
		file_doc = frappe.get_doc(
			{
				"doctype": "File",
				"file_name": f"{space_doc.name}-v{next_num}.scribble.json",
				"attached_to_doctype": "Scribble Space Version",
				"attached_to_name": version_doc.name,
				"is_private": 1,
				"content": payload.encode("utf-8"),
			}
		)
		file_doc.insert(ignore_permissions=True)
		version_doc.db_set("scene_file", file_doc.file_url, update_modified=False)
	return version_doc


@frappe.whitelist()
def list_versions(space: str):
	"""List version history snapshots for a Scribble Space."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", space)
	doc.check_permission("read")
	rows = frappe.get_all(
		"Scribble Space Version",
		filters={"space": space},
		fields=["name", "space", "version_number", "label", "is_auto", "node_count", "created_by", "creation"],
		order_by="version_number desc",
		limit_page_length=100,
	)
	for row in rows:
		if row.get("created_by"):
			row["created_by_name"] = frappe.db.get_value("User", row["created_by"], "full_name") or row["created_by"]
	return rows


@frappe.whitelist(methods=["POST"])
def create_version(space: str, label: str | None = None):
	"""Create a manual named snapshot of the current Scribble Space state."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", space)
	doc.check_permission("write")
	version_doc = create_version_snapshot(doc, label=label, is_auto=False)
	return {
		"name": version_doc.name,
		"space": version_doc.space,
		"version_number": version_doc.version_number,
		"label": version_doc.label,
		"is_auto": version_doc.is_auto,
		"node_count": version_doc.node_count,
		"created_by": version_doc.created_by,
		"created_by_name": frappe.db.get_value("User", version_doc.created_by, "full_name") or version_doc.created_by,
		"creation": version_doc.creation,
	}


@frappe.whitelist(methods=["POST"])
def restore_version(name: str):
	"""Restore a Scribble Space to a previous snapshot (creating a safety backup first)."""
	_require_app_permission()
	version_doc = frappe.get_doc("Scribble Space Version", name)
	space_doc = frappe.get_doc("Scribble Space", version_doc.space)
	space_doc.check_permission("write")

	target_json = read_scene_payload(version_doc.scene_json, version_doc.scene_file)
	if not target_json:
		frappe.throw(_("Selected version has no scene data."))
	try:
		parsed = json.loads(target_json)
	except ValueError:
		frappe.throw(_("Selected version contains invalid JSON."))

	# Safety auto-snapshot of current state before restoring
	create_version_snapshot(
		space_doc,
		label=f"Before restoring v{version_doc.version_number}",
		is_auto=True,
	)

	space_doc.scene_json = target_json
	space_doc.node_count = len(parsed.get("items", {})) if isinstance(parsed, dict) else 0
	space_doc.last_edited_by = frappe.session.user
	space_doc.last_edited_at = now_datetime()
	space_doc.save()

	return {
		"name": space_doc.name,
		"title": space_doc.title,
		"scene_json": target_json,
		"restored_version": version_doc.version_number,
		"modified": space_doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def delete_version(name: str):
	"""Delete a version snapshot."""
	_require_app_permission()
	version_doc = frappe.get_doc("Scribble Space Version", name)
	space_doc = frappe.get_doc("Scribble Space", version_doc.space)
	space_doc.check_permission("write")
	frappe.delete_doc("Scribble Space Version", name, ignore_permissions=True)
	return {"deleted": name}
