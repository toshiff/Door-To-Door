# Copyright (c) 2024, SRIT India Pvt Ltd and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class D2DCreditModification(Document):
	pass

@frappe.whitelist()
def get_modification_data(door_to_door_id):
	details = frappe.get_all('D2D Connection', filters={'name':door_to_door_id}, fields=["*"])
	for row in details:
		colony_name = frappe.db.get_value('Colony', {'colony_code': row['colony']}, 'colony')
		ulb_code = row['select_cityulb_name']
		row['colony']=colony_name
		row['select_cityulb_name']=ulb_code
		return row


@frappe.whitelist()
def get_delete_credit_data(door_to_door_id):
	data=[]
	details = frappe.db.get_all('D2D Credit Master', filters={'d2did':door_to_door_id,'type':'CM'}, fields=["*"])
	for row in details:
		data.append(row)
	return data


@frappe.whitelist()
def delete_credit_entry(credit_master_id, d2did):

	# Fetch the entry from D2D Credit Master
	try:
		credit_entry = frappe.get_doc('D2D Credit Master', credit_master_id)
	except Exception as e:
		frappe.throw(("Error fetching credit entry"))

	# Create an entry in D2D Credit History
	try:
		history_entry = frappe.get_doc({
			'doctype': 'D2D Credit History',
			'name':credit_master_id,
			'd2did': credit_entry.d2did,
			'credit_master_id': credit_master_id,
			'amount': credit_entry.amount,
			'posting_date': credit_entry.posting_date,
			'posting_time':credit_entry.posting_time,
			'posted_by':credit_entry.posted_by,
			'remark': credit_entry.remark,
			'type': credit_entry.type,
			'balance_credit': credit_entry.balance_credit,
			'cleared': credit_entry.cleared,
			'docnumber': credit_entry.docnumber,
			'oldid': credit_entry.oldid,
			'ulb':credit_entry.ulb,
			'year_ass':credit_entry.year_ass,
			'zmonth':credit_entry.zmonth,
			'ward':credit_entry.ward,
			'tax_code':credit_entry.tax_code,
			'tax_name':credit_entry.tax_name,
			'receipt_no':credit_entry.receipt_no,
			'receipt_date':credit_entry.receipt_date,
			'type':credit_entry.type,
			'cleared':credit_entry.cleared,
			# Add other fields as necessary
		})
		history_entry.insert(ignore_permissions=True)
	except Exception as e:
		frappe.throw(("Error inserting history entry"))

	# Verify fields
	if credit_entry.d2did == d2did and history_entry.credit_master_id == credit_master_id:
		try:
			# Perform hard delete
			frappe.delete_doc('D2D Credit Master', credit_master_id, force=True)
			frappe.db.commit()
			return True
		except Exception as e:
			frappe.throw(("Error deleting credit entry"))
	else:
		frappe.throw(("Verification failed. Cannot delete the entry."))