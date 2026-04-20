

import frappe
import io
from frappe.utils.pdf import get_pdf
from frappe import _
import json



@frappe.whitelist()
def get_filtered_data(filters):
    filters = json.loads(filters)
    
    connections = get_all_cash_desk_entries(filters)
    
    return {
        'connections': connections,
    }



@frappe.whitelist()
def get_all_cash_desk_entries(filters=None):
    """
    Retrieves filtered records from 'Cash Desk' and fetches corresponding 'D2D Demand Master' records
    based on d2did with optional year filtering.
    """
    connection_filters = json.loads(filters) if filters else {}


    # Remove 'ass_year' from filters before applying to 'Cash Desk'
    ass_year = connection_filters.pop('ass_year', None)
    zmonth = connection_filters.pop('zmonth', None)  # Will be used as zmonth in demand master
    # zmonth = connection_filters.pop('zmonth', None)


    # Field mapping for Cash Desk
    field_mapping = {
        'select_cityulb_name': 'uld_name1',
        'ward': 'ward1',
        'zone': 'zone1',
        'colony': 'colony1',
        'door_to_door_id': 'd2d_id',
        'mobile_number':'mobile_number1'
    }



    # Apply field mapping to Cash Desk filters
    for filter_key, db_field in field_mapping.items():
        if connection_filters.get(filter_key):
            connection_filters[db_field] = connection_filters.pop(filter_key)

    # Fetch entries from Cash Desk with mapped filters
    filtered_connections = frappe.db.get_list(
        'Cash Desk',
        filters=connection_filters,
        fields=[
            'name', 'creation', 'd2d_id', 'consumer_name1', 'uld_name1', 'old_property_id1', 'usage_factor',
            'ward1', 'zone1', 'colony1', 'mobile_number1', 'samgara_id', 'old_door_to_door_id1',
            'aadhar_number', 'property_id1', 'address1', 'connection_type', 'email',
            'fees_amount', 'fees_amount1', 'fees_amount3', 'penalty', 'penalty1', 'penalty3',
            'total_current_amount', 'total_current_fees1', 'total_arrear2','fees_amount','penalty_amount'
        ]
    )

    if not filtered_connections:
        frappe.throw(_("No data found for the specified filters"))

    
    # for connection in filtered_connections:
    #     if connection.get('colony1'):
    #         connection['colony_name'] = frappe.db.get_value('Colony', connection['colony1'], 'colony_name')
    
    # Retrieve unique d2d_ids for matching in Demand Master
    connection_names = [connection['d2d_id'] for connection in filtered_connections]

    # Fetch demand data from Demand Master, applying ass_year filter if provided
    demand_master_data = get_demand_master_data(connection_names, ass_year, zmonth)

    # Match Cash Desk entries with Demand Master data based on d2did
    connections_with_demand = [
        conn for conn in filtered_connections
        if conn['d2d_id'] in [demand['d2did'] for demand in demand_master_data]
    ]
    return connections_with_demand


@frappe.whitelist()
def get_demand_master_data(connection_names, ass_year=None, zmonth=None):
    """
    Fetches records from 'D2D Demand Master' filtered by d2did and ass_year if provided.
    """
    filters = {'d2did': ['in', connection_names]}
    
    # Apply ass_year filter if provided
    if ass_year:
        filters['ass_year'] = ass_year

    if ass_year and zmonth:

            filters['zmonth'] = zmonth  


   

    # Retrieve data with updated field 'zmonth' and correct field 'd2did'
    demand_master_data = frappe.get_all(
        "D2D Demand Master",
        filters=filters,
        fields=['name', 'd2did', 'ass_year', 'zmonth'],  
    )
    
    return demand_master_data
    




@frappe.whitelist()
# def download_custom_pdf(docIds, section, doctype, language):
def download_custom_pdf(docIds, section, doctype, language):
    """Generate and download the Cashdesk receipts for the specified D2D Connection using the translator."""

    process_download_documents(docIds, section, doctype, language)

def process_download_documents(docIds, section, doctype, lang):
    """Processing the downloads of the Cashdesk receipts."""
    docIds = docIds.split(',')

    # Initialize a string to hold all the HTML content with page breaks
    combined_html = ""

    for document_id in docIds:
        try:
            # Fetch the document by Door to Door ID
            
            # doc = frappe.get_doc(doctype, {'name': document_id})
            # doc = frappe.get_doc(doctype, {'d2d_id': document_id})
            doc = frappe.get_doc(doctype, {'d2did': document_id})
        except frappe.DoesNotExistError:
            frappe.throw(_("Document with Door to Door ID '{0}' not found in '{1}' doctype.").format(document_id, doctype))
        except Exception as e:
            frappe.throw(_("An error occurred while fetching the document: {0}").format(str(e)))

        try:
            if lang:
                frappe.local.lang = lang
                # frappe.local.lang = 'hi'

            # Render HTML template for the current document
            if section=='173':
                html = frappe.render_template(
                    # "door_to_door/templates/pdf/cashdesk_duplicate_receipt.html", 
                    "door_to_door/templates/pdf/ddm_bill_flat_173.html", 
                    {"doc": doc}, 
                    lang
                )
            if section=='174':
                html = frappe.render_template(
                    # "door_to_door/templates/pdf/cashdesk_duplicate_receipt.html", 
                    "door_to_door/templates/pdf/ddm_bill_flat_174.html", 
                    {"doc": doc}, 
                    lang
                )
            
            # Append the current HTML and add a page break
            combined_html += html + '<div style="page-break-after: always;"></div>'
        except Exception as e:
            frappe.log_error(message=frappe.get_traceback(), title="Error in downloading duplicate receipts")
            frappe.throw(_("An error occurred while generating the report for document ID '{0}'. Please try again.").format(document_id))

    # Removing the last page break to avoid an extra blank page
    combined_html = combined_html.rstrip('<div style="page-break-after: always;"></div>')

    # Generating the final PDF with all combined HTML
    pdf = get_pdf(combined_html)

    if pdf:
        # Return PDF as a response
        frappe.local.response.filename = "d2d_bill_generation.pdf"
        frappe.local.response.filecontent = pdf
        frappe.local.response.type = "download"
    else:
        frappe.throw(_("PDF not generated. Please try again."))

