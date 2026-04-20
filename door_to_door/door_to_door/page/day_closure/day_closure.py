import frappe
from frappe.model.document import Document
from frappe.utils import nowdate
import json
import openpyxl
from io import BytesIO
from frappe.utils.pdf import get_pdf
from frappe import _

from datetime import datetime
from datetime import datetime
@frappe.whitelist()
def get_d2d_connections(filters):
    filters = frappe.parse_json(filters)
    user_id = filters.get("user_id")
    day_closure_date = filters.get("day_closure_date")

    # Validate and parse day_closure_date if provided
    if day_closure_date:
        day_closure_date = datetime.strptime(day_closure_date, "%Y-%m-%d").date()

    data = frappe.get_all(
        "Cash Desk",
        filters={"owner":user_id},
        fields=["name", "owner", "creation", "cash", "cheque", "pos", "upi", "d2d_id", "consumer_name1", "total_payment", 
                "ward1", "colony1", "zone1", "mobile_number1", "amount", "cnumber", "bank_name", 
                "penalty3", "advance", "arrear_fees", "transcation_date","cdate","remark","uld_name1"]
    )

    if day_closure_date:
        for record in data:
            creation_datetime = record["creation"]
            if isinstance(creation_datetime, str):
                creation_datetime = datetime.strptime(creation_datetime, "%Y-%m-%d %H:%M:%S")
            record["year"] = creation_datetime.year
        data = [record for record in data if record["creation"].date() == day_closure_date]

    payment_summary = {
        "cash": {"records": [], "amount": 0},
        "cheque": {"records": [], "amount": 0},
        "pos": {"records": [], "amount": 0},
        "upi": {"records": [], "amount": 0}
    }

    # Iterate over all records to accumulate totals and collect records for each payment type
    for record in data:
        amount = record.get("amount", 0)

        if amount > 0:
            for payment_type in ["cash", "cheque", "pos", "upi"]:
                payment_value = record.get(payment_type, 0)
                if payment_value > 0:
                    payment_summary[payment_type]["amount"] += amount
                    payment_summary[payment_type]["records"].append({
                        "payment_mode": payment_type,
                        "transaction_id": record["name"],
                        "posting_date": record["creation"].date(),
                        "amount": amount,
                        "uld_name1": record["uld_name1"],
                        "applicant_name_in_english": record.get("consumer_name1", "N/A"),
                        "d2d_id": record.get("d2d_id", "N/A"),
                        "ward1": record.get("ward1", "N/A"),
                        "colony1": record.get("colony1", "N/A"),
                        "mobile_number1": record.get("mobile_number1", "N/A"),
                        "zone1": record.get("zone1", "N/A"),
                        "total_current_amount": record.get("total_current_amount", "N/A"),
                        "cnumber": record.get("cnumber", "N/A"),
                        "bank_name": record.get("bank_name", "N/A"),
                        "penalty3": record.get("penalty3", "N/A"),
                        "advance": record.get("advance", "0.00"),
                        "arrear_fees": record.get("arrear_fees", "N/A"),
                        "transcation_date": record.get("transcation_date", "N/A"),
                        "remark": record.get("remark", "N/A"),
                        "year": record.get("year", "N/A"),
                        "cdate": record.get("cdate", "N/A"),
                        "total_payment": record.get("total_payment", "0.00"),
                    })

    # Limit the records to the latest 5 for each payment type
    for payment_type in payment_summary:
        payment_summary[payment_type]["records"].sort(key=lambda x: x.get("posting_date", None), reverse=True)
        payment_summary[payment_type]["records"] = payment_summary[payment_type]["records"][:5]

    # Prepare result data and total dictionary
    result_data = {
        "cash": payment_summary["cash"]["records"],
        "cheque": payment_summary["cheque"]["records"],
        "pos": payment_summary["pos"]["records"],
        "upi": payment_summary["upi"]["records"]
    }

    total_dict = {
        "cash": payment_summary["cash"]["amount"],
        "cheque": payment_summary["cheque"]["amount"],
        "pos": payment_summary["pos"]["amount"],
        "upi": payment_summary["upi"]["amount"]
    }

    # Return the response with data and totals
    return {
        "data": result_data,
        "totals": total_dict
    }