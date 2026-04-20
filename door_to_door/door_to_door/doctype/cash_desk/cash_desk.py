# # Copyright (c) 2024, NA and contributors
# # For license information, please see license.txt
 
import frappe
import json
from frappe.model.document import Document
import datetime
from frappe.utils.pdf import get_pdf
from frappe import _
from frappe.utils.print_format import get_pdf
import pdb
from frappe import logger
from datetime import datetime
import datetime
# from door_to_door.door_to_door.doctype.d2d_demand_master.d2d_demand_master import create_jv_entry_for_credit
from frappe.utils import nowdate, formatdate
 
class CashDesk(Document):
    
    @frappe.whitelist()
    def submit_form(self):
        data=self.submit()
        return 'Confirm'
    def validate(self):
        self.validate_mandatory_fields()
 
    def validate_mandatory_fields(self):
        if not self.name:
            if not self.fees_amount and not self.arrear_fees and not self.advance:
                frappe.throw("At least one of Fees Amount, Arrear Fees, or Advance must be filled.")
 
    
    @frappe.whitelist()
    def get_connection_details(self):
        """Fetch connection details in a read-only format."""
        try:
            d2d_doc = frappe.get_cached_doc("D2D Connection", self.d2d_id)
            
            connection_data = []  
    
            colony_id = d2d_doc.colony
            colony_name = frappe.db.get_value('Colony', {'name': colony_id}, 'colony')
            
            if colony_name:
                d2d_doc.colony = colony_name  
            else:
                d2d_doc.colony = ""  
    
            address_components = [
    
                d2d_doc.house_number_in_english,
                d2d_doc.colony,
    
                "Ward -" + str(d2d_doc.ward),
                d2d_doc.city + " - " + d2d_doc.postal_code
    
            ]
    
            address1 = ', '.join(filter(None, address_components))
    
            d2d_id = d2d_doc.name
            demand_master_data = self.get_demand_master_data(d2d_id,d2d_doc.select_cityulb_name)
            advance_demand_data = self.get_advance_demand_data(d2d_id,d2d_doc.select_cityulb_name)
            usage_factor_name = None
            if d2d_doc.usage_factor:
                usage_factor = frappe.db.get_value(
                    'D2D Usage Factor',
                    {'name': d2d_doc.usage_factor},
                    'usage_factor_test'
                )           
                usage_factor_name = usage_factor if usage_factor else None
            ward_name = frappe.db.get_value('Ward', {'ward': d2d_doc.ward}, 'ward_name')
            zone_name = frappe.db.get_value('Zone', {'zone': d2d_doc.zone}, 'zone_name')
            connection_data.append({
                    "uld_name1": d2d_doc.select_cityulb_name,
                    "d2d_id": d2d_doc.name,
                    "old_door_to_door_id1": d2d_doc.old_door_to_door_id,
                    "ward1": ward_name,
                    "zone1": zone_name,
                    "mobile_number1": d2d_doc.mobile_number,
                    "colony1":colony_name,
                    "samgara_id": d2d_doc.samagra_id,
    
                    "consumer_name1": d2d_doc.applicant_name_in_english,
                    # "water_id": d2d_doc.water_id,
                    "old_property_id1":d2d_doc.old_property_id,
                    "email":d2d_doc.email_id,
                    "property_id1":d2d_doc.property_id,
                    "connection_size":'',
                    "connection_type":d2d_doc.connection_type,
                    "aadhar_number":d2d_doc.aadhaar_number,
                    "gst_number":'',
                    "usage_factor":usage_factor_name,
                    "usage_sub_type":'',
    
                    "address1": address1,
                    "demand_master_data": demand_master_data,
                    "advance_balance_credit":advance_demand_data
                })
            return connection_data
        except Exception as e:
            frappe.log_error(message=str(e), title="Error in get_connection_details")
            return {"error": "An error occurred while fetching connection details. Please try again later."}
    
    @frappe.whitelist()
    def get_demand_master_data(self, d2d_id, uld_name1):
        """Fetch aggregated demand master data """
        current_year = frappe.utils.getdate().year
 
        # Define filters
        filters = {
            'ulb': uld_name1,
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
            'total_fees_amount': data.total_fees_amount or 0,
            # 'total_penalty_amount': data.total_balance_penalty or 0,
            'total_balance_fees': data.total_balance_fees or 0,
            # 'total_balance_penalty': data.total_balance_penalty or 0,
            'total_arrear_fees': data.total_arrear_fees or 0,
            'total_balance': total_balance,
            # 'total_amount': total_amount,
            # 'balance_advance': balance_advance
        }
    
 
    
    @frappe.whitelist()
    def get_advance_demand_data(self, d2d_id, uld_name1):
        """Fetch aggregated demand master data """
        current_year = frappe.utils.getdate().year
 
        # Define filters
        filters = {
            'ulb': uld_name1,
            'd2did': d2d_id,
            'cleared': False,
        }
 
        data = frappe.get_all(
            'D2D Credit Master',
            filters=filters,
            fields=[
                "sum(balance_credit) as advance_balance_credit",
                
            ]
        )[0]
        return {
            'advance_balance_credit': data.advance_balance_credit or 0,
        }
    

    @frappe.whitelist()
    def update_d2d_connection_data(self):
        if self.mobile_number1:
            frappe.db.set_value("D2D Connection", self.d2d_id, {
                'mobile_number': self.mobile_number1,
            })
        if self.email:
            frappe.db.set_value("D2D Connection", self.d2d_id, {
                'email_id': self.email,
            })

