import frappe
from frappe import _
from frappe.translate import get_messages_for_boot, get_translated_doctypes
from frappe.utils import cint, get_system_timezone

from scribble.api import check_app_permission

no_cache = 1


def get_context(context):
	frappe.db.commit()  # nosemgrep
	context.boot = get_boot()
	return context


@frappe.whitelist(methods=["POST"], allow_guest=True)  # nosemgrep: guest-whitelisted-method
def get_context_for_dev():
	if not frappe.conf.developer_mode:
		frappe.throw(_("This method is only meant for developer mode"))
	return get_boot()


def get_boot():
	is_guest = frappe.session.user == "Guest"
	settings = frappe.get_single("Scribble Settings")
	return frappe._dict(
		{
			"frappe_version": frappe.__version__,
			"default_route": "/scribble",
			"site_name": frappe.local.site,
			"socketio_port": frappe.conf.socketio_port,
			"read_only_mode": frappe.flags.read_only,
			"csrf_token": frappe.sessions.get_csrf_token(),
			"setup_complete": cint(frappe.get_system_settings("setup_complete")),
			"sysdefaults": frappe.defaults.get_defaults() if not is_guest else {},
			"has_app_permission": check_app_permission(),
			"scribble_settings": {
				"enable_public_sharing": bool(cint(settings.enable_public_sharing)),
				"self_hosted_fonts_only": bool(cint(settings.self_hosted_fonts_only)),
				"enable_realtime_cursors": bool(cint(settings.enable_realtime_cursors)),
			},
			"translated_doctypes": get_translated_doctypes() if not is_guest else {},
			"translated_messages": get_messages_for_boot() if not is_guest else {},
			"timezone": {
				"system": get_system_timezone(),
				"user": (
					frappe.db.get_value("User", frappe.session.user, "time_zone") or get_system_timezone()
					if not is_guest
					else get_system_timezone()
				),
			},
		}
	)
