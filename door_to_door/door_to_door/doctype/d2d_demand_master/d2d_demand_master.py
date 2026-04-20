from datetime import datetime
import json
import frappe
import logging
from frappe.utils import now, getdate, get_last_day, add_months
from frappe.model.document import Document
# from door_to_door.controllers.queries import get_fiscal_year_end

class D2DDemandMaster(Document):
	pass

# logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Configure the logger
logger = logging.getLogger("d2d_demand_logs")
log_file_handler = logging.FileHandler(frappe.utils.cstr(frappe.utils.get_site_path("logs", "d2d_demand_master_errors.log")))
formatter = logging.Formatter('%(asctime)s - %(levelname)s - %(message)s')
log_file_handler.setFormatter(formatter)
logger.setLevel(logging.INFO) 
# logger.setLevel(logging.ERROR) 
logger.addHandler(log_file_handler)

def test():
    logger.info("Inside the generate_yearly_demand function...")
def create_demand_error_entry(ulb, d2d_id, fiscal_year, month, error_message):
	"""Helper function to log demand errors in the Demand Error Doctype."""
	try:
		error_entry = frappe.get_doc({
			'doctype': 'Demand Error',
			'ulb': ulb,
			'd2d_id': d2d_id,
			'fiscal_year': fiscal_year,
			'month': month,
			'error': error_message,
			'demand_generated': 0
		})
		error_entry.insert()
		frappe.db.commit()
	except Exception as e:
		logger.error

@frappe.whitelist()
def reschedule_demand_generation(filter):
    """
    Reschedules the demand generation process for D2D connections based on billing period mappings.
    """
    try:
        ulb = "0223"
        connections = frappe.get_all('Demand Error', fields=['*'], filters=filter)
        # logger.info('Connections from Demand Error: %s', connections)

        if not connections:
            # logger.info("No connections found in Demand Error. Exiting.")
            return

        # Fetch Billing Period Mapping
        billing_period_data = frappe.get_all(
            'D2D Billing Period Mapping',
            fields=['billing_period'],
            filters={'ulb': ulb}
        )
        if not billing_period_data:
            frappe.throw(f"No billing period mapping found for ULB: {ulb}")

        billing_period = billing_period_data[0].get('billing_period')
        new_demand_created = False

        for connection in connections:
            d2d_id = connection['d2d_id']

            # Fetch D2D Connection details
            d2d_connection = frappe.get_all('D2D Connection', fields=['*'], filters={"name": d2d_id})
            if not d2d_connection:
                # logger.warning("No D2D Connection found for ID: %s. Skipping.", d2d_id)
                continue

            d2d_connection = d2d_connection[0]  # Take the first entry if multiple exist

            fiscal_year = connection['fiscal_year']
            fiscal_start_year, fiscal_end_year = map(int, fiscal_year.split('-'))
            fiscal_end_year += 2000
            fiscal_start = getdate(f"{fiscal_start_year}-04-01")
            fiscal_end = getdate(f"{fiscal_end_year}-03-31")

            today = getdate()
            existing_demand = frappe.db.exists('D2D Demand Master', {
                'd2did': d2d_id,
                'zmonth': connection['month'],
                'ass_year': fiscal_year,
                'delete_demand':False
            })
            if existing_demand:
                logger.info("Demand for connection %s for month %d already exists. Skipping.", d2d_id, connection['month'])
                continue
            demand_month=connection.month
            if billing_period == "Y":
                generate_yearly_demand(d2d_connection, ulb, fiscal_start, fiscal_end, fiscal_year, today)
                new_demand_created = True
                delete_demand_demand(connection)

            elif billing_period == "M":
                current_date = d2d_connection.start_date
                rate_data = (
                    fetch_quantity_rate_data(d2d_connection, current_date, fiscal_end)
                    if d2d_connection.calculation_based_on == "Quantity"
                    else fetch_rate_data(d2d_connection, current_date, fiscal_end)
                )

                if not rate_data:
                    continue

                monthly_rate = int(rate_data)
                if not existing_demand:
                    create_demand=create_demand_entry(
                        d2d_connection,
                        ulb,
                        fiscal_year,
                        monthly_rate,
                        month=demand_month,
                        year=current_date.year
                    )
                    if create_demand:
                        new_demand_created = True
                        delete_demand_demand(connection)
                else:
                     logger.error("Demand already exists")

        frappe.db.commit()
        
        if new_demand_created:
            return {"status": "success", "message": "Demands created successfully"}
        else:
            return {"status": "exists", "message": "All demands already exist for the selected D2D ID and fiscal year."}

    except Exception as e:
        frappe.log_error(message=str(e), title="Error in reschedule_demand_generation")
        # logger.error("Error creating D2D Demand Master entry: %s", str(e))
        return {"status": "error", "message": str(e)}

