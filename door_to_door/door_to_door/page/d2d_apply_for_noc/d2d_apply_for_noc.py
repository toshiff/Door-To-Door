import frappe
import json

@frappe.whitelist()
def get_filtered_data(filters):
    filters = json.loads(filters)
    mappings = get_mappings(filters)
    connections = get_connections(filters)
    return {
        'mappings': mappings,
        'connections': connections
    }

def get_mappings(filters):
    # Construct the SQL query with filters
    query = """
        SELECT 
            mapping.name,
            mapping.ulb,
            mapping.ward,
            ward.ward_name,
            mapping.zone,
            zone.zone_name,
            mapping.colony,
            colony.colony AS colony_name,
            mapping.rate_zone
        FROM `tabULB Ward Zone Mapping` mapping
        LEFT JOIN `tabWard` ward ON mapping.ward = ward.ward
        LEFT JOIN `tabZone` zone ON mapping.zone = zone.zone
        LEFT JOIN `tabColony` colony ON mapping.colony = colony.colony_code
        WHERE 1=1
    """
    
    # Add filters to the query
    if filters.get('ulb'):
        query += " AND mapping.ulb = %(ulb)s"
    if filters.get('ward'):
        query += " AND ward.ward_name = %(ward)s"
    if filters.get('zone'):
        query += " AND zone.zone_name = %(zone)s"
    if filters.get('colony'):
        query += " AND colony.colony = %(colony)s"

    # Add sorting: Alphabetical order for Colony, Numerical order for Ward, and Zone
    query += """
        ORDER BY
            colony.colony ASC,    -- Alphabetically sort colonies
            CAST(ward.ward_name AS UNSIGNED) ASC,  -- Sort numerically for ward
            CAST(zone.zone_name AS UNSIGNED) ASC   -- Sort numerically for zone
    """

    return frappe.db.sql(query, filters, as_dict=True)

def get_connections(filters):
    # Construct the filters for connections
    connection_filters = {}
    if filters.get('ulb'):
        connection_filters['select_cityulb_name'] = filters['ulb']
    if filters.get('ward'):
        connection_filters['ward'] = filters['ward']
    if filters.get('zone'):
        connection_filters['zone'] = filters['zone']
    if filters.get('colony'):
        connection_filters['colony'] = filters['colony']
    if filters.get('d2d_id'):
        connection_filters['name'] = filters['d2d_id']
    if filters.get('old_door_to_door_id'):
        connection_filters['old_door_to_door_id'] = filters['old_door_to_door_id']
    if filters.get('property_id'):
        connection_filters['property_id'] = filters['property_id']
    if filters.get('old_property_id'):
        connection_filters['old_property_id'] = filters['old_property_id']
    if filters.get('samagra_id'):
        connection_filters['samagra_id'] = filters['samagra_id']
    if filters.get('mobile_number'):
        partial_mobile_number = filters['mobile_number']
        connection_filters['mobile_number'] = ['like', '%' + partial_mobile_number + '%']
 
    connection_filters['freeze_connection'] = 0

    filtered_connections = frappe.get_all('D2D Connection', fields=['*'], filters=connection_filters)
    
    # Fetch names for ward, zone, colony, and rate_zone
    for connection in filtered_connections:
        if connection.get('ward'):
            connection['ward_name'] = frappe.db.get_value('Ward', connection['ward'], 'ward_name')
        if connection.get('zone'):
            connection['zone_name'] = frappe.db.get_value('Zone', connection['zone'], 'zone_name')
        if connection.get('colony'):
            connection['colony_name'] = frappe.db.get_value('Colony', connection['colony'], 'colony')
        if connection.get('rate_zone'):
            connection['rate_zone_name'] = frappe.db.get_value('Rate Zone', connection['rate_zone'], 'rate_zone_name')
    
    
    
    return filtered_connections