@frappe.whitelist()
def get_tax_code(uld_name1, payment_method):
    """Fetch child table entries based on the ULB and payment method from the parent document."""
    tax_doc = frappe.get_all(
        "D2D Ulb wise charges config",
        filters={"ulb": uld_name1},
        fields=["name"]
    )
 
    if not tax_doc:
        frappe.throw("No configuration found for the provided ULB.")
 
    parent_id = tax_doc[0].name
 
    child_data = frappe.get_all(
        'D2D ULB Charges Child',
        filters={
            'parent': parent_id,
            'tax_code_description': payment_method  # Filter by the payment method
        },
        fields=['tax_code', 'tax_code_description']
    )
 
    return child_data
 
 
 
 
@frappe.whitelist()
def save_payment_entry(doc):
    """Save the payment entry in the database and also store an entry in another table."""
    try:
        if isinstance(doc, str):
            try:
                doc = frappe.get_doc(json.loads(doc))  # Parse JSON and convert to Frappe doc
            except json.JSONDecodeError:
                # If `doc` is not a JSON string, assume it's a valid Frappe doc string
                doc = frappe.get_doc(doc)
        elif isinstance(doc, dict):
            doc = frappe.get_doc(doc)  # Convert dictionary to Frappe doc
        else:
            print("Doc is already a Frappe Document:", doc)
        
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
 
        # Save the payment entry in Cash Desk
        if doc.amount:
            # Check payment methods
            if doc.cheque:
                # Only create entry if status is confirmed
                if doc.status == "Confirmed":
                    credit_master_id=create_credit_master_entry(doc, doc.amount, financial_year, current_date, current_month, current_user)
                    return credit_master_id
            elif doc.cash or doc.upi or doc.pos:
                credit_master_id=create_credit_master_entry(doc, doc.amount, financial_year, current_date, current_month, current_user)
                return credit_master_id
        frappe.db.commit()
        return "Payment entry saved successfully"

    except Exception as e:
        frappe.log_error(message=str(e), title="Error in saving payment entry")
        return "An error occurred while saving the payment entry"
 
def create_credit_master_entry(doc, amount, financial_year, current_date, current_month, current_user):
    """Helper function to create a D2D Credit Master entry."""
    d2d_credit = frappe.get_doc({
        'doctype': 'D2D Credit Master',
        'd2did': doc.d2d_id,
        'amount': amount,
        # 'remaining_advance': amount if entry_type == 'Advance' else 0,  # Only set for advance type
        'ulb': doc.uld_name1,
        'year_ass': financial_year,
        'posting_date': current_date,
        'receipt_no': doc.name,
        'receipt_date': current_date,
        'zmonth': current_month,
        'remark': doc.remark,
        'posted_by': current_user,
        'tax_code': doc.tax_code,
        'tax_name': doc.tax_name,
        'cleared': 0,
        'balance_credit': amount
    })
 
    frappe.log("D2D Credit Master Document: {}".format(d2d_credit.as_dict()))
 
    d2d_credit.insert()
    # create_jv_entry_for_credit(d2d_credit.name)
    return d2d_credit.name
 
@frappe.whitelist()
def download_yearly_ledger(d2d_id):
    """Generate and download the yearly ledger report for the specified D2D Connection."""
    process_download_yearly_ledger(d2d_id)


