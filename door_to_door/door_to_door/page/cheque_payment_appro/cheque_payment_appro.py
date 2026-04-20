import frappe
import json
from datetime import datetime
from frappe import _
from frappe.utils import getdate, formatdate, flt
from door_to_door.door_to_door.doctype.cash_desk.cash_desk import save_payment_entry

@frappe.whitelist()
def get_d2d_recipt_cheque_data(filters):
    

    # Parse filters JSON string
    filters = json.loads(filters)
    door_to_door_id = filters.get("door_to_door_id")
    user_id = filters.get("user_id")
    cheque_number = filters.get("cheque_number")
    cheque_collection_date = filters.get("cheque_collection_date")
    # Prepare base filter conditions
    conditions = {
        # "d2d_id": door_to_door_id,
        'owner': user_id,
        "Cheque": 1,
        "Status": "Pending",
        "delete_bill_payment_receipt": 0
    }

    if door_to_door_id:
        conditions["d2d_id"] = door_to_door_id  # 'owner' field stores the user_id in 'Cash Desk'
    if cheque_number:
        conditions["cnumber"] = cheque_number  # 'cnumber' field for cheque number

    # If cheque_collection_date is provided, filter by the date part of the creation field
    if cheque_collection_date:
        # Use 'like' operator to match the date part only (yyyy-mm-dd)
        conditions["creation"] = ["like", f"{cheque_collection_date}%"]


    # Fetch all records matching the initial conditions
    cheque_records = frappe.get_all(
        "Cash Desk",
        filters=conditions,
        fields=[
            "cdate", "cnumber", "bank_name", "consumer_name1",
            "name", "fees_amount", "d2d_id", "creation", "mobile_number1"
        ]
    )
    
    # Debugging cheque records to check if they match the date correctly
    for record in cheque_records:
        # Directly use the date object without calling .date()
        creation_date = record['creation']  # Already a datetime.date object

    # Process each record to format date fields and add separate creation_date and creation_time fields
    processed_records = []
    for record in cheque_records:
        # Format 'cdate' field to DD-MM-YYYY
        if record.get("cdate"):
            record["cdate"] = record["cdate"].strftime("%d-%m-%Y")  # Change format to DD-MM-YYYY

        # Split 'creation' into date and time and format the time to HH:MM:SS
        creation_datetime = record.get("creation")
        if creation_datetime:
            creation_date = creation_datetime.date()
            creation_time = creation_datetime.time()
            record["creation_date"] = creation_date.strftime("%d-%m-%Y") if creation_date else None
            record["creation_time"] = creation_time.strftime("%H:%M:%S") if creation_time else None
        else:
            record["creation_date"] = None
            record["creation_time"] = None
        current_user = frappe.session.user
        # Add the current logged-in user to the record
        record["current_user"] = current_user

        # Add the processed record to the list
        processed_records.append(record)
    
    # Return processed_records if found, otherwise return 0
    if processed_records:
        return {"data": processed_records}
    else:
        return 0

@frappe.whitelist()
def get_cash_desk_record(cash_desk_records):
    """
    Fetch Cash Desk records and return as JSON.
    """
    if isinstance(cash_desk_records, str):
        cash_desk_records = frappe.utils.json.loads(cash_desk_records)

    cash_desk_docs = []
    for cash_desk_record in cash_desk_records:
        cheque_doc = frappe.get_doc("Cash Desk", cash_desk_record)
        cash_desk_docs.append(cheque_doc.as_dict())  # Convert to dictionary for JSON serialization
        save_payment_entry(cash_desk_docs[-1])
    return frappe.utils.response.json_handler(cash_desk_docs)


@frappe.whitelist()
def update_cheque_status(cash_desk_id, status):
    # Ensure cash_desk_id is a list
    if isinstance(cash_desk_id, str):
        cash_desk_id = frappe.utils.json.loads(cash_desk_id)  # Convert JSON string to list

    # Loop through each cash desk ID
    for desk_id in cash_desk_id:
        try:
            # Get the Cash Desk document
            cheque_doc = frappe.get_doc('Cash Desk', desk_id)
            cheque_doc.status = status
            cheque_doc.save()  # Save changes to the document
        except frappe.DoesNotExistError:
            # Handle the case where the document does not exist
            frappe.msgprint(_('Cash Desk {0} not found').format(desk_id))
        except Exception as e:
            # Handle any other exceptions
            frappe.msgprint(_('Error updating Cash Desk {0}: {1}').format(desk_id, str(e)))
        if status == 'Confirmed':
            save_payment_entry(cheque_doc)
    # Commit the changes to the database
    frappe.db.commit()
    return 'success'
