# Copyright (c) 2024, ulb and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class D2DDemandModification(Document):

	@frappe.whitelist()
	def get_modification_data(self):
		details = frappe.get_all('D2D Connection', filters={'name': self.door_to_door_id}, fields=["*"])
		for row in details:
			colony_name = frappe.db.get_value('Colony', {'colony_code': row['colony']}, 'colony')
			self.set("ulb", row['select_cityulb_name'])
			self.set("d2d_id", row['name'])
			self.set("consumer_name", row['applicant_name_in_english'])
			self.set("ward", row['ward'])
			self.set("zone", row['zone'])
			ward = row['ward'] if row['ward'] else ""
			colony = row['colony'] if row['colony'] else ""
			city = row['city'] if row['city'] else ""

			self.set("address", ward + colony + city)
			self.set("colony", colony_name)
			self.set("old_id", row['old_door_to_door_id'])


@frappe.whitelist()
def get_delete_demand__data(door_to_door_id):
	data=[]
	details = frappe.db.get_all('D2D Demand Master', filters={'d2did':door_to_door_id, 'system_generated':0}, fields=["*"])
	# Optionally, add further data processing here
	for row in details:
		data.append(row)
	return data


@frappe.whitelist()
def delete_demand_entry(demand_master_id, d2did):

	# Fetch the entry from D2D Demand Master
	try:
		demand_entry = frappe.get_doc('D2D Demand Master', demand_master_id)
	except Exception as e:
		frappe.throw(("Error fetching Demand entry"))

	# Create an entry in D2D Demand History
	try:
		history_entry = frappe.get_doc({
			'doctype': 'D2D Demand History',
			'name':demand_master_id,
			'd2did': demand_entry.d2did,
			'ulb':demand_entry.ulb,
			'demand_master_id': demand_master_id,
			'ass_year':demand_entry.ass_year,
			'zmonth':demand_entry.zmonth,
			'ward':demand_entry.ward,
			'remark': demand_entry.remark,
			'amount': demand_entry.amount,
			'create_time':demand_entry.create_time,
			'fees_type': demand_entry.fees_type,
			'cleared':demand_entry.cleared,
			'settlement_fees':demand_entry.settlement_fees,
			'balance_fees':demand_entry.balance_fees,
			'posting_date': demand_entry.posting_date,
			'system_generated':demand_entry.system_generated,
			'create_by':demand_entry.create_by,	
			'oldid': demand_entry.oldid,
			'seq': demand_entry.seq,
			'docnumber': demand_entry.docnumber,
			'status':demand_entry.status,
		})
		history_entry.insert(ignore_permissions=True)
	except Exception as e:
		frappe.throw(("Error inserting history entry"))

	# Verify fields
	if demand_entry.d2did == d2did and history_entry.demand_master_id == demand_master_id:
		try:
			# Perform hard delete
			frappe.delete_doc('D2D Demand Master', demand_master_id, force=True)
			frappe.db.commit()
			return True
		except Exception as e:
			frappe.throw(("Error deleting Demand entry"))
	else:
		frappe.throw(("Verification failed. Cannot delete the entry."))
