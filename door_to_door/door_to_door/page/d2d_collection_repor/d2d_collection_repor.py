from __future__ import unicode_literals
import datetime
import frappe
from frappe import _

def get_conditions(from_date, to_date, ulb=None, ward=None, zone=None):
    conditions = [
        ("creation", ">=", from_date),
        ("creation", "<=", to_date)
    ]
    if ulb:
        conditions.append(("ulb", "=", ulb))
    if ward:
        conditions.append(("ward", "=", ward))
    if zone:
        conditions.append(("zone", "=", zone))
    return conditions

@frappe.whitelist()
def get_ward_zone_collection(from_date, to_date, ulb=None, ward=None, zone=None):
    filters = get_conditions(from_date, to_date, ulb, ward, zone)
    results = frappe.get_list(
        "D2D Credit Master",
        filters=filters,
        fields=["ward", "COUNT(name) AS record_count", "SUM(balance_credit) AS total_balance_credit"],
        group_by="ward",
        order_by="ward"
    )

    for record in results:
        if record.get("ward"):
            ward_doc = frappe.get_doc("Ward", record.get("ward"), ignore_permissions=True)
            record["ward_name"] = ward_doc.ward_name if ward_doc else "NA"
    return {"records": results}


@frappe.whitelist()
def get_ward_zone_details(from_date, to_date, ulb=None, ward=None, zone=None):
    filters = get_conditions(from_date, to_date, ulb, ward, zone)
    
    results_details = frappe.get_list(
        "D2D Credit Master",
        filters=filters,
        fields=["ward", "d2did", "name", "year_ass", "posting_date", "amount", "tax_code"],
        as_list=False
    )
    tax_code_mapping = {"cs": "Cash", "CQ": "Cheque", "PS": "POS", "ON": "UPI"}
    for record in results_details:
        record["collection_type"] = tax_code_mapping.get(record.get("tax_code"), "other")
        d2d_doc = frappe.get_doc("D2D Connection", record.get("d2did"), ignore_permissions=True)
        
        if d2d_doc and d2d_doc.colony:
            colony_doc = frappe.get_doc("Colony", d2d_doc.colony, ignore_permissions=True)
            record["colony_name"] = colony_doc.colony if colony_doc else "NA"
        
        if record.get("ward"):
            ward_doc = frappe.get_doc("Ward", record.get("ward"), ignore_permissions=True)
            record["ward_name"] = ward_doc.ward_name if ward_doc else "NA"
        
        if d2d_doc and d2d_doc.zone:
            zone_doc = frappe.get_doc("Zone", d2d_doc.zone, ignore_permissions=True)
            record["zone_name"] = zone_doc.zone_name if zone_doc else "NA"
        
        if d2d_doc and d2d_doc.select_cityulb_name:
            ulb_doc = frappe.get_doc("ULB", d2d_doc.select_cityulb_name, ignore_permissions=True)
            record['ulb_name'] = f"{d2d_doc.select_cityulb_name}:{ulb_doc.ulb_name if ulb_doc else 'NA'}"
        
        address = ', '.join(filter(None, [
            d2d_doc.house_number_in_english, record.get("colony_name"),
            record.get("ward_name"), record.get("zone_name"),
            d2d_doc.city, d2d_doc.postal_code
        ]))
        record["owner_name"] = d2d_doc.applicant_name_in_english
        record["address"] = address
        record["mobile_number"] = d2d_doc.mobile_number
    
    return {"records": results_details}

@frappe.whitelist()
def get_ward_zone(from_date, to_date, ulb, ward=None, zone=None):
    filters = get_conditions(from_date, to_date, ulb, ward, zone)
    results = frappe.get_list(
        "D2D Demand Master",
        filters=filters,
        fields=["SUM(balance_fees) as total_balance_fees", "SUM(arrear_balance) as total_arrear_balance"],
        group_by="ward",
        order_by="ward ASC",
        as_list=False
    )
    
    return {"records": results}
