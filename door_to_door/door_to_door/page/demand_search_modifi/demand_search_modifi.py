import frappe
import json


@frappe.whitelist()
def get_filtered_data(filters):
    filters = json.loads(filters)
    
    
    mappings = get_mappings(filters)
    
    
    connections = get_d2d_update_connections(filters)
    
    
    return {
        'mappings': mappings,
        'connections': connections
    }

import frappe

@frappe.whitelist(allow_guest=True)
def check_door_to_door_match(filters):
    # Ensure filters are in a dictionary format
    filters = frappe.parse_json(filters)

    # Extract door_to_door_id and other filter criteria
    door_to_door_id = filters.get('door_to_door_id')
    ulb = filters.get('select_cityulb_name')
    ward = filters.get('ward')
    zone = filters.get('zone')
    colony = filters.get('colony')
    old_property_id = filters.get('old_property_id')
    mobile_number = filters.get('mobile_number')
    consumer_name = filters.get('consumer_name')

    # Basic validation: Ensure door_to_door_id and ulb are provided
    if not door_to_door_id or not ulb:
        return {'is_match': False}

    # Construct the query with all available filters
    conditions = []
    conditions.append(f"`tabD2D Connection`.name = '{door_to_door_id}'")
    conditions.append(f"`tabD2D Connection`.select_cityulb_name = '{ulb}'")

    if ward:
        conditions.append(f"`tabD2D Connection`.ward = '{ward}'")
    if zone:
        conditions.append(f"`tabD2D Connection`.zone = '{zone}'")
    if colony:
        conditions.append(f"`tabD2D Connection`.colony = '{colony}'")
    if old_property_id:
        conditions.append(f"`tabD2D Connection`.old_property_id = '{old_property_id}'")
    if mobile_number:
        conditions.append(f"`tabD2D Connection`.mobile_number = '{mobile_number}'")
    if consumer_name:
        conditions.append(f"`tabD2D Connection`.applicant_name_in_english LIKE '%{consumer_name}%'")

    # Combine all conditions into a single query
    condition_str = " AND ".join(conditions)

    # Query to check if any matching records exist
    query = f"""
        SELECT COUNT(*) 
        FROM `tabD2D Connection`
        WHERE {condition_str}
    """

    # Execute the query
    result = frappe.db.sql(query, as_dict=True)
    
    # Check if the result has any matching records
    if result and result[0]['COUNT(*)'] > 0:
        return {'is_match': True}
    else:
        return {'is_match': False}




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
        LIMIT 20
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
        query_filters['applicant_name_in_english'] = filters['consumer_name']
    if filters.get('old_door_to_door_id'):
        query_filters['old_door_to_door_id'] = filters['old_door_to_door_id']
    if filters.get('old_property_id'):
        query_filters['old_property_id'] = filters['old_property_id']
    if filters.get('mobile_number'):
        partial_mobile_number = filters['mobile_number']
        query_filters['mobile_number'] = ['like', '%' + partial_mobile_number + '%']

    if filters.get('ward'):
        # ward_code = frappe.db.get_value('Ward', {'ward_name': filters['ward']}, 'ward')
        # query_filters['ward'] = ward_code
        query_filters['ward'] = filters['ward']
    if filters.get('zone'):
        # zone_code = frappe.db.get_value('Zone', {'zone_name': filters['zone']}, 'zone')
        # query_filters['zone'] = zone_code
        query_filters['zone'] = filters['zone']
    if filters.get('colony'):
        # colony_code = frappe.db.get_value('Colony', {'colony': filters['colony']}, 'colony_code')
        # query_filters['colony'] = colony_code
        query_filters['colony'] = filters['colony']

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


