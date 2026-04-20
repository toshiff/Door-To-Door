# Copyright (c) 2024, srit and contributors
# For license information, please see license.txt
import frappe
from frappe.model.document import Document
from erpnext.accounts.doctype.payment_entry.test_payment_entry import create_payment_entry
from datetime import datetime
import json
import datetime
from frappe.utils.pdf import get_pdf
from frappe import _
from frappe.utils.print_format import get_pdf
import pdb
from frappe import logger
from frappe.utils import today, now
from frappe.utils import nowdate, formatdate
from door_to_door.utils.common import fetch_connection_details


class DoortoDoorApplyforNOC(Document):
   

    @frappe.whitelist()
    def submit_form(self):
        d2d_data=frappe.get_all("D2D Connection", filters={'name': self.door_to_door_id}, fields=["*"])
        if d2d_data:
            d2d_record = d2d_data[0]
            self.aadhar_number = d2d_record.get("aadhaar_number")
            self.samagra_id_1 = d2d_record.get("samagra_id")
        else:
            frappe.throw(_("No D2D Connection data found for the given ID"))
        doc = self.save()
        # self.submit()
        return {
            'name': self.name, 
            'message': 'Confirm'
        }



@frappe.whitelist()
def get_user_roles():
    user = frappe.session.user  
    roles = frappe.get_roles(user)  
    return roles  #


@frappe.whitelist()
def get_d2d_connection_details(door_to_door_id):
 
    connection_details = fetch_connection_details(door_to_door_id)
    if connection_details['property_type']:
        D2D_property = frappe.get_doc("D2D Property Type", connection_details['property_type'], ignore_permissions=True)
        connection_details['property_type']=D2D_property.connection_type_text
    return connection_details
  
@frappe.whitelist()
def get_demand_master_data(d2d_id):
    """Fetch aggregated demand master data """
    current_year = frappe.utils.getdate().year

    # Define filters
    filters = {
        'd2did': d2d_id,
        'clear': False,
        'delete_demand':False
    }

    data = frappe.get_all(
        'D2D Demand Master',
        filters=filters,
        fields=[
            "sum(balance_fees) as total_balance_fees",
            "sum(arrear_balance) as total_arrear_fees",
            
        ]
    )[0]   
    total_balance = (data.total_balance_fees or 0) + (data.total_arrear_fees or 0)    
    return {
        'total_amount':total_balance,
        'balance_fees':data.total_balance_fees or 0,
        'balance_arrear':data.total_arrear_fees or 0
    }


@frappe.whitelist()
def applicant_details(door_to_door_id):
    details = get_d2d_connection_details(door_to_door_id)
    financials = get_demand_master_data(door_to_door_id)
    if not details:
        return None, 0, []
    
    return details, financials




@frappe.whitelist()
def payment_entry(doc):
    doc_dict = json.loads(doc)  
    total_dues=doc_dict.get('total_dues')
    if total_dues == 0:
        return "no dues"
    elif total_dues is None:
        return "no dues"

    door_to_door_id=doc_dict.get('door_to_door_id')
    payment_method=''
    if doc_dict.get('cash')==1:
        payment_method = 'Cash'
    elif doc_dict.get('cheque')==1:
        payment_method = 'Cheque'
    elif doc_dict.get('pos')==1:
        payment_method = 'POS'
    elif doc_dict.get('upi')==1:
        payment_method = 'UPI'

    return 'success'

@frappe.whitelist()
def save_payment_entry(doc):
    """Save the payment entry in the database and also store an entry in D2D Credit Master table."""
    try:
        doc = frappe.get_doc(json.loads(doc))

        current_date = datetime.datetime.now()
        current_month = current_date.month
        current_user = frappe.session.user
        current_fiscal_year = frappe.get_all(
            'Fiscal Year',
            filters=[
                ['year_start_date', '<=', current_date],
                ['year_end_date', '>=', current_date]
            ],
            fields=['name']
        )

        if current_fiscal_year:
            financial_year = current_fiscal_year[0].name
        else:
            frappe.throw("Fiscal year not found for the current date.")

        if doc.total_dues:
            if doc.cheque:
                if doc.status == "Confirmed":
                    create_credit_master_entry(doc, doc.total_dues, financial_year, current_date, current_month, current_user)
            elif doc.cash or doc.upi or doc.pos:
                create_credit_master_entry(doc, doc.total_dues, financial_year, current_date, current_month, current_user)

        frappe.db.commit()
        return "Payment entry saved successfully"

    except Exception as e:
        return "An error occurred while saving the payment entry"

def create_credit_master_entry(doc, total_dues, financial_year, current_date, current_month, current_user):
    """Helper function to create a D2D Credit Master entry."""
    d2d_credit = frappe.get_doc({
        'doctype': 'D2D Credit Master',
        'ulb': doc.ulb1,
        'd2did': doc.door_to_door_id,
        'amount': total_dues,
        'year_ass': financial_year,
        'posting_date': current_date,
        'receipt_no': doc.noc_number,
        'receipt_date': current_date,
        'zmonth': current_month,
        'posted_by': current_user,
        'tax_code': doc.tax_code,
        'tax_name': doc.tax_name,
        'cleared': 0,
        'balance_credit': total_dues,
        'remark': 'Payment from NOC',
    })
    frappe.log("D2D Credit Master Document: {}".format(d2d_credit.as_dict()))

    d2d_credit.insert()


@frappe.whitelist()
def download_documents(doc, lang,noc_number, door_to_door_id):
    if isinstance(doc, str): 
        doc = json.loads(doc)
    try:
        if lang:
            frappe.local.lang = lang

        noc_doc_list = frappe.get_all(
        "Door to Door Apply for NOC",
        filters={"name": noc_number},
        fields=["name"],  # Only need the name to fetch the full document
        limit=1
    )       
        noc_doc = frappe.get_doc("Door to Door Apply for NOC", noc_doc_list[0].name, ignore_permissions=True)
        details = get_d2d_connection_details(door_to_door_id)

        

        payment_type = next(
            (pay for pay in ['cash', 'cheque', 'pos', 'upi'] if doc.get(pay)), "NA"
        ).capitalize()
        
        html = frappe.render_template(
           "door_to_door/templates/pdf/d2d_noc.html",
            {
               
                "noc_doc": noc_doc.as_dict(),  # Ensure this is a dictionary
                "details": details,
                "payment_type": payment_type,
                "total_balance_fees": noc_doc.fees,
                "total_arrear_balance": noc_doc.arrear,
                "total_advance_credit": noc_doc.amount,
                "noc_number": noc_number,
                "d2d_id": doc.get("door_to_door_id"),
                "amount": doc.get("amount"),
                "current_date": formatdate(nowdate(), "dd.mm.yyyy")
            },
            lang
        )
        return html
    except Exception as e:
        frappe.log_error(message=frappe.get_traceback(), title="Error in downloading duplicate receipts")
        frappe.throw(_("An error occurred while generating the report. Please try again."))