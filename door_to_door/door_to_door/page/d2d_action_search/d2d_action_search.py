import frappe
import json
from door_to_door.logs.d2d_workflow_log import log_workflow_details

@frappe.whitelist()
def get_filtered_data(filters):
    filters = json.loads(filters)
    connections = get_connections(filters)
    return {
        'connections': connections
    }
@frappe.whitelist()
def get_connections(filters):
    # Construct the filters for connections
    connection_filters = {}
    if filters.get('ulb'):
        ulb1 = frappe.db.get_value('ULB', {'name': filters['ulb']}, 'name')
        connection_filters['ulb1'] = ulb1

    if filters.get('application_number'):
        connection_filters['name'] = filters['application_number']
    if filters.get('ward'):
        ward_name = frappe.db.get_value('Ward', {'ward': filters['ward']}, 'ward_name')
        connection_filters['ward1'] = ward_name
    if filters.get('zone'):
        ward_name = frappe.db.get_value('Zone', {'zone': filters['zone']}, 'zone_name')
        connection_filters['zone1'] = ward_name
        # connection_filters['zone1'] = filters['zone']
    if filters.get('colony'):
        colony_name = frappe.db.get_value('Colony', {'colony_code': filters['colony']}, 'colony')
        connection_filters['colony1'] = colony_name
        # connection_filters['colony1'] = filters['colony']
    if filters.get('mobile_number'):
        connection_filters['mobile_number_1'] = ['like', '%' + filters['mobile_number'] + '%']
    if filters.get('status'):
        connection_filters['workflow_state'] = filters['status']

    if filters.get('from_date') and filters.get('to_date'):
        from_date_with_time = filters['from_date'] + ' 00:00:00'
        to_date_with_time = filters['to_date'] + ' 23:59:59'
        connection_filters['creation'] = ['between', [from_date_with_time, to_date_with_time]]
    
    # Fetch filtered data
    filtered_connections = frappe.get_all('Door to Door Apply for NOC', fields=['*'], filters=connection_filters)
    # Enrich data with additional details like ward, zone, and colony names
    for connection in filtered_connections:
        if connection.get('ward'):
            connection['ward1'] = frappe.db.get_value('Ward', connection['ward'], 'ward_name')
        if connection.get('zone'):
            connection['zone1'] = frappe.db.get_value('Zone', connection['zone'], 'zone_name')
        if connection.get('colony'):
            connection['colony1'] = frappe.db.get_value('Colony', connection['colony'], 'colony')
    
    return filtered_connections



@frappe.whitelist()
def create_view_action_item(noc_application_id):
    """
    Create or retrieve an Action Item entry when viewing from the search page.
    Prioritize existing entries with check_action_item = 1, then 0, and create new if none exist.
    """
    try:
        # Get the NOC application
        noc_doc = frappe.get_doc("Door to Door Apply for NOC", noc_application_id)
        current_status = noc_doc.workflow_state
        
        # Step 1: Check for an existing Action Item with check_action_item = 1
        existing_action_item = frappe.get_all(
            "Action item",
            filters={
                "application_number": noc_doc.name,
                "check_action_item": 1
            },
            fields=["name"],
            order_by="creation desc",
            limit=1
        )

        if existing_action_item:
            return {
                "success": True,
                "message": "Action item with check_action_item=1 exists",
                "name": existing_action_item[0].name
            }

        # Step 2: Check for an existing Action Item with check_action_item = 0
        existing_action_item = frappe.get_all(
            "Action item",
            filters={
                "application_number": noc_doc.name,
                "check_action_item": 0
            },
            fields=["name"],
            order_by="creation desc",
            limit=1
        )

        if existing_action_item:
            log_workflow_details(f"Existing action item with check_action_item=0 found: {existing_action_item[0].name}")
            return {
                "success": True,
                "message": "Action item with check_action_item=0 exists",
                "name": existing_action_item[0].name
            }

        # Step 3: Create a new Action Item if none exist
        log_workflow_details("No existing action item found, creating a new one.")
        action_item = frappe.new_doc("Action item")
        
        # Define a mapping from NOC fields to Action Item fields
        field_mapping = {
            "ulb1": ["ulb1", "city_ulb", "city_ulb1"],
            "old_property_id_1": ["old_property_id"],
            "colony1": ["colony1"],
            "aadhar_number": ["adhaar_number"],
            "mobile_number_1": ["mobile_num1"],
            "door_to_door_id": ["d2d_connection_id"],
            "consumer_name": ["consumer_name"],
            "property_type": ["property_type"],
            "samagra_id_1": ["samagra_id"],
            "property_id_1": ["property_id"],
            "ward1": ["ward1"],
            "connection_type": ["connection_type"],
            "email_id": ["email_id"],
            "zone1": ["zone1"],
            "usage_factor": ["usage_factor"],
            "applied_by": ["applied_by", "applied_by01"],
            "workflow_state": ["status"],
            "name": ["app_numb1"],
            "old_door_to_door_id_1": ["old_door_to_door_id"],
            "attach_recipts": ["attachment"],
            "description1": ["remark"]
        }
        
        # Copy data from NOC application to Action Item using the mapping
        for noc_field, action_fields in field_mapping.items():
            value = noc_doc.get(noc_field)
            if value is not None:
                for action_field in action_fields:
                    action_item.set(action_field, value)
            else:
                log_workflow_details(f"Field {noc_field} not found in NOC document or is None")

        # Set additional fields
        action_item.application_number = noc_doc.name
        action_item.status = current_status
        action_item.check_action_item = 0  # Initial view

        action_item.save()
        
        return {
            "success": True,
            "message": "New action item created successfully",
            "name": action_item.name
        }
        
    except Exception as e:
        log_workflow_details(f"Error creating view action item: {str(e)}")
        return {
            "success": False,
            "message": f"Error creating action item: {str(e)}"
        }