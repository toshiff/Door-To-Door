
import frappe
import json

@frappe.whitelist()
def get_all_Billing_related_data(filters=None):
    """
    Retrieves filtered record counts:
    1. Total counts from 'D2D Connection' and 'D2D Demand Master'.
    2. Count of 'D2D Connection' not in 'D2D Demand Master' and not in error (unique D2D IDs missing in both).
    3. Count of demand errors by Doctype.
    """
    filters = json.loads(filters)

    # Prepare filters
    connection_filters = {}
    connection_filters['system_generated']=True
    if filters.get('select_cityulb_name'):
        connection_filters['ulb'] = filters['select_cityulb_name']
    if filters.get('year'):
        connection_filters['ass_year'] = filters['year']
    if filters.get('month'):
        connection_filters['zmonth'] = filters['month']

    # Map month names to numbers
    month_map = {
        "January": "1", "February": "2", "March": "3",
        "April": "4", "May": "5", "June": "6",
        "July": "7", "August": "8", "September": "9",
        "October": "10", "November": "11", "December": "12"
    }
    if 'zmonth' in connection_filters:
        connection_filters['zmonth'] = month_map.get(connection_filters['zmonth'], connection_filters['zmonth'])
        
        filters['month'] = month_map.get(filters['month'], filters['month'])

    # Count records from 'D2D Connection'
    d2d_connection_count = frappe.db.count('D2D Connection', filters={'select_cityulb_name':filters.get('select_cityulb_name'),'freeze_connection' : 0})

    # Count records from 'D2D Demand Master'
    d2d_demand_master_count = frappe.db.count('D2D Demand Master', filters=connection_filters)
    demand_results = frappe.get_all('D2D Demand Master', filters=connection_filters,fields=["d2did"])
    existing_d2d_ids = set(record.d2did for record in demand_results)
    connections = frappe.get_all(
        'D2D Connection', 
        filters={'select_cityulb_name': filters.get('select_cityulb_name'),'freeze_connection' : 0}, 
        fields=['name']
    )
    
    # Initialize a counter and a list to store missing d2did values
    new_d2did_count = 0
    missing_d2dids = []
    # Loop through the connections and check if each one is in existing_d2d_ids
    for connection in connections:
        if connection.name not in existing_d2d_ids:
            new_d2did_count += 1  # Increment the counter if d2did is missing in Demand Master
            missing_d2dids.append(connection.name)  # Add missing d2did to the list
    
    # Print the count and the missing d2dids
    if filters.get('month'):
        demand_error_count = frappe.db.count('Demand Error', filters={
            'ulb': filters.get('select_cityulb_name'),
            'fiscal_year': filters.get('year'),
            'month': filters.get('month') or None,
        })
    else:
        demand_error_count = frappe.db.count('Demand Error', filters={
            'ulb': filters.get('select_cityulb_name'),
            'fiscal_year': filters.get('year')
        })

    # Return counts and IDs not in both
    return {
        'd2d_connection_count': d2d_connection_count,
        'd2d_demand_master_count': d2d_demand_master_count,
        'demand_error_count':demand_error_count,
        'new_d2did_count':new_d2did_count,
   
    }
