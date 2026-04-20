from __future__ import unicode_literals
import datetime
import frappe
from frappe import _

@frappe.whitelist()
def get_collection_transactions(from_date, to_date, ulb,full_name):
    if not (from_date and to_date):
        frappe.throw(_("From Date, To Date are required"))

    results = []
    real_records = frappe.get_all('D2D Credit Master', filters={
        'creation': ['between', [from_date, to_date]],'posted_by':full_name,'ulb':ulb
    }, fields=[
        'name', 'creation', 'posted_by', 'receipt_no', 'ulb', 'd2did', 'amount','tax_code','posting_date'
    ])
    for record in real_records:
        creation_datetime = record['creation']
        if isinstance(creation_datetime, str):
            creation_datetime = datetime.datetime.strptime(creation_datetime, '%Y-%m-%d %H:%M:%S')
        record['creation'] = creation_datetime.date() 
        record['year'] = creation_datetime.year 
        ulb_record = frappe.db.get_value("ULB", ulb, ["ulb_name"])
        combined_ulb = f"{ulb}: {ulb_record}"
        record['combined_ulb'] = combined_ulb
        d2d_record = frappe.db.get_value('D2D Connection', {'name': record['d2did']}, ['applicant_name_in_english', 'ward', 'zone','colony','mobile_number'])
        if d2d_record:
            record['applicant_name_in_english'], record['ward'], record['zone'], record['colony'], record['mobile_number'] = d2d_record
        zone_name = frappe.db.get_value('Zone', {'name': record['zone']}, ['zone_name'])
        if zone_name:
            record['zone_name'] = zone_name
        ward_name = frappe.db.get_value('Ward', {'name': record['ward']}, ['ward_name'])
        if ward_name:
            record['ward_name'] = ward_name
        colony_name  = frappe.db.get_value('Colony', {'name': record['colony']}, ['colony'])
        if colony_name :
            record['colony'] = colony_name 
    results.extend(real_records)

    if not results:
        return []
    return results