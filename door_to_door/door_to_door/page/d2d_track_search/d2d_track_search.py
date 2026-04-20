import frappe
import json
 

@frappe.whitelist()
def get_filtered_data(filters):
    filters = json.loads(filters)
    connections = get_noc_applications(filters)
    return {
        'connections': connections
    }


def get_noc_applications(filters):
    # If filters is a string (like a JSON string), convert it to a dictionary
    if isinstance(filters, str):
        filters = json.loads(filters)

    # Construct the filters for Apply for NOC
    noc_filters = {}
    
    if filters.get('ulb'):
        noc_filters['ulb1'] = filters['ulb']
    if filters.get('ward'):
        ward_id = frappe.db.get_value('Ward', {'ward_name': filters['ward']}, 'ward')
        if ward_id:
            noc_filters['ward1'] = ward_id
    if filters.get('zone'):
        zone_id = frappe.db.get_value('Zone', {'zone_name': filters['zone']}, 'zone')
        if zone_id:
            noc_filters['zone1'] = zone_id
    if filters.get('colony'):
        colony_id = frappe.db.get_value('Colony', {'colony': filters['colony']}, 'colony_code')
        if colony_id:
            noc_filters['colony1'] = colony_id
    if filters.get('d2d_id'):
        noc_filters['d2d_id'] = filters['d2d_id']
    if filters.get('old_door_to_door_id'):
        noc_filters['old_door_to_door_id'] = filters['old_door_to_door_id']
    if filters.get('property_id'):
        noc_filters['property_id'] = filters['property_id']
    if filters.get('old_property_id'):
        noc_filters['old_property_id'] = filters['old_property_id']
    if filters.get('samagra_id'):
        noc_filters['samagra_id'] = filters['samagra_id']

    if filters.get('name'):
        noc_filters['name'] = filters['name']
    if filters.get('status'):
        noc_filters['workflow_state'] = filters['status']

    if filters.get('mobile_number'):
        partial_mobile_number = filters['mobile_number']
        noc_filters['mobile_number_1'] = ['like', '%' + partial_mobile_number + '%' ]   

    # noc_filters['freeze_connection'] = 0

    # Fetch filtered connections with specific fields to optimize performance
    filtered_connections = frappe.get_all('Door to Door Apply for NOC', 
        fields=['name', 'workflow_state', 'creation', 'owner', 'applied_by', 'door_to_door_id', 'ward1', 'zone1', 'colony1', 'mobile_number_1'], 
        filters=noc_filters)

    # Fetch names for ward, zone, and colony
    for connection in filtered_connections:
        if connection.get('ward1'):
            connection['ward_name'] = frappe.db.get_value('Ward', connection['ward1'], 'ward_name')
        if connection.get('zone1'):
            connection['zone_name'] = frappe.db.get_value('Zone', connection['zone1'], 'zone_name')
        if connection.get('colony1'):
            connection['colony_name'] = frappe.db.get_value('Colony', connection['colony1'], 'colony')

    return filtered_connections





