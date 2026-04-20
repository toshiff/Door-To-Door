# Copyright (c) 2024, SRIT India Pvt Ltd and contributors
# For license information, please see license.txt
import json
import frappe
import re
from frappe.model.document import Document
from frappe.model.mapper import get_mapped_doc
from frappe.utils import nowdate
from door_to_door.controllers.queries import create_customer_from_d2d

class D2DCreateMissingConnection(Document):

	def validate(self):
		self.validate_mobile_number()
		self.validate_aadhar_number()
		self.validate_samagra_id()
		self.validate_property_id()
		# self.validate_water_id()
		self.validate_old_property_id()
		self.validate_email()
   
	def validate_mobile_number(self):
		if self.mobile_number:
			# Check if mobile_number is a 10-digit number
			if not re.fullmatch(r"\d{10}", self.mobile_number):
				frappe.throw("Mobile number must be exactly 10 digits and contain only numbers.")
	def validate_aadhar_number(self):
		if self.aadhaar_number:
		# Check if aadhaar_number is a 12-digit number
			if not re.fullmatch(r"\d{12}", self.aadhaar_number):
					frappe.throw("Aadhaar number must be exactly 12 digits and contain only numbers.")
	def validate_property_id(self):
		if self.property_id:
			# Check if property_id is between 1 and 15 characters long, and can contain alphanumeric and special characters including spaces
			if not re.fullmatch(r"[A-Za-z0-9 !@#$%^&*()_+={}\[\]:;,.<>?/-]{1,11}", self.property_id):
				frappe.throw("Property ID must be between 1 and 15 characters.")

	def validate_samagra_id(self):
		if self.samagra_id:
			# Check if samagra_id is between 1 and 8 digits, and contains only numbers
			if not re.fullmatch(r"\d{1,8}", self.samagra_id):
				frappe.throw("Samagra ID must be between 1 and 8 digits and contain only numbers.")
	# def validate_water_id(self):
	# 	if self.water_id:
	# 		# Check if property_id is between 1 and 15 characters long, and can contain alphanumeric and special characters including spaces
	# 		if not re.fullmatch(r"[A-Za-z0-9 !@#$%^&*()_+={}\[\]:;,.<>?/-]{1,15}", self.water_id):
	# 			frappe.throw("Water ID must be between 1 and 15 characters.")
	def validate_old_property_id(self):
		if self.old_property_id:
			# Check if property_id is between 1 and 15 characters long, and can contain alphanumeric and special characters including spaces
			if not re.fullmatch(r"[A-Za-z0-9 !@#$%^&*()_+={}\[\]:;,.<>?/-]{1,11}", self.old_property_id):
				frappe.throw("Old Property Id must be between 1 and 15 characters.")
	def validate_old_door_to_door_id(self):
		if self.old_door_to_door_id:
			# Check if property_id is between 1 and 15 characters long, and can contain alphanumeric and special characters including spaces
			if not re.fullmatch(r"[A-Za-z0-9 !@#$%^&*()_+={}\[\]:;,.<>?/-]{1,11}", self.old_door_to_door_id):
				frappe.throw("Old Door to Door ID must be between 1 and 15 characters.")
	
	def validate_email(self):
		if self.email_id:
			email_regex = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
			if not re.match(email_regex, self.email_id):
				frappe.throw("Please enter a valid email address.")
	@frappe.whitelist()
	def submit_form(self):
		if self.property_id:
			# property_is=check_property_id(self.property_id,self.select_cityulb_name,self.ward, self.zone)
			property_is=check_property_id(self.property_id)
			if property_is is False:
				frappe.throw("Please enter correct Property ID.")
				return
		self.save()
		self.submit()
		frappe.db.commit()
		d2d_id=self.create_d2d()
		create_customer_from_d2d(d2d_id)
		return d2d_id

	# def on_submit(self):

	def create_d2d(self):
		if not self.get("__islocal"):
			doc_before_save = self.get_doc_before_save()
			d2d_doc = get_mapped_doc(
				"D2D Create Missing Connection",
				self.name,
				{
					"D2D Create Missing Connection": {
						"doctype": "D2D Connection",
						"field_map": {
							"other_attachment": "other_document"
						}
					},
					
				},
				None,
			)
			d2d_doc.insert(ignore_permissions=True)
			return d2d_doc.name

@frappe.whitelist()
def set_rate(doc):
	doc = json.loads(doc)
	ulb = doc.get('select_cityulb_name') 
	rate_zone = doc.get('rate_zone')
	property_type = doc.get('property_type')
	usage_factor = doc.get('usage_factor')

	ulb_data = frappe.get_all('D2D Rate Configuration Master', filters={'ulb': ulb})
	if not ulb_data:
		return []

	if ulb != "0152":
		connections = frappe.get_all(
			'Rate Config Child',
			filters={
				'parent': ulb_data[0]['name'],
				'rate_zone': rate_zone,
				'connection_type': property_type,
				'usage_factor': usage_factor
			},
			fields=['rate'],
			distinct=True
		)
		return connections
	else:
		return []
	
