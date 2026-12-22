import json

import frappe
from frappe import _
from frappe.utils import now_datetime

from scribble.api import check_app_permission

LIST_FIELDS = [
	"name",
	"title",
	"status",
	"schema_version",
	"is_public",
	"owner",
	"last_edited_by",
	"last_edited_at",
	"creation",
	"modified",
]

DEFAULT_CANVAS_META = {
	"theme": "light",
	"grid": {
		"visible": True,
		"size": 20,
		"style": "dots",
	},
}


def _extract_canvas_meta(scene_json: str | dict | None) -> dict:
	if not scene_json:
		return {
			"theme": DEFAULT_CANVAS_META["theme"],
			"grid": dict(DEFAULT_CANVAS_META["grid"]),
		}
	try:
		data = json.loads(scene_json) if isinstance(scene_json, str) else scene_json
	except (TypeError, ValueError):
		return {
			"theme": DEFAULT_CANVAS_META["theme"],
			"grid": dict(DEFAULT_CANVAS_META["grid"]),
		}
	if not isinstance(data, dict):
		return {
			"theme": DEFAULT_CANVAS_META["theme"],
			"grid": dict(DEFAULT_CANVAS_META["grid"]),
		}
	meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
	raw_grid = meta.get("grid") if isinstance(meta.get("grid"), dict) else {}
	theme = meta.get("theme") if meta.get("theme") in ("light", "dark") else "light"
	style = raw_grid.get("style") if raw_grid.get("style") in ("dots", "lines", "none") else "dots"
	size = raw_grid.get("size")
	if not isinstance(size, (int, float)) or size <= 0:
		size = 20
	visible = bool(raw_grid.get("visible", style != "none"))
	return {
		"theme": theme,
		"grid": {
			"visible": visible,
			"size": size,
			"style": style,
		},
	}


def _require_app_permission():
	if not check_app_permission():
		frappe.throw(_("You are not permitted to access Scribble."), frappe.PermissionError)


def _normalize_scene_json(scene_json: str | dict | None) -> str:
	if scene_json is None or scene_json == "":
		return ""
	if isinstance(scene_json, dict):
		return json.dumps(scene_json)
	if isinstance(scene_json, str):
		try:
			json.loads(scene_json)
		except ValueError:
			frappe.throw(_("Invalid scene JSON payload."))
		return scene_json
	frappe.throw(_("Unsupported scene payload type."))


@frappe.whitelist()
def list_spaces(search: str | None = None):
	"""List Scribble Spaces accessible to the current user (without full scene JSON payload)."""
	_require_app_permission()
	filters = {}
	if search and search.strip():
		filters["title"] = ["like", f"%{search.strip()}%"]
	rows = frappe.get_list(
		"Scribble Space",
		fields=[*LIST_FIELDS, "scene_json"],
		filters=filters,
		order_by="last_edited_at desc, modified desc",
		limit_page_length=100,
	)
	for row in rows:
		row["canvas_meta"] = _extract_canvas_meta(row.pop("scene_json", None))
	return rows


@frappe.whitelist()
def get_space(name: str):
	"""Fetch a single Scribble Space with its scene JSON."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("read")
	return {
		"name": doc.name,
		"title": doc.title,
		"status": doc.status,
		"schema_version": doc.schema_version,
		"is_public": doc.is_public,
		"share_token": doc.share_token,
		"owner": doc.owner,
		"last_edited_by": doc.last_edited_by,
		"last_edited_at": doc.last_edited_at,
		"creation": doc.creation,
		"modified": doc.modified,
		"scene_json": doc.scene_json or "",
	}


@frappe.whitelist(methods=["POST"])
def create_space(title: str = "Untitled", scene_json: str | dict | None = None):
	"""Create a new Scribble Space."""
	_require_app_permission()
	doc = frappe.get_doc(
		{
			"doctype": "Scribble Space",
			"title": (title or "").strip() or "Untitled",
			"schema_version": 2,
			"scene_json": _normalize_scene_json(scene_json),
		}
	)
	doc.insert()
	return {
		"name": doc.name,
		"title": doc.title,
		"status": doc.status,
		"schema_version": doc.schema_version,
		"is_public": doc.is_public,
		"owner": doc.owner,
		"last_edited_by": doc.last_edited_by,
		"last_edited_at": doc.last_edited_at,
		"creation": doc.creation,
		"modified": doc.modified,
		"canvas_meta": _extract_canvas_meta(doc.scene_json),
	}


@frappe.whitelist(methods=["POST"])
def save_space(name: str, scene_json: str | dict, title: str | None = None):
	"""Save scene JSON (and optionally title) for an existing Scribble Space."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	doc.scene_json = _normalize_scene_json(scene_json)
	if title is not None:
		doc.title = title.strip() or doc.title
	doc.last_edited_by = frappe.session.user
	doc.last_edited_at = now_datetime()
	doc.save()
	return {
		"name": doc.name,
		"title": doc.title,
		"last_edited_by": doc.last_edited_by,
		"last_edited_at": doc.last_edited_at,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def rename_space(name: str, title: str):
	"""Rename a Scribble Space."""
	_require_app_permission()
	clean = (title or "").strip()
	if not clean:
		frappe.throw(_("Space title cannot be empty."))
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	doc.title = clean
	doc.save()
	return {
		"name": doc.name,
		"title": doc.title,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def duplicate_space(name: str):
	"""Duplicate an accessible Scribble Space."""
	_require_app_permission()
	src = frappe.get_doc("Scribble Space", name)
	src.check_permission("read")
	copy = frappe.get_doc(
		{
			"doctype": "Scribble Space",
			"title": f"{src.title} (Copy)",
			"schema_version": src.schema_version or 2,
			"scene_json": src.scene_json or "",
		}
	)
	copy.insert()
	return {
		"name": copy.name,
		"title": copy.title,
		"status": copy.status,
		"schema_version": copy.schema_version,
		"is_public": copy.is_public,
		"owner": copy.owner,
		"last_edited_by": copy.last_edited_by,
		"last_edited_at": copy.last_edited_at,
		"creation": copy.creation,
		"modified": copy.modified,
		"canvas_meta": _extract_canvas_meta(copy.scene_json),
	}


@frappe.whitelist(methods=["POST"])
def delete_space(name: str):
	"""Delete a Scribble Space."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("delete")
	frappe.delete_doc("Scribble Space", name)
	return {"deleted": name}