@frappe.whitelist()
def delete_demand_demand(connection):
	try:
		frappe.delete_doc('Demand Error', connection['name'], force=True)
		# logger.info("Deleted Demand Error entry for connection: %s", connection['d2d_id'])
	except Exception as delete_error:
		logger.error("Failed to delete Demand Error entry: %s", str(delete_error))


@frappe.whitelist()
def update_arrear_fees(filters):
	"""Scheduled job to update arrear fees in D2D Demand Master."""
	if isinstance(filters, str):
		filters = json.loads(filters)
	
	current_date = frappe.utils.getdate()
	current_year = current_date.year
	cutoff_date = frappe.utils.getdate(f"{current_year}-04-01")
	
	# Fetch all demands that are not cleared
	demands = frappe.get_all(
		'D2D Demand Master',
		filters={'cleared': '0', 'ulb': filters.get('ulb'), 'd2did': filters.get('d2d_id')},
		fields=["name", "balance_fees", "bill_year", "arrear_fees"]
	)
	
	messages = []  

	if not demands:
		messages.append("No demands found for the given filters.")
	
	for demand in demands:
		bill_year = int(demand['bill_year'])
		messages.append(f"Processing demand: {demand['name']} with bill year: {bill_year}")
		
		if bill_year < current_year:
			# Get the current balance fees
			balance_fee = float(demand['balance_fees'] or 0.0)
			messages.append(f"Current balance fee for demand {demand['name']}: {balance_fee}")
			
			# Only update arrear fees if they are currently 0
			if float(demand['arrear_fees'] or 0.0) == 0.0:
				# Update arrear fees in the demand record
				frappe.db.set_value('D2D Demand Master', demand['name'], {
					'arrear_fees': balance_fee,
					'arrear_balance': balance_fee
				})
				messages.append(f"Updated arrear fees for demand {demand['name']} to {balance_fee}.")
			else:
				messages.append(f"Arrear fees for demand {demand['name']} are already set to {demand['arrear_fees']}. No update performed.")
			
			# Set balance fees to 0
			frappe.db.set_value('D2D Demand Master', demand['name'], 'balance_fees', 0.0)
			# messages.append(f"Set balance fees for demand {demand['name']} to 0.")
		else:
			messages.append(f"Demand {demand['name']} is not eligible for arrear fee update (bill year is current or future).")
	
	# Commit changes
	frappe.db.commit()
	messages.append("Arrear fees updated and balance fees set to 0 successfully.")
	
	return {"status": "success", "messages": messages}  
  

