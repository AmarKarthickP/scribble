import json
import secrets

import frappe
from frappe import _
from frappe.utils import now_datetime

from scribble.api import check_app_permission
from scribble.api.version import (
	SCENE_FILE_OFFLOAD_BYTES,
	create_version_snapshot,
	read_scene_payload,
)

LIST_FIELDS = [
	"name",
	"title",
	"status",
	"folder",
	"is_favorite",
	"published_version",
	"node_count",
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
def list_spaces(
	search: str | None = None,
	folder: str | None = None,
	favorites_only: int | bool = 0,
):
	"""List Scribble Spaces accessible to the current user (without full scene JSON payload)."""
	_require_app_permission()
	filters: dict = {}
	if search and search.strip():
		filters["title"] = ["like", f"%{search.strip()}%"]
	if folder == "__unfiled__":
		filters["folder"] = ["is", "not set"]
	elif folder:
		filters["folder"] = folder
	if frappe.utils.cint(favorites_only):
		filters["is_favorite"] = 1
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
		"folder": doc.folder,
		"is_favorite": doc.is_favorite,
		"published_version": doc.published_version,
		"node_count": doc.node_count,
		"schema_version": doc.schema_version,
		"is_public": doc.is_public,
		"share_token": doc.share_token,
		"owner": doc.owner,
		"last_edited_by": doc.last_edited_by,
		"last_edited_at": doc.last_edited_at,
		"creation": doc.creation,
		"modified": doc.modified,
		"scene_json": read_scene_payload(doc.scene_json, doc.scene_file),
	}


