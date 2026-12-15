import frappe
from frappe import _

from scribble.api import check_app_permission

USER_FIELDS = [
	"name",
	"email",
	"enabled",
	"user_image",
	"first_name",
	"last_name",
	"full_name",
	"user_type",
	"language",
]


@frappe.whitelist()
def get_users():
	"""Return enabled system users and mark the current session user."""
	if not check_app_permission():
		frappe.throw(_("You are not permitted to access Scribble."), frappe.PermissionError)

	users = frappe.qb.get_query(
		"User",
		fields=USER_FIELDS,
		order_by="full_name asc",
		filters={"enabled": 1, "user_type": "System User"},
	).run(as_dict=1)

	system_language = frappe.db.get_single_value("System Settings", "language")
	session_user = frappe.session.user

	for user in users:
		user.session_user = session_user == user.name
		user.language = user.language or system_language
		if user.name == "Administrator":
			user.roles = ["System Manager", "All"]
			user.role = "System Manager"
		else:
			roles = frappe.get_roles(user.name)
			user.roles = roles
			user.role = "System Manager" if "System Manager" in roles else (roles[0] if roles else "")

	return users
