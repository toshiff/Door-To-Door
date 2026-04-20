import frappe
import json

@frappe.whitelist()
def get_consumer_record(filters):

    try:
        data = json.loads(filters)
    except json.JSONDecodeError as e:
        print(f"JSON decoding failed: {e}")
        data = None  # Or handle the error as needed
    # filters = json.loads(filters)
    filters = json.loads(filters) if filters.strip() else {}
    table_data = {}
    conditions = ""
    if filters.get("from_date") and filters.get("to_date"):
        conditions += f""" and c.creation BETWEEN '{filters.get("from_date")}' AND '{filters.get("to_date")}' """
    if filters.get("ward"):
        conditions += f""" and ward = '{filters.get("ward")}'"""
    if filters.get("zone"):
        conditions += f""" and zzone = '{filters.get("zone")}'"""

    sql = f"""  
            SELECT 
            c.select_cityulb_name,c.d2d_id,c.applicant_name_in_english,c.rate,c.ward,c.zone,
            (Select colony from `tabColony` where name = c.colony) as colony, CONCAT_WS(', ', c.house_number_in_english, c.city, c.postal_code) AS address , c.mobile_number, c.old_door_to_door_id, c.property_id, c.property_type, c.rate_zone, c.usage_factor         
            FROM `tabD2D Connection` c
            inner join `tabD2D Demand Master` dm 
            on c.d2d_id = dm.d2did
            WHERE dm.arrear_balance > 0  {conditions};
    """
    result = frappe.db.sql(sql,as_dict=1)
    data_table_column = ['ULB Code','Connectio ID','Consumer Name','Rate','Ward','Zone','Colony','Address', 'Mobile Number','Door to Door ID','Property ID','Property Type','Rate Zone','Usage Sub Type']
    table_data['columns'] = data_table_column
    table_data['data'] = result
    return table_data
