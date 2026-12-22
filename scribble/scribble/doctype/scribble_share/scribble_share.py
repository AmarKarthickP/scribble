import frappe
from frappe import _
from frappe.model.document import Document


class ScribbleShare(Document):
	def validate(self):
		if self.share_type == "User":
			if not self.user:
				frappe.throw(_("User is required when Share Type is User."))
			self.role = None
		elif self.share_type == "Role":
			if not self.role:
				frappe.throw(_("Role is required when Share Type is Role."))
			self.user = None
		else:
			frappe.throw(_("Invalid Share Type."))
