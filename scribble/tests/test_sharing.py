import frappe
from frappe.tests import IntegrationTestCase

from scribble.api.space import (
	create_space,
	get_public_space,
	publish_space,
	regenerate_share_token,
	update_share_settings,
)


class TestScribbleSharing(IntegrationTestCase):
	def setUp(self):
		super().setUp()
		frappe.set_user("Administrator")
		self.space = create_space(title="Phase 2 Test Space", scene_json='{"schemaVersion":2,"items":{},"order":[]}')

	def tearDown(self):
		frappe.set_user("Administrator")
		if getattr(self, "space", None) and frappe.db.exists("Scribble Space", self.space["name"]):
			frappe.delete_doc("Scribble Space", self.space["name"], force=True)
		super().tearDown()

	def test_private_space_blocks_guest(self):
		token = frappe.db.get_value("Scribble Space", self.space["name"], "share_token")
		frappe.set_user("Guest")
		with self.assertRaises(frappe.PermissionError):
			get_public_space(token)

	def test_enable_public_sharing_allows_guest_read(self):
		res = update_share_settings(self.space["name"], 1)
		self.assertEqual(res["is_public"], 1)
		self.assertTrue(res["share_token"])

		frappe.set_user("Guest")
		public_doc = get_public_space(res["share_token"])
		self.assertEqual(public_doc["name"], self.space["name"])
		self.assertEqual(public_doc["title"], "Phase 2 Test Space")

	def test_regenerate_token_invalidates_old_link(self):
		first = update_share_settings(self.space["name"], 1)
		second = regenerate_share_token(self.space["name"])
		self.assertNotEqual(first["share_token"], second["share_token"])

		frappe.set_user("Guest")
		with self.assertRaises(frappe.PermissionError):
			get_public_space(first["share_token"])
		public_doc = get_public_space(second["share_token"])
		self.assertEqual(public_doc["name"], self.space["name"])

	def test_publish_and_unpublish_space(self):
		pub = publish_space(self.space["name"], status="Published", is_public=1)
		self.assertEqual(pub["status"], "Published")
		self.assertEqual(pub["is_public"], 1)

		draft = publish_space(self.space["name"], status="Draft")
		self.assertEqual(draft["status"], "Draft")
		# is_public unchanged when omitted
		self.assertEqual(draft["is_public"], 1)

	def test_publish_invalid_status_throws(self):
		with self.assertRaises(frappe.ValidationError):
			publish_space(self.space["name"], status="Archived")

	def test_empty_token_blocks_guest(self):
		frappe.set_user("Guest")
		with self.assertRaises(frappe.PermissionError):
			get_public_space("")
