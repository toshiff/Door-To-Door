import frappe
import json


@frappe.whitelist()
def get_d2d_connections(filters, start=0, limit=20):
    # Parse the filters from JSON string to dictionary
    if isinstance(filters, str):
        filters = json.loads(filters)    
    # Define filters
    if filters["action_type"] == 'Freeze':
        filters["freeze_connection"]=0
        filters.pop("action_type", None)
    elif filters["action_type"] == 'Unfreeze':
        filters["freeze_connection"]=1
        filters.pop("action_type", None)
    connections = frappe.get_list("D2D Connection", fields="*", filters=filters, start=start, limit=limit)

    for connection in connections:
        if connection.get('ward'):
            ward_name = frappe.db.get_value('Ward', {'ward': connection['ward']}, 'ward_name')
            connection['ward'] = ward_name
        if connection.get('zone'):
            zone_name = frappe.db.get_value('Zone', {'zone': connection['zone']}, 'zone_name')
            connection['zone'] = zone_name
        if connection.get('colony'):
            colony_name = frappe.db.get_value('Colony', {'colony_code': connection['colony']}, 'colony')
            connection['colony'] = colony_name
        if connection.get('usage_factor'):
            usage_factor = frappe.db.get_value('D2D Usage Factor', {'name': connection['usage_factor']}, 'usage_factor_test')
            connection['usage_factor'] = usage_factor
        if connection.get('property_type'):
            colony_name = frappe.db.get_value('D2D Property Type', {'name': connection['property_type']}, 'connection_type_text')
            connection['connection_type'] = colony_name
        connection["owner_address"] = f"{connection.get('house_number_in_english', '')} {connection.get('localityin_english', '')} {connection.get('ward', '')} {connection.get('zone', '')} {connection.get('postal_code', '')} {connection.get('city', '')}".strip()
    return connections