@frappe.whitelist()
def generate_d2d_demand_entries(filters):
    logger.info("Inside the generate_d2d_demand_entries function ..")
    try:
        filters = json.loads(filters)
        ulb = filters.get('ulb')
        d2d_id = filters.get('d2d_id')
        fiscal_year = filters.get('fiscal_year')

        if not fiscal_year:
            frappe.throw("Fiscal year is required.")

        fiscal_start_year, fiscal_end_year = map(int, fiscal_year.split('-'))
        fiscal_end_year += 2000

        # Fetch billing period (monthly or yearly)
        billing_period_data = frappe.get_all(
            'D2D Billing Period Mapping', 
            fields=['billing_period'], 
            filters={'ulb': ulb}
        )
        if not billing_period_data:
            frappe.throw(f"No billing period mapping found for ULB: {ulb}")
        
        billing_period = billing_period_data[0].get('billing_period')

        # Fetch D2D Connection details
        d2d_connection = frappe.get_doc('D2D Connection', d2d_id)
        if not d2d_connection.start_date:
            frappe.throw("Start Date is not defined for the connection.")

        today = getdate()

        fiscal_start = getdate(f"{fiscal_start_year}-04-01")
        fiscal_end = getdate(f"{fiscal_end_year}-03-31")
        logger.info("billing_period :  %s", billing_period)
        if billing_period == "Y":
            return generate_yearly_demand(d2d_connection, ulb, fiscal_start, fiscal_end, fiscal_year, today)
            # return generate_yearly_demand(d2d_connection, ulb, fiscal_start, fiscal_end)
        elif billing_period == "M":	
            calculation_based_on = filters.get('calculation_based_on')
            return generate_monthly_demand(d2d_connection, ulb, fiscal_start, fiscal_end, fiscal_year, today, calculation_based_on)
        else:
            frappe.throw(f"Unsupported billing period: {billing_period}")

    except Exception as ex:
        frappe.log_error(message=str(ex), title="Error in generate_d2d_demand_entries")
        return {"status": "error", "message": str(ex)}

def generate_yearly_demand(d2d_connection, ulb, fiscal_start, fiscal_end, fiscal_year,today):

    logger.info("Inside the generate_yearly_demand function...")
    logger.info("Selected ULB is :  %s", d2d_connection.select_cityulb_name)
    logger.info("fiscal_end :  %s", fiscal_end)
    """
    Generate yearly demand entries based on D2D connection details.
    """
    demands_created = 0
    current_date = d2d_connection.start_date
    if d2d_connection.select_cityulb_name == "0223":
        rate_data=fetch_rate_data_based_on_usage_factor(d2d_connection, current_date, fiscal_end)
    else:
        rate_data = fetch_rate_data(d2d_connection, current_date, fiscal_end)
    rate_data = int(str(rate_data).replace(",", ""))

    logger.info("rate_data :  %s", rate_data)
    yearly_rate = int(rate_data)*12
    logger.info("yearly_rate : %s", yearly_rate)
    if not yearly_rate:
       pass
    if not frappe.db.exists('D2D Demand Master', {'d2did': d2d_connection.name, 'ass_year': fiscal_year, 'delete_demand':False}):
        create_demand_entry(d2d_connection, ulb, fiscal_year, yearly_rate)
        demands_created += 1
    return generate_demand_response(demands_created)

def generate_monthly_demand(d2d_connection, ulb, fiscal_start_year, fiscal_end_year, fiscal_year, today, calculation_based_on):
    """
    Generate monthly demand entries based on D2D connection details.
    """
    demands_created = 0
    current_date = d2d_connection.start_date
    while current_date <= fiscal_end_year:
        if d2d_connection.calculation_based_on == "Quantity":
           rate_data=fetch_quantity_rate_data(d2d_connection, current_date, fiscal_end_year)
        else:
           rate_data = fetch_rate_data(d2d_connection, current_date, fiscal_end_year)
        if not rate_data:
            break
        monthly_rate = int(rate_data)
        if not frappe.db.exists('D2D Demand Master', {'d2did': d2d_connection.name, 'zmonth': current_date.month, 'bill_year': current_date.year, 'delete_demand':False}):
            create_demand_entry(
                d2d_connection,
				ulb,
                fiscal_year,
                monthly_rate,
                month=current_date.month,
                year=current_date.year
            )
            demands_created += 1

        current_date = add_months(current_date, 1)
    return generate_demand_response(demands_created)

