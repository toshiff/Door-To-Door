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
        conditions += f""" and creation BETWEEN '{filters.get("from_date")}' AND '{filters.get("to_date")}' """
    if filters.get("ward"):
        conditions += f""" and ward = '{filters.get("ward")}'"""
    if filters.get("zone"):
        conditions += f""" and zone = '{filters.get("zone")}'"""

    sql = f"""  
            SELECT 
            select_cityulb_name,name,applicant_name_in_english,rate,ward,zone,
            (Select colony from `tabColony` where name = c.colony) as colony, CONCAT_WS(', ', house_number_in_english, city, postal_code) AS address , mobile_number, old_door_to_door_id, property_id, property_type, rate_zone, usage_factor
            FROM `tabD2D Connection` c
            WHERE 1=1 {conditions};
    """
    result = frappe.db.sql(sql,as_dict=1)
    for row in result:
        ulb_name = frappe.db.get_value('ULB', {'name': row['select_cityulb_name']}, 'ulb_name')
        if ulb_name:
            row['select_cityulb_name'] = f"{row['select_cityulb_name']}:{ulb_name}"
        else:
            row['select_cityulb_name'] = f"{row['select_cityulb_name']}"
        ward = frappe.db.get_value('Ward', {'name': row['ward']}, 'ward_name')
        row['ward'] = ward
        zone = frappe.db.get_value('Zone', {'name': row['zone']}, 'zone_name')
        row['zone'] = zone
    data_table_column = ['ULB Code','Connectio ID','Consumer Name','Rate','Ward','Zone','Colony','Address', 'Mobile Number','Door to Door ID','Property ID','Property Type','Rate Zone','Usage Sub Type']
    table_data['columns'] = data_table_column
    table_data['data'] = result
    for result in result:
        for key, value in result.items():
            if value is None:
                result[key] = "N/A"
    return table_data
