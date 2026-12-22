import json

import frappe
from frappe import _
from frappe.tests import IntegrationTestCase

from scribble.api.space import (
	create_space,
	delete_space,
	get_space,
	list_spaces,
	rename_space,
	save_space,
)


class TestScribbleSpace(IntegrationTestCase):
	def test_space_crud_lifecycle(self):
		created = create_space(title="Architecture Map")
		self.assertEqual(created["title"], "Architecture Map")
		name = created["name"]

		items = list_spaces(search="Architecture")
		self.assertTrue(any(row["name"] == name for row in items))

		payload = json.dumps(
			{
				"schemaVersion": 2,
				"meta": {"title": "Architecture Map"},
				"camera": {"panX": 0, "panY": 0, "zoom": 1},
				"items": {},
				"order": [],
			}
		)
		save_space(name=name, scene_json=payload, title="Updated Map")
		loaded = get_space(name=name)
		self.assertEqual(loaded["title"], "Updated Map")
		self.assertEqual(loaded["scene_json"], payload)

		renamed = rename_space(name=name, title="Final Map")
		self.assertEqual(renamed["title"], "Final Map")

		delete_space(name=name)
		self.assertFalse(frappe.db.exists("Scribble Space", name))

	def test_guest_cannot_create_space(self):
		prev = frappe.session.user
		try:
			frappe.set_user("Guest")
			with self.assertRaises(frappe.PermissionError):
				create_space(title="Unauthorized")
		finally:
			frappe.set_user(prev)
