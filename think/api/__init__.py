import frappe


def check_app_permission() -> bool:
	if frappe.session.user == "Guest":
		return False

	if frappe.session.user == "Administrator":
		return True

	user_type = frappe.db.get_value("User", frappe.session.user, "user_type")
	return user_type == "System User"
