
import frappe
import io
from frappe.utils.pdf import get_pdf
from frappe import _
import json
from frappe.query_builder import DocType
from datetime import datetime
import datetime
from frappe.utils import nowdate, formatdate

@frappe.whitelist()
def get_all_cash_desk_entries(filters=None, start=0, results_per_page=60):
    """
    Retrieves filtered records from the 'Cash Desk' doctype for user wise.
    """
    filters = json.loads(filters) if filters else {}
    connection_filters = {}  
    if filters.get('select_cityulb_name'):    # code for cash desk doctype
        connection_filters['uld_name1'] = filters['select_cityulb_name']
    if filters.get('door_to_door_id'):
        connection_filters['d2d_id'] = filters['door_to_door_id']
    if filters.get('mobile_number'):
        connection_filters['mobile_number1'] = filters['mobile_number']
    if filters.get('name'):
        connection_filters['name'] = filters['name']
 
    
    cash_desk = DocType('Cash Desk')                     # Defining 'Cash Desk' DocType
    limit = int(results_per_page)          
    
    query = frappe.qb.from_(cash_desk).select('*')       # Starting  building the Query
    
    for field, value in connection_filters.items():       # Dynamically applying the filters
        query = query.where(getattr(cash_desk, field) == value)
 
    query = query.groupby(cash_desk.d2d_id)               # Group by 'd2d_id' to get distinct records
 
    query = query.limit(limit).offset(start)
 
    filtered_connections = query.run(as_dict=True)      # Execution of the query and fetch the results as a list of dictionaries
    for row in filtered_connections:
        ward = frappe.db.get_value('Ward', {'name': row['ward1']}, 'ward_name')
        row['ward'] = ward
        zone = frappe.db.get_value('Zone', {'name': row['zone1']}, 'zone_name')
        row['zone'] = zone
    # Return the total count and the filtered connections
    return {
        'total_count': len(filtered_connections),
        'connections': filtered_connections
    }
 
 
@frappe.whitelist()
def get_additional_details(filters=None):
    """
    Retrieves filtered records from the 'Cash Desk' doctype for user receipts created.
    """
    filters = json.loads(filters) if filters else {}
 
    # Fetching relevant receipts from 'Cash Desk' for a perticular user
    filtered_connections = frappe.db.get_list(
        'Cash Desk',
        filters=filters,
        fields=['*']
    )
 
    if not filtered_connections:
        frappe.throw(_("No user record found for entered field values."))
 
    return filtered_connections
 
 
 
@frappe.whitelist()
def download_documents(docIds, lang):
    try:
        if lang:
            frappe.local.lang = lang
        cashdeskdoc = frappe.get_doc("Cash Desk", docIds, ignore_permissions=True)
        d2d_doc = frappe.get_doc("D2D Connection", cashdeskdoc.get("d2d_id"), ignore_permissions=True)
        D2D_property = frappe.get_doc("D2D Property Type", d2d_doc.property_type, ignore_permissions=True)
        ulb = frappe.get_doc("ULB", d2d_doc.select_cityulb_name, ignore_permissions=True)

        payment_type = next(
            (pay for pay in ['cash', 'cheque', 'pos', 'upi'] if cashdeskdoc.get(pay)), "NA"
        ).capitalize()
        
        if d2d_doc.colony:
            colony_doc = frappe.get_doc("Colony", d2d_doc.colony, ignore_permissions=True)
            colony_name = colony_doc.colony if colony_doc else "NA"

        if d2d_doc.ward:
            ward_doc = frappe.get_doc("Ward", d2d_doc.ward, ignore_permissions=True)
            ward_name = ward_doc.ward_name if ward_doc else "NA"

        if ulb.name:
            ulb_doc = frappe.get_doc("ULB", ulb.name, ignore_permissions=True)
            ulb_name = ulb_doc.ulb_name if ulb_doc else "NA"
        address = ', '.join(filter(None, [
            d2d_doc.house_number_in_english,
            colony_name,
            f"Ward - {ward_name}",
            d2d_doc.city,
            d2d_doc.postal_code
        ]))
        html = frappe.render_template(
            "door_to_door/templates/pdf/cashdesk_duplicate_receipt.html",
            {
                "owner_name": d2d_doc.applicant_name_in_english,
                "old_door_to_door_id": d2d_doc.old_door_to_door_id,
                "property_id": d2d_doc.property_id,
                "ulb_name": ulb_name,
                "email_id": d2d_doc.email_id,
                "address": address, 
                "mobile_number": d2d_doc.mobile_number,
                'prop_type': D2D_property.connection_type_text,
                'current_date': formatdate(nowdate(), "dd.mm.yyyy"),
                'remark': d2d_doc.remark,
                'payment_type': payment_type,
                'total_balance_fees': int(cashdeskdoc.fees_amount_view),
                'total_arrear_balance': int(cashdeskdoc.arrear_fees_view),
                'total_advance_credit': int(cashdeskdoc.advance),
                'doc_name': cashdeskdoc.get('name', 'Default Name'),
                'd2d_id':cashdeskdoc.get("d2d_id"),
                'ward': d2d_doc.ward,
                'zone': d2d_doc.zone,
                'amount': cashdeskdoc.get("amount")
            },
            lang
        )
        return html
    except Exception as e:
        frappe.log_error(message=frappe.get_traceback(), title="Error in downloading duplicate receipts")
        frappe.throw(_("An error occurred while generating the report. Please try again."))