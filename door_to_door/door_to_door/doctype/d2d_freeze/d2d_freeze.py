# Copyright (c) 2025, SRIT India Pvt Ltd and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document
from frappe import _
from door_to_door.utils.common import d2d_log_error


class D2DFreeze(Document):
	@frappe.whitelist()
	def save_connection(self):
		try:
			status=self.freeze_unfreeze_record()
			if status['status']=="error":
				frappe.msgprint(_(f"D2D Connection {self.action_type} failed"))
			return {"status": "success", "message": f"The record has been {self.action_type} successfully."}
		
		except Exception as e:
			d2d_log_error("save_connection", frappe.get_traceback(), self.door_to_door_id)
			
	@frappe.whitelist()
	def set_connection_value(self):
		try:
			details = frappe.get_doc('D2D Connection', self.door_to_door_id)
			setattr(self, "ulb_code", details.select_cityulb_name)
			setattr(self, "ulb", frappe.db.get_value("ULB", details.select_cityulb_name, "ulb_name") or details.select_cityulb_name)
			setattr(self, "old_door_to_door_id", details.old_door_to_door_id)
			setattr(self, "door_to_door_id", details.name)

			setattr(self, "owner_name", details.applicant_name_in_english)
			setattr(self, "email", details.email_id)
			setattr(self, "mobile", details.mobile_number)
			setattr(self, "aadhaar_number", details.aadhaar_number)
			setattr(self, "samagra_id", details.samagra_id)
			setattr(self, "property_id", details.property_id)
			setattr(self, "fathers_name", details.fathershusband_name_in_hindi)
			setattr(self, "old_property_id", details.old_property_id)

			setattr(self, "house_number", details.house_number_in_english)
			setattr(self, "ward", details.ward)
			setattr(self, "ward_name", frappe.db.get_value("Ward", details.ward, "ward_name") or details.ward)
			setattr(self, "zone", details.zone)
			setattr(self, "zone_name", frappe.db.get_value("Zone", details.zone, "zone_name") or details.zone)
			setattr(self, "colony_no", details.colony)
			setattr(self, "colony_name", frappe.db.get_value("Colony", details.colony, "colony") or details.colony)
			setattr(self, "locality", details.localityin_english)
			setattr(self, "city", details.city)
			setattr(self, "city_name", details.city)
			setattr(self, "postal_code", details.postal_code)

			setattr(self, "corresp_house_number", details.corresondence_house_no)
			setattr(self, "corresp_ward", details.corresondence_ward)
			setattr(self, "corresp_ward_name", frappe.db.get_value("Ward", details.corresondence_ward, "ward_name") or details.corresondence_ward)
			setattr(self, "corresp_zone", details.corresondence_zone)
			setattr(self, "corresp_zone_name", frappe.db.get_value("Zone", details.corresondence_zone, "zone_name") or details.corresondence_zone)
			setattr(self, "corresp_colony_no", details.corresondence_colony)
			setattr(self, "corresp_colony_name", frappe.db.get_value("Colony", details.corresondence_colony, "colony") or details.corresondence_colony)
			setattr(self, "corresp_locality", details.corresondence_locality)
			setattr(self, "corresp_city", details.corresondence_city)
			setattr(self, "corresp_city_name", details.corresondence_city)
			setattr(self, "corresp_postal_code", details.corresondence_postal_code)

			setattr(self, "property_type", details.property_type)
			setattr(self, "property_type_name", frappe.db.get_value("D2D Property Type", details.property_type, "connection_type_text") or details.property_type)
			setattr(self, "rate_zone", details.rate_zone)
			setattr(self, "connection_type", details.property_type)  # Using property_type as connection_type
			setattr(self, "connection_type_name", frappe.db.get_value("D2D Property Type", details.property_type, "connection_type_text") or details.property_type)
			setattr(self, "usage_factor", details.usage_factor)
			setattr(self, "usage_factor_name", frappe.db.get_value("D2D Usage Factor", details.usage_factor, "usage_factor_test") or details.usage_factor)
			setattr(self, "usage_factor_quality", "")
			setattr(self, "rate", details.rate)

		except Exception as e:
			d2d_log_error("set_connection_value", frappe.get_traceback(), self.door_to_door_id)

	def freeze_unfreeze_record(self):
		try:
			doc = frappe.get_doc('D2D Connection', self.door_to_door_id)
			if self.action_type == "Freeze":
				doc.freeze_connection = 1
			elif self.action_type == "Unfreeze":
				doc.freeze_connection = 0
			doc.save()
			return {"status": "success", "message": f"The record has been {self.action_type} successfully."}
		except Exception as e:
			d2d_log_error("freeze_record", frappe.get_traceback(), self.door_to_door_id)
			return {"status": "error", "message": str(e)}