import frappe
import json


@frappe.whitelist()

def delete_cache_by_pattern(pattern):
    # Get all cache keys that match the pattern
    all_cache_keys = frappe.cache().get_keys(pattern)

    # Iterate over all matching cache keys and delete them
    for key in all_cache_keys:
        frappe.cache().delete_value(key)

# Example usage
delete_cache_by_pattern("*connections_with_demand_*")

# @frappe.whitelist()
# def get_connections_from_mappings(filters):
#     if isinstance(filters, str):
#         try:
#             filters = json.loads(filters)
#         except json.JSONDecodeError:
#             frappe.throw("Invalid filters format. Expected a dictionary or a JSON string.")
    

#     # Create a cache key based on the filters
#     cache_key = f"connections_with_demand_{json.dumps(filters, sort_keys=True)}"

#     # Check if the result is already cached
#     cached_connections = frappe.cache().get_value(cache_key)
#     if cached_connections:
#         return cached_connections

#     mappings = get_mappings(filters)

#     connections_with_demand = []  
#     batch_size = 100  # Process in batches

#     for i in range(0, len(mappings), batch_size):
#         batch_mappings = mappings[i:i + batch_size]
        
#         for mapping in batch_mappings:
#             # Build connection filters based on provided mappings and filters
#             connection_filters = {
#                 'freeze_connection': 0,  # Always checking for active connections
#                 'd2d_id': filters.get('d2d_id'),
#                 'old_door_to_door_id': filters.get('old_door_to_door_id'),
#                 'property_id': filters.get('property_id'),
#                 'old_property_id': filters.get('old_property_id'),
#                 'samagra_id': filters.get('samagra_id'),
#                 'mobile_number': filters.get('mobile_number')
#             }

#             # Add ward, zone, and colony to filters if they exist in the current mapping
#             if mapping.get('ward'):
#                 connection_filters['ward'] = mapping['ward']
#             if mapping.get('zone'):
#                 connection_filters['zone'] = mapping['zone']
#             if mapping.get('colony'):
#                 connection_filters['colony'] = mapping['colony']

#             # Filter out None values
#             connection_filters = {k: v for k, v in connection_filters.items() if v is not None}

#             # Print debug information about the connection filters
#             print(f"Using connection filters: {connection_filters}")

#             if connection_filters:
#                 connections = frappe.get_all(
#                     "D2D Connection",
#                     filters=connection_filters,
#                     fields=['name', 'select_cityulb_name', 'ward', 'zone', 'colony', 'rate_zone', 
#                             'old_door_to_door_id', 'applicant_name_in_english', 'mobile_number', 
#                             'property_type', 'connection_type', 'house_number_in_english'],
#                     order_by="colony ASC, ward ASC, zone ASC",
#                     limit=20  # This limit can be adjusted or removed based on your needs
#                 )

#                 # Print the number of connections fetched
#                 print(f"Fetched {len(connections)} connections with filters: {connection_filters}")

#                 # Fetch colony names if they exist
#                 for connection in connections:
#                     if connection['colony']:
#                         connection['colony_name'] = frappe.db.get_value('Colony', connection['colony'], 'colony')

#                 connection_names = [connection['name'] for connection in connections]

#                 # Fetch demand master data based on connection names
#                 demand_master_data = get_demand_master_data(connection_names)

#                 # Print the demand master data for debugging
#                 print(f"Demand master data for connections: {demand_master_data}")

#                 # Filter connections that have corresponding demand records
#                 connections_with_demand.extend([
#                     conn for conn in connections if conn['name'] in [demand['d2did'] for demand in demand_master_data]
#                 ])

#     # If no connections with demand are found, log and return an appropriate message
#     if not connections_with_demand:
#         print("No connections with demand found based on the selected filters.")
#         frappe.throw("No connections with demand found based on the selected filters.")

#     # Cache the result
#     frappe.cache().set_value(cache_key, connections_with_demand, expires_in_sec=120)

#     return connections_with_demand



@frappe.whitelist()
def get_demand_master_data(connection_names):
    if not connection_names:
        return []

    demand_master_data = frappe.get_all(
        "D2D Demand Master",
        filters={'d2did': ['in', connection_names]},
        fields=['name', 'd2did'],  
        order_by="due_date ASC"
    )
    
    return demand_master_data 

@frappe.whitelist()
def get_mappings(filters):
    if isinstance(filters, str):
        filters = json.loads(filters)

    # Create a cache key based on the filters
    cache_key = f"mappings_{json.dumps(filters, sort_keys=True)}"

    cached_data = frappe.cache().get_value(cache_key)
    if cached_data:
        return cached_data

    filter_conditions = {key: filters[key] for key in ['ulb', 'ward', 'zone', 'colony'] if filters.get(key)}

    mappings = frappe.get_all(
        "ULB Ward Zone Mapping",
        filters=filter_conditions,
        fields=['ulb', 'ward', 'zone', 'colony'],
        order_by="colony ASC, ward ASC, zone ASC"
    )

    frappe.cache().set_value(cache_key, mappings)

    return mappings