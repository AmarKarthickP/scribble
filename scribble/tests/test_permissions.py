import frappe
from frappe.tests import IntegrationTestCase

from scribble.api import check_app_permission


class TestScribblePermissions(IntegrationTestCase):
	def test_guest_has_no_app_permission(self):
		previous_user = frappe.session.user
		try:
			frappe.set_user("Guest")
			self.assertFalse(check_app_permission())
		finally:
			frappe.set_user(previous_user)

	def test_administrator_has_app_permission(self):
		previous_user = frappe.session.user
		try:
			frappe.set_user("Administrator")
			self.assertTrue(check_app_permission())
		finally:
			frappe.set_user(previous_user)