def fetch_rate_data(d2d_connection, start_date, end_date):
    """
    Fetch rate configuration data for a D2D connection within a specified date range.
    """
    parent_records = frappe.db.get_all(
    'D2D Rate Configuration Master',
    filters={'ulb': d2d_connection.select_cityulb_name},
    fields=['name']
    )

    parent_names = [record['name'] for record in parent_records]
    child_records = frappe.db.get_all(
        'Rate Config Child',
        filters={
            'parent': ['in', parent_names],
            'connection_type': d2d_connection.property_type,
            'rate_zone': d2d_connection.rate_zone,
            'start_date': ['<=', start_date],
            'end_date': ['>=', end_date]
        },
        fields=['rate', 'start_date', 'end_date'],
        order_by='start_date'
    )
    rates = [record['rate'] for record in child_records if 'rate' in record]
    return rates[-1]

def fetch_rate_data_based_on_usage_factor(d2d_connection, start_date, end_date):
    """
    Fetch rate configuration data for a D2D connection within a specified date range.
    """
    logger.info("start_date : %s", start_date)
    logger.info("end_date : %s", end_date)
    parent_records = frappe.db.get_all(
    'D2D Rate Configuration Master',
    filters={'ulb': d2d_connection.select_cityulb_name},
    fields=['name']
    )
    parent_names = [record['name'] for record in parent_records]
    child_records = frappe.db.get_all(
        'Rate Config Child',
        filters={
            'parent': ['in', parent_names],
            'connection_type': d2d_connection.property_type,
            'usage_factor_code': d2d_connection.usage_factor,
            'start_date': ['<=', start_date],
            'end_date': ['>=', end_date]
        },
        fields=['rate', 'start_date', 'end_date'],
        order_by='start_date'
    )
    logger.info("child_records : %s", child_records)
    rates = [record['rate'] for record in child_records if 'rate' in record]
    logger.info("rates : %s", rates)
    return rates[-1]

def fetch_quantity_rate_data(d2d_connection, start_date, end_date):

    start_date= f"'{start_date}'"
    return frappe.db.sql(f"""
        SELECT child.rate, child.start_date, child.end_date
        FROM `tabD2D Quantity Rate Master` AS parent
        JOIN `tabQuantity Rate Child` AS child ON parent.name = child.parent
        WHERE parent.ulb = '{d2d_connection.select_cityulb_name}'
        AND child.rate_type = '{d2d_connection.rate_type}'
        AND child.start_date <= {start_date}
        AND child.end_date >= {end_date}
        ORDER BY child.start_date
    """,as_dict=True)

# def calculate_total_amount(rate, start_date, end_date):
#     start_date = datetime.strptime(start_date, "%Y-%m-%d")
#     end_date = datetime.strptime(end_date, "%Y-%m-%d")
    
#     total_months = (end_date.year - start_date.year) * 12 + (end_date.month - start_date.month) + 1
#     total_amount = total_months * rate    
#     return total_amount

def create_demand_entry(d2d_connection, ulb, fiscal_year_label, amount, month=None, year=None):
    demand_entry = {
        'doctype': 'D2D Demand Master',
        'd2did': d2d_connection.name,
        'ulb': ulb,
        'ass_year': fiscal_year_label,
        'fees_amount': amount,
        'penalty_amount': 0,
        'balance_fees': amount,
        'balance_penalty': 0,
        'system_generated': 1,
        'zzone': d2d_connection.zone,
        'ward': d2d_connection.ward,
        'remark': 'Demand Created',
        'create_date':now(),
        'creation': now()
    }
    if month:
        demand_entry['zmonth'] = month
        demand_entry['bill_year'] = year
    try:
        new_demand = frappe.get_doc(demand_entry)
        new_demand.insert()
        frappe.db.commit()
        logger.info("Demand generate successfully..")
        # create_jv_entry_for_demand(new_demand.name)
    except Exception as e:
        frappe.log_error(message=str(e), title="Error Creating Demand Entry")

def generate_demand_response(demands_created):
    """
    Generate a response based on the number of demands created.
    """
    if demands_created:
        return {"status": "success", "message": f"{demands_created} demands created successfully."}
    else:
        return {"status": "no_action", "message": "No new demands created."}



