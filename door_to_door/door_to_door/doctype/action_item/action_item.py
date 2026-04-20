import frappe
from frappe.model.document import Document
import json
from datetime import datetime
from door_to_door.logs.d2d_workflow_log import log_workflow_details

class Actionitem(Document):
    pass


@frappe.whitelist()
def fetch_details_by_action_item_name(action_item_name):
    """
    Retrieve details for a specific Action Item using its name (ID).
    """
    try:        
   
        action_item = frappe.get_doc("Action item", action_item_name)

        return {
            "success": True,
            "message": "Action item details fetched successfully",
            "doc": action_item.as_dict() 
        }

    except Exception as e:
        log_workflow_details(f"Error fetching action item details: {str(e)}")
        return {
            "success": False,
            "message": f"Error: {str(e)}"
        }



@frappe.whitelist()
def process_noc_action(action_type, noc_application_id, remarks=None, attachment=None):
    """
    Central function to handle all NOC application actions (approve/reject/return)
    """
    try:
        # 1. Get the NOC application
        noc_doc = frappe.get_doc("Door to Door Apply for NOC", noc_application_id)
        current_status = noc_doc.workflow_state
        
        # 2. Get the workflow and next state
        workflow = frappe.get_doc("Workflow", {"document_type": "Door to Door Apply for NOC"})
        next_state = get_next_state(workflow, current_status, action_type)
        
        # 3. Update NOC application status
        noc_doc.workflow_state = next_state
        noc_doc.save()
        log_workflow_details(f"NOC application {action_type}d successfully")
        
        # 4. Create action item entry
        create_action_log(
            noc_doc=noc_doc,
            action_type=action_type,
            previous_state=current_status,
            next_state=next_state,
            remarks=remarks,
            attachment=attachment
        )
        
        return {
            "success": True,
            "message": f"NOC application {action_type}d successfully",
            "new_state": next_state
        }
        
    except Exception as e:
        log_workflow_details(f"Error in NOC action processing: {str(e)}")
        return {
            "success": False,
            "message": f"Error processing action: {str(e)}"
        }

def get_next_state(workflow, current_state, action_type):
    """
    Determine the next state based on current state and action type
    """
    for transition in workflow.transitions:
        if transition.state == current_state and transition.action.lower() == action_type.lower():
            return transition.next_state
    frappe.throw(f"No valid transition found for {current_state} with action {action_type}")
    log_workflow_details(f"No valid transition found for {current_state} with action {action_type}")

def create_action_log(noc_doc, action_type, previous_state, next_state, remarks, attachment):
    """
    Create a new Action Item entry for tracking
    """
    action_item = frappe.new_doc("Action item")
    
    # Set basic details
    action_item.application_number = noc_doc.name
    action_item.status = next_state
    action_item.remark = remarks or f"Document {action_type}d: {previous_state} → {next_state}"
    action_item.submitted_date = frappe.utils.today()
    action_item.submitted_time = frappe.utils.now()
    action_item.user_id = frappe.session.user
    action_item.attachment = attachment
    action_item.check_action_item = 1
    
    # Copy all relevant fields from NOC application
    field_mappings = {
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
        "attach_recipts": ["attachment"]
    }
    
    # Copy data from NOC application to Action Item using the mapping
    for noc_field, action_fields in field_mappings.items():
        value = noc_doc.get(noc_field)
        if value is not None:
            for action_field in action_fields:
                action_item.set(action_field, value)
        else:
            log_workflow_details(f"Field {noc_field} not found in NOC document")
    
    action_item.save()
    return action_item


@frappe.whitelist()
def get_action_history(application_number):
    """
    Get all action items for an application
    """
    try:
        action_items = frappe.get_all(
            "Action item",
            filters={
                "application_number": application_number
                # "check_action_item": 1  # Only get items created through actions
            },
            fields=[
                "name", "status",
                "applied_by", "attachment", "remark",
                "creation", "owner"
            ],
            order_by="creation asc"
        )
        
        return action_items

    except Exception as e:
        log_workflow_details(f"Error fetching action history: {str(e)}")
        return None