def process_download_yearly_ledger(d2d_id):
    """Process the download of the yearly ledger report."""
    try:
        d2d_doc = frappe.get_doc("D2D Connection", d2d_id)
        ulb = frappe.get_doc("ULB", d2d_doc.select_cityulb_name)
        D2D_property = frappe.get_doc("D2D Property Type", d2d_doc.property_type)
 
        ulb_name = frappe.db.get_value('ULB', ulb.name, 'ulb_name') if ulb.name else " "
        colony_name = frappe.db.get_value('Colony', d2d_doc.colony, 'colony') if d2d_doc.colony else "Unknown Colony"
        ward_name = frappe.db.get_value('Ward', d2d_doc.ward, 'ward_name') if d2d_doc.ward else "Unknown Ward"
 
        address_components = [
            d2d_doc.house_number_in_english,
            colony_name,
            f"Ward - {ward_name}",
            d2d_doc.city,
            d2d_doc.postal_code
        ]
 
        address1 = ', '.join(filter(None, address_components))
 
        summary_data = get_summary_data(d2d_doc.d2d_id)

        total_demand = sum(item['demand'] for item in summary_data)
        total_credit = sum(item['credit'] for item in summary_data)
        total_balance = sum(item['balance'] for item in summary_data)
 
        context = {
            'prop_type' : D2D_property,
            "ulb" : ulb_name,
            "doc": d2d_doc,
            "summary_data": summary_data,
            "address1": address1,  
            "colony_name": colony_name,
            "ward_name": ward_name,
            "total_demand": total_demand,
            "total_credit": total_credit,
            "total_balance": total_balance,
        }
 
        template_path = "door_to_door/templates/pdf/yearly_ledger.html"  
 
        html = frappe.render_template(template_path, context)
 
        options={"margin-left":5,"margin-right":5}
        pdf_content = get_pdf(html,options)
        frappe.local.response.filename = f"{d2d_doc.name}-Yearly-Ledger.pdf"
        frappe.local.response.filecontent = pdf_content
        frappe.local.response.type = "download"
 
    except frappe.DoesNotExistError:
        frappe.throw(_("D2D Connection document not found: {0}").format(d2d_id))
    except Exception as e:
        frappe.log_error(message=str(e), title="Error in downloading yearly ledger")
        frappe.throw(_("An error occurred while generating the report. Please try again."))
 
 
def get_summary_data(d2d_id):
    """Fetch summary data for all financial years for the given d2d_id."""
    try:
        # Fetch demand data
        demand_data = frappe.get_all(
            "D2D Demand Master",
            filters={"d2did": d2d_id, 'delete_demand':False},
            fields=["ass_year", "SUM(fees_amount) AS total_demand"],
            group_by="ass_year",
            order_by="ass_year ASC"
        )

        # Fetch credit data
        credit_data = frappe.get_all(
            "D2D Credit Master",
            filters={"d2did": d2d_id},
            fields=["year_ass", "SUM(amount) AS total_credit"],
            group_by="year_ass"
        )

        # Create a dictionary to hold total credits by year
        credit_summary = {entry['year_ass']: entry['total_credit'] for entry in credit_data}

        summary_data = []

        # Create a set of all years from demand and credit data
        all_years = set(entry['ass_year'] for entry in demand_data) | set(credit_summary.keys())

        # Process each year
        for year in sorted(all_years):
            total_demand = next((entry['total_demand'] for entry in demand_data if entry['ass_year'] == year), 0)
            total_credit = credit_summary.get(year, 0)  # Get credit for the year or 0 if not found
            balance = total_demand - total_credit

            summary_data.append({
                "financial_year": year,
                "demand": total_demand,
                "credit": total_credit,
                "balance": balance
            })
        return summary_data

    except Exception as e:
        frappe.log_error(message=str(e), title="Error in get_summary_data")
        return []




@frappe.whitelist()
def download_documents(doc, lang):
    if isinstance(doc, str): 
        doc = json.loads(doc)
    try:
        if lang:
            frappe.local.lang = lang
        cashdeskdoc =frappe.get_doc("Cash Desk", doc.get('name', 'Default Name'), ignore_permissions=True)
        d2d_doc = frappe.get_doc("D2D Connection", cashdeskdoc.get("d2d_id"), ignore_permissions=True)
        D2D_property = frappe.get_doc("D2D Property Type", d2d_doc.property_type, ignore_permissions=True)
        ulb = frappe.get_doc("ULB", d2d_doc.select_cityulb_name, ignore_permissions=True)

        payment_type = next(
            (pay for pay in ['cash', 'cheque', 'pos', 'upi'] if doc.get(pay)), "NA"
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



@frappe.whitelist()
def convert_usage_factur_code_to_name(doc):
        if isinstance(doc, str):
            try:
                doc = frappe.get_doc(json.loads(doc)) 
            except json.JSONDecodeError:
                doc = frappe.get_doc(doc)
        elif isinstance(doc, dict):
            doc = frappe.get_doc(doc)
        else:
            print("Doc is already a Frappe Document:", doc)
        usage_factur_test=doc.usage_factor
        usage_factor = frappe.db.get_value(
            'D2D Usage Factor',
            {'usage_factor_test': usage_factur_test},
            'name'
            )
        return usage_factor