@frappe.whitelist()
def create_jv_entry_for_demand(doc):
    """Create a Journal Voucher entry when a demand is created."""
    try:
        demand_doc=frappe.get_all('D2D Demand Master', fields=['*'], filters={"name": doc})
        demand_doc=demand_doc[0]
        ulb = demand_doc.ulb
        fees_amount = demand_doc.fees_amount
        tax_code = demand_doc.doc_type
        d2did = demand_doc.d2did

        ulb_config = frappe.get_all(
            'D2D Ulb wise charges config',
            filters={'ulb': ulb},
            fields=['name']
        )

        if not ulb_config:
            frappe.throw(f"No ULB configuration found for ULB: {ulb}")

        ulb_entry = ulb_config[0]

        ulb_charges = frappe.get_all(
            'D2D ULB Charges Child',
            filters={'parent': ulb_entry.name},
            fields=['debit_account', 'credit_account']
        )

        if not ulb_charges:
            frappe.throw(f"No charges found for ULB: {ulb}")

        charge_entry = ulb_charges[0]

        jv_entry = frappe.get_doc({
            'doctype': 'Journal Entry',
            'voucher_type': 'Journal Entry',
			'company': ulb,
            'posting_date': now(),
			'cheque_date': now(),
			'cheque_no': d2did,
            'tax_code': tax_code,
        })

        jv_entry.append('accounts', {
			'account': charge_entry['debit_account'],
			'party_type': 'Customer',
			'party': d2did,
			'debit_in_account_currency': fees_amount,
			'debit': fees_amount,
			'user_remark': 'Test Debit JV entry'
		})

        jv_entry.append('accounts', {
			'account': charge_entry['credit_account'],
			'debit_in_account_currency': 0,
			'credit_in_account_currency': fees_amount,
			'credit_amount': fees_amount,
			'user_remark': 'Test Debit JV entry'
		})

        jv_entry.flags.ignore_permissions = True
        jv_entry.insert()
        jv_entry.submit()

        return {"status": "success", "message": "Journal Voucher created successfully."}

    except Exception as e:
        frappe.log_error(message=str(e), title="Error creating Journal Voucher")
        return {"status": "error", "message": str(e)}
	


@frappe.whitelist()
def create_jv_entry_for_credit(doc):
    """Create a Journal Voucher entry when a Credit is created."""
    try:
        credit_doc=frappe.get_all('D2D Credit Master', fields=['*'], filters={"name": doc})
        credit_doc=credit_doc[0]
        ulb = credit_doc.ulb
        fees_amount = credit_doc.amount
        tax_code = credit_doc.doc_type
        d2did = credit_doc.d2did

        ulb_config = frappe.get_all(
            'D2D Ulb wise charges config',
            filters={'ulb': ulb},
            fields=['name']
        )

        if not ulb_config:
            frappe.throw(f"No ULB configuration found for ULB: {ulb}")

        ulb_entry = ulb_config[0]

        ulb_charges = frappe.get_all(
            'D2D ULB Charges Child',
            filters={'parent': ulb_entry.name},
            fields=['debit_account', 'credit_account']
        )

        if not ulb_charges:
            frappe.throw(f"No charges found for ULB: {ulb}")

        charge_entry = ulb_charges[0]

        jv_entry = frappe.get_doc({
            'doctype': 'Journal Entry',
            'voucher_type': 'Journal Entry',
			'company': ulb,
            'posting_date': now(),
			'cheque_date': now(),
			'cheque_no': d2did,
            'tax_code': tax_code,
        })
        jv_entry.append('accounts', {
			'account': charge_entry['debit_account'],
			'party_type': 'Customer',
			'party': d2did,
			'credit_in_account_currency': fees_amount,
			'credit': fees_amount,
			'user_remark': 'Test Credit JV entry'
		})

        jv_entry.append('accounts', {
			'account': charge_entry['credit_account'],
			'debit_in_account_currency': fees_amount,
			'debit': fees_amount,
			'user_remark': 'Test Credit JV entry'
		})


        jv_entry.flags.ignore_permissions = True
        jv_entry.insert()
        jv_entry.submit()

        return {"status": "success", "message": "Journal Voucher created successfully."}

    except Exception as e:
        frappe.log_error(message=str(e), title="Error creating Journal Voucher")
        return {"status": "error", "message": str(e)}