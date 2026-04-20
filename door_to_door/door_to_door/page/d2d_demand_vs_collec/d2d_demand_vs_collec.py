import frappe
import json
from datetime import datetime

@frappe.whitelist()
def get_record(filters):
    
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
        # DM.creation BETWEEN '2024-10-08' AND '2024-10-15'
        conditions += f""" and DM.creation BETWEEN '{filters.get("from_date")}' AND '{filters.get("to_date")}' and CM.creation BETWEEN '{filters.get("from_date")}' AND '{filters.get("to_date")}'"""
        # conditions += f" and CM.creation >= '{from_date}' and DM.creation >= '{from_date}'"
    # if filters.get("to_date"):
    #     conditions += f" and CM.creation <= '{to_date}' and DM.creation <= '{to_date}'"
    if filters.get("ward"):
        conditions += f""" and DM.ward = '{filters.get("ward")}'"""
    if filters.get("zone"):
        conditions += f""" and DM.zzone = '{filters.get("zone")}'"""

    sql = f"""        
        SELECT DM.zzone, DM.ward, SUM(DM.amount) as demand, SUM(CM.amount) as collection,
               ROUND((SUM(CM.amount) / SUM(DM.amount)) * 100, 2) AS collection_percentage
        FROM `tabD2D Demand Master` DM
        INNER JOIN `tabD2D Credit Master` CM 
        ON DM.d2did = CM.d2did 
        WHERE 1 = 1 {conditions}  
        GROUP BY DM.zzone, DM.ward
    """
    result = frappe.db.sql(sql, as_dict=1)
    for row in result:
        ward = frappe.db.get_value('Ward', {'name': row['ward']}, 'ward_name')
        row['ward'] = ward
        zone = frappe.db.get_value('Zone', {'name': row['zzone']}, 'zone_name')
        row['zzone'] = zone
    for record in result:
        for key, value in record.items():
            if value is None:
                record[key] = "N/A"
    data_table_column = ['Ward','Zone','Demand','Collection','Collection %']
    table_data['columns'] = data_table_column
    table_data['data'] = result
    return table_data


@frappe.whitelist()
def get_zone_wise_records(filters):
    try:
        data = json.loads(filters)
    except json.JSONDecodeError as e:
        print(f"JSON decoding failed: {e}")
        data = None  # Or handle the error as needed

    filters = json.loads(filters) if filters.strip() else {}
    table_data = {}
    sql = """
        SELECT 
            dm.ulb, dm.ward, dm.zzone,
            (Select colony FROM `tabColony` WHERE name = c.Colony) as colony,
            cm.name as receipt, cm.posting_date, cm.amount, cm.d2did,
            c.applicant_name_in_english,
            CONCAT(c.house_number_in_english, ', ', colony, ', ', c.city, ', ', c.postal_code) AS address,
            c.mobile_number, dm.ass_year

            FROM `tabD2D Demand Master` dm 

            INNER JOIN `tabD2D Credit Master` cm ON dm.d2did=cm.d2did 
            INNER JOIN `tabD2D Connection` c ON dm.d2did = c.name

    """
    result_new = []
    result = frappe.db.sql(sql,as_dict=1)
    if result:
        from_date_str = filters.get("from_date")
        to_date_str = filters.get("to_date")
        
        from_date = datetime.strptime(from_date_str, '%Y-%m-%d').date() if from_date_str else None
        to_date = datetime.strptime(to_date_str, '%Y-%m-%d').date() if to_date_str else None
        
        result_new = []
        for r in result:

            if isinstance(r['posting_date'], str):
                posting_date = datetime.strptime(r['posting_date'], '%Y-%m-%d').date()
            else:
                posting_date = r['posting_date'] 

            if from_date <= posting_date <= to_date:
                result_new.append(r)


        if filters.get("ward"):
            result = [r for r in result if r['ward'] == filters.get("ward")]
        if filters.get("zone"):
            result = [r for r in result if r['zzone'] == filters.get("zone")]
    for row in result_new:
        if row['posting_date']:
            row['receipt_date'] = row['posting_date'].strftime('%d/%m/%Y')

        ulb_name = frappe.db.get_value('ULB', {'name': row['ulb']}, 'ulb_name')
        if ulb_name:
            row['ulb'] = f"{row['ulb']}:{ulb_name}"
        else:
            row['ulb'] = f"{row['ulb']}"
        ward = frappe.db.get_value('Ward', {'name': row['ward']}, 'ward_name')
        row['ward'] = ward
        zone = frappe.db.get_value('Zone', {'name': row['zzone']}, 'zone_name')
        row['zzone'] = zone
    data_table_column = ['ULB Code','Zone','Ward','Colony','Receipt Number','Receipt Date','Amount','Door to Door ID','Consumer Name','Address', 'Mobile Number','Year']
    table_data['columns'] = data_table_column
    table_data['data'] = result_new
    for result_new in result_new:
        for key, value in result_new.items():
            if value is None:
                result_new[key] = "N/A"
    return table_data