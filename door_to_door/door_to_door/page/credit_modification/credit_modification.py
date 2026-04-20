import frappe
import json

@frappe.whitelist()
def get_filtered_data(filters):
    filters = json.loads(filters)  # Parse the filters from a JSON string into a dictionary
    
    mappings = get_mappings(filters)
    connections = get_d2d_update_connections(filters)
    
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
    
    # Strict filtering: If both colony and zone are selected, retrieve only wards mapped to both
    if filters.get('colony') and filters.get('zone'):
        query += " AND mapping.zone = %(zone)s AND mapping.colony = %(colony)s"
    
    # Add sorting: Alphabetical order for Colony, Numerical order for Ward, and Zone
    query += """
        ORDER BY
            colony.colony ASC,    -- Alphabetically sort colonies
            CAST(ward.ward_name AS UNSIGNED) ASC,  -- Sort numerically for ward
            CAST(zone.zone_name AS UNSIGNED) ASC   -- Sort numerically for zone
    """
    
    return frappe.db.sql(query, filters, as_dict=True)



@frappe.whitelist()
def get_d2d_update_connections(filters):
    # Parse the filters from JSON string to dictionary if it's not already a dictionary
    if isinstance(filters, str):
        filters = json.loads(filters)
        
    # Define filters
    query_filters = {}
    if filters.get('select_cityulb_name'):
        query_filters['select_cityulb_name'] = filters['select_cityulb_name']
        
    if filters.get('door_to_door_id'):
        query_filters['name'] = filters['door_to_door_id']
    if filters.get('property_id'):
        query_filters['property_id'] = filters['property_id']
    if filters.get('consumer_name'):
        query_filters['consumer_name'] = filters['consumer_name']
    if filters.get('old_door_to_door_id'):
        query_filters['old_id'] = filters['old_door_to_door_id']
    if filters.get('old_property_id'):
        query_filters['old_property_id'] = filters['old_property_id']
    if filters.get('mobile_number'):
        query_filters['mobile_number'] = filters['mobile_number']
    if filters.get('ward'):
        ward_code = frappe.db.get_value('Ward', {'ward_name': filters['ward']}, 'ward')
        query_filters['ward'] = ward_code
    if filters.get('zone'):
        zone_code = frappe.db.get_value('Zone', {'zone_name': filters['zone']}, 'zone')
        query_filters['zone'] = zone_code
    if filters.get('colony'):
        colony_code = frappe.db.get_value('Colony', {'colony': filters['colony']}, 'colony_code')
        query_filters['colony'] = colony_code

    query_filters['freeze_connection'] = 0
    # Query the data from the 'D2D Connection' DocType with filters
    connections = frappe.get_all('D2D Connection', fields=['*'], filters=query_filters, limit=20)
    
    # Fetch full names of ward, zone, and colony
    for connection in connections:
        if connection.get('ward'):
            ward_name = frappe.db.get_value('Ward', {'ward': connection['ward']}, 'ward_name')
            connection['ward_name'] = ward_name
        if connection.get('zone'):
            zone_name = frappe.db.get_value('Zone', {'zone': connection['zone']}, 'zone_name')
            connection['zone_name'] = zone_name
        if connection.get('colony'):
            colony_name = frappe.db.get_value('Colony', {'colony_code': connection['colony']}, 'colony')
            connection['colony_name'] = colony_name

    # Return the data as a dictionary
    return {'data': connections}




# @frappe.whitelist()
# def get_zones_by_ward(ward_name):
    # ward_code = frappe.db.get_value('Ward', {'ward_name': ward_name}, 'ward')
    # zones = frappe.db.sql("""
    #     SELECT DISTINCT z.zone_name
    #     FROM `tabD2D Connection` d2d
    #     JOIN `tabZone` z ON d2d.zone = z.zone
    #     WHERE d2d.ward = %s
    # """, (ward_code,), as_dict=True)
    # return [zone['zone_name'] for zone in zones]


@frappe.whitelist()
def get_colonies_by_zone_and_ward(zone_name=None, ward_name=None):
    conditions = []
    values = []

    if ward_name:
        ward_code = frappe.db.get_value('Ward', {'ward_name': ward_name}, 'ward')
        conditions.append("d2d.ward = %s")
        values.append(ward_code)
    if zone_name:
        zone_code = frappe.db.get_value('Zone', {'zone_name': zone_name}, 'zone')
        conditions.append("d2d.zone = %s")
        values.append(zone_code)

    where_clause = " AND ".join(conditions) if conditions else "1=1"

    colonies = frappe.db.sql(f"""
        SELECT DISTINCT c.colony
        FROM `tabD2D Connection` d2d
        JOIN `tabColony` c ON d2d.colony = c.colony_code
        WHERE {where_clause}
    """, values, as_dict=True)
    return [colony['colony'] for colony in colonies]
