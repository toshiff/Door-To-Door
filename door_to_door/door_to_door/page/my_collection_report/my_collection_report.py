from __future__ import unicode_literals
import datetime
import frappe
from frappe import _

@frappe.whitelist()
def get_collection_transactions(from_date, to_date, ulb):
    if not (from_date and to_date):
        frappe.throw(_("From Date, To Date are required"))

    results = []
    real_records = frappe.get_all('Cash Desk', filters={
        'creation': ['between', [from_date, to_date]],'owner': frappe.session.user,'uld_name1':ulb
    }, fields=[
        'name', 'creation', 'owner', 'fees_amount_view', 'uld_name1', 'd2d_id', 'consumer_name1','cash','cheque','pos','upi','fees_amount','ward1',
        'colony1','zone1','arrear_fees_view','mobile_number1','total_payment','penalty2','advance','penalty','amount'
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
    results.extend(real_records)

    if not results:
        return []
    return results