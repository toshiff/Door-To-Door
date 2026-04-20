from __future__ import unicode_literals
import datetime
import frappe
import json
from frappe import _

@frappe.whitelist()
def get_d2d_payment_collection_details(filters):
    filters = json.loads(filters)
    from_date = filters.get('from_date')
    to_date = filters.get('to_date')
    ulb = filters.get('ulb')
    

    if not (from_date and to_date and ulb):
        frappe.throw(_("Please provide 'from_date', 'to_date', and 'ulb' in filters."))

    results = []

    real_records = frappe.get_all('D2D Credit Master', 
        filters={
            'creation': ['between', [from_date, to_date]],
            'ulb': ulb,
            'tax_code': ['in', ['ON', 'PS']]
        }, 
        fields=[
            'name', 'receipt_no','owner', 'ulb', 'd2did', 'amount', 'tax_code', 'posting_date'
        ]
    )

    for record in real_records:
        full_name = frappe.db.get_value('User', {'name': record['owner']}, 'full_name')
        if full_name:
            record['full_name'] = full_name

        d2d_record = frappe.db.get_value('D2D Connection', {'name': record['d2did']}, 
                                         ['applicant_name_in_english', 'ward', 'zone', 'colony', 'mobile_number'])
        if d2d_record:
            record['applicant_name_in_english'], record['ward'], record['zone'], record['colony'], record['mobile_number'] = d2d_record

        zone_name = frappe.db.get_value('Zone', {'name': record['zone']}, 'zone_name')
        if zone_name:
            record['zone_name'] = zone_name

        ward_name = frappe.db.get_value('Ward', {'name': record['ward']}, 'ward_name')
        if ward_name:
            record['ward_name'] = ward_name

        colony_name = frappe.db.get_value('Colony', {'name': record['colony']}, 'colony')
        if colony_name:
            record['colony'] = colony_name
        ulb_record = frappe.db.get_value("ULB", ulb, ["ulb_name"])
        combined_ulb = f"{ulb}: {ulb_record}"
        record['combined_ulb'] = combined_ulb
        d2d_sums = frappe.db.sql('''
            SELECT 
                SUM(balance_fees) AS balance_fees,
                SUM(fees_amount) AS fees_amount,
                SUM(arrear_fees) AS arrear_fees,
                SUM(arrear_balance) AS arrear_balance
            FROM `tabD2D Demand Master`
            WHERE d2did = %s
        ''', (record['d2did']), as_dict=True)
    
        if d2d_sums:
            record['total_balance_fees'] = d2d_sums[0].get('balance_fees', 0)
            record['total_fees_amount'] = d2d_sums[0].get('fees_amount', 0)
            record['total_arrear_fees'] = d2d_sums[0].get('arrear_fees', 0)
            record['total_arrear_balance'] = d2d_sums[0].get('arrear_balance', 0)
    results.extend(real_records)
    return results if results else []