@frappe.whitelist()
def get_start_dates(doc):
    import json
    from datetime import datetime

    # Parse the input JSON document
    doc = json.loads(doc)  

    ulb = doc.get("select_cityulb_name")
    rate_zone = doc.get("rate_zone")
    property_type = doc.get("property_type")

    if ulb == "0152":
        if not ulb or not rate_zone or not property_type:
            frappe.throw("Please provide valid select_cityulb_name, rate_zone, and property_type.")

        # Fetch the D2D Rate Configuration Master record for the given ULB
        master_record = frappe.get_all(
            "D2D Rate Configuration Master",
            filters={"ulb": ulb},
            fields=["name"]
        )

        if not master_record:
            frappe.throw(f"No D2D Rate Configuration Master found for ULB: {ulb}")

        master_name = master_record[0]["name"]

        # Fetch child data associated with the master record
        child_data = frappe.get_all(
            "Rate Config Child",
            filters={
                "parent": master_name,
                "rate_zone": rate_zone,
                "connection_type": property_type
            },
            fields=["start_date"]
        )

        start_dates = []
        for row in child_data:
            start_date = row.get("start_date")
            if start_date:
                # Handle datetime.date objects
                if isinstance(start_date, datetime):
                    formatted_date = start_date.strftime("%d/%m/%Y")
                else:
                    formatted_date = datetime.strptime(str(start_date), "%Y-%m-%d").strftime("%d/%m/%Y")

                start_dates.append(formatted_date)

        return start_dates

@frappe.whitelist()
def indore_fixed_rate(doc):
    import json
    from datetime import datetime

    # Parse the input JSON
    doc = json.loads(doc)
    start_date = doc.get("mapping_date")
    ulb = doc.get("select_cityulb_name")
    rate_zone = doc.get("rate_zone")
    property_type = doc.get("property_type")

    if ulb == "0152":
        # Validate mandatory fields
        if not ulb or not rate_zone or not property_type:
            frappe.throw("Please provide valid select_cityulb_name, rate_zone, and property_type.")

        # Validate and format start_date
        if not start_date or start_date.lower() == "undefined":
            frappe.throw("Please provide a valid mapping date.")

        try:
            # Convert to the correct format
            start_date = datetime.strptime(start_date, "%d/%m/%Y").strftime("%Y-%m-%d")
        except ValueError:
            frappe.throw(f"Mapping date '{start_date}' does not match the required format 'DD/MM/YYYY'.")

        # Fetch the D2D Rate Configuration Master record for the given ULB
        master_record = frappe.get_all(
            "D2D Rate Configuration Master",
            filters={"ulb": ulb},
            fields=["name"]
        )

        if not master_record:
            frappe.throw(f"No D2D Rate Configuration Master found for ULB: {ulb}")

        master_name = master_record[0]["name"]

        # Fetch child data associated with the master record
        child_data = frappe.get_all(
            "Rate Config Child",
            filters={
                "parent": master_name,
                "rate_zone": rate_zone,
                "connection_type": property_type,
                "start_date": start_date
            },
            fields=["rate"]
        )

        if not child_data:
            frappe.throw("No matching records found in Rate Config Child.")

        # Extract and return rates
        rates = [row["rate"] for row in child_data]
        return rates



@frappe.whitelist()
def set_indore_rate(doc):
	doc = json.loads(doc)
	ulb = doc.get('select_cityulb_name')
	rate_type = doc.get('rate_type')

	ulb_date = frappe.get_all('D2D Quantity Rate Master', filters={'ulb': ulb})
	if not ulb_date:
		return []

	if ulb == "0152":
		indore_qty_connections = frappe.get_all(
			'Quantity Rate Child',
			filters={'rate_type': rate_type, 'parent': ulb_date[0]['name']},
			fields=['rate','to_quantity','from_quantity','uom','indore_rate_type'],
			distinct=True
		)
		return indore_qty_connections
	else:
		return []
@frappe.whitelist()
def get_indor_rate_type(doc):
	doc = json.loads(doc)
	ulb = doc.get('select_cityulb_name')


	ulb_data = frappe.get_all('D2D Quantity Rate Master', filters={'ulb': ulb})
	if not ulb_data:
		return []


	if ulb == "0152":
		rate_type = frappe.get_all(
			'Quantity Rate Child',
			filters={'parent': ulb_data[0]['name']},
			fields=['rate_type'],
			distinct=True
		)
		return rate_type
	else:
		return []
	
	

@frappe.whitelist()
def get_address(doc):
	doc = json.loads(doc)
	ward = doc.get('ward') 
	zone = doc.get('zone')
	colony = doc.get('colony')

	ward_data = frappe.get_all('Ward', filters={'ward': ward}, fields=['ward_name'])
	ward_name = ward_data[0]['ward_name'] if ward_data else None
	
	zone_data = frappe.get_all('Zone', filters={'zone': zone}, fields=['zone_name'])
	zone_name = zone_data[0]['zone_name'] if zone_data else None

	colony_data = frappe.get_all('Colony', filters={'colony_code': colony}, fields=['colony'])
	colony_name = colony_data[0]['colony'] if colony_data else None
	return {
		"ward": ward_name,
		"zone": zone_name,
		"colony": colony_name
	}


@frappe.whitelist()
def check_property_id(property_id):
	# property_id_data = frappe.get_all('Property', filters={'name': property_id, 'ulb_city_code': ulb, 'ward_no': ward, 'zone': zone}, fields=['name'])
	property_id_data = frappe.get_all('Property', filters={'name': property_id}, fields=['name'])
	if property_id_data:
		return True
	else:
		return False