@frappe.whitelist(methods=["POST"])
def create_space(
	title: str = "Untitled",
	scene_json: str | dict | None = None,
	folder: str | None = None,
):
	"""Create a new Scribble Space."""
	_require_app_permission()
	if folder:
		folder_doc = frappe.get_doc("Scribble Folder", folder)
		folder_doc.check_permission("write")
	doc = frappe.get_doc(
		{
			"doctype": "Scribble Space",
			"title": (title or "").strip() or "Untitled",
			"folder": folder or None,
			"schema_version": 2,
			"scene_json": _normalize_scene_json(scene_json),
		}
	)
	doc.insert()
	return {
		"name": doc.name,
		"title": doc.title,
		"status": doc.status,
		"folder": doc.folder,
		"is_favorite": doc.is_favorite,
		"published_version": doc.published_version,
		"node_count": doc.node_count,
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
	payload = _normalize_scene_json(scene_json)
	if len(payload.encode("utf-8")) > SCENE_FILE_OFFLOAD_BYTES:
		file_doc = frappe.get_doc(
			{
				"doctype": "File",
				"file_name": f"{doc.name}-scene.scribble.json",
				"attached_to_doctype": "Scribble Space",
				"attached_to_name": doc.name,
				"is_private": 1,
				"content": payload.encode("utf-8"),
			}
		)
		file_doc.insert(ignore_permissions=True)
		doc.scene_file = file_doc.file_url
		doc.scene_json = ""
	else:
		doc.scene_json = payload
		doc.scene_file = None
	if title is not None:
		doc.title = title.strip() or doc.title
	try:
		parsed = json.loads(payload) if payload else {}
		doc.node_count = len(parsed.get("items", {})) if isinstance(parsed, dict) else 0
	except ValueError:
		pass
	doc.last_edited_by = frappe.session.user
	doc.last_edited_at = now_datetime()
	doc.save()
	return {
		"name": doc.name,
		"title": doc.title,
		"node_count": doc.node_count,
		"last_edited_by": doc.last_edited_by,
		"last_edited_at": doc.last_edited_at,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def toggle_favorite(name: str, is_favorite: int | bool = 1):
	"""Pin or unpin a Scribble Space as favorite."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	doc.is_favorite = 1 if frappe.utils.cint(is_favorite) else 0
	doc.save()
	return {"name": doc.name, "is_favorite": doc.is_favorite, "modified": doc.modified}


@frappe.whitelist(methods=["POST"])
def move_to_folder(name: str, folder: str | None = None):
	"""Move a Scribble Space into a Scribble Folder (or remove from folder)."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	if folder:
		folder_doc = frappe.get_doc("Scribble Folder", folder)
		folder_doc.check_permission("write")
	doc.folder = folder or None
	doc.save()
	return {"name": doc.name, "folder": doc.folder, "modified": doc.modified}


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


def _is_public_sharing_enabled() -> bool:
	val = frappe.db.get_single_value("Scribble Settings", "enable_public_sharing")
	return True if val is None else bool(frappe.utils.cint(val))


@frappe.whitelist(methods=["POST"])
def update_share_settings(name: str, is_public: int | bool = 0):
	"""Toggle public read-only link sharing for a Scribble Space."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	enable_public = 1 if frappe.utils.cint(is_public) else 0
	if enable_public and not _is_public_sharing_enabled():
		frappe.throw(_("Public sharing is disabled in Scribble Settings."), frappe.PermissionError)
	doc.is_public = enable_public
	if not doc.share_token:
		doc.share_token = secrets.token_urlsafe(16)
	doc.save()
	return {
		"name": doc.name,
		"is_public": doc.is_public,
		"share_token": doc.share_token,
		"status": doc.status,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def regenerate_share_token(name: str):
	"""Rotate the share token for a Scribble Space, invalidating the previous link."""
	_require_app_permission()
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	doc.share_token = secrets.token_urlsafe(16)
	doc.save()
	return {
		"name": doc.name,
		"is_public": doc.is_public,
		"share_token": doc.share_token,
		"modified": doc.modified,
	}


@frappe.whitelist(methods=["POST"])
def publish_space(name: str, status: str = "Published", is_public: int | bool | None = None):
	"""Set the publish status (Draft or Published) of a Scribble Space."""
	_require_app_permission()
	if status not in ("Draft", "Published"):
		frappe.throw(_("Invalid status. Must be 'Draft' or 'Published'."))
	doc = frappe.get_doc("Scribble Space", name)
	doc.check_permission("write")
	doc.status = status
	if is_public is not None:
		enable_public = 1 if frappe.utils.cint(is_public) else 0
		if enable_public and not _is_public_sharing_enabled():
			frappe.throw(_("Public sharing is disabled in Scribble Settings."), frappe.PermissionError)
		doc.is_public = enable_public
	if not doc.share_token:
		doc.share_token = secrets.token_urlsafe(16)
	if status == "Published":
		version_doc = create_version_snapshot(doc, label="Published snapshot", is_auto=True)
		doc.published_version = version_doc.version_number
	doc.save()
	return {
		"name": doc.name,
		"status": doc.status,
		"is_public": doc.is_public,
		"share_token": doc.share_token,
		"published_version": doc.published_version,
		"modified": doc.modified,
	}


@frappe.whitelist(allow_guest=True)  # nosemgrep: guest-whitelisted-method
def get_public_space(token: str):
	"""Fetch a publicly shared Scribble Space by share token (read-only)."""
	clean = (token or "").strip()
	if not clean:
		frappe.throw(_("Share token is required."), frappe.PermissionError)
	if not _is_public_sharing_enabled():
		frappe.throw(_("Public sharing is disabled."), frappe.PermissionError)
	row = frappe.db.get_value(
		"Scribble Space",
		{"share_token": clean, "is_public": 1},
		[
			"name",
			"title",
			"status",
			"schema_version",
			"is_public",
			"owner",
			"last_edited_at",
			"modified",
			"scene_json",
			"scene_file",
		],
		as_dict=True,
	)
	if not row:
		frappe.throw(_("This shared space is unavailable or private."), frappe.PermissionError)
	row["scene_json"] = read_scene_payload(row.get("scene_json"), row.pop("scene_file", None))
	return row
