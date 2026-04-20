import frappe
from frappe.core.doctype.user_permission.user_permission import get_user_permissions
import math
from datetime import datetime, timedelta

def default_logged_in_user_permissions(user=frappe.session.user):
	user_permissions = get_user_permissions(user)

	# Extract ULB, Ward, and Zone from the user permissions
	permissions = {
		'ulb_list': [ulb_city_code.get('doc') for ulb_city_code in user_permissions.get('ULB', [])],
		'ward_list': [ward.get('doc') for ward in user_permissions.get('Ward', [])],
		'zone_list': [zone.get('doc') for zone in user_permissions.get('Zone', [])],
	}

	return permissions

@frappe.whitelist()
def d2d_log_error(method=None, error=None, d2d_id=None, error_type= "Method"):
	"""Log error to Property Error Log"""

	d2d_log_error = frappe.get_doc(
		doctype="Door To Door Error Log",
		error=error,
		method=method,
		d2d_id=d2d_id,
		error_type=error_type
	)

	d2d_log_error.flags.ignore_permissions = True
	d2d_log_error.insert()

@frappe.whitelist()
def get_billing_period(ulb):
    """
    Fetch billing period based on ULB from D2D Billing Period Mapping.
    """
    billing_period_data = frappe.get_all(
        'D2D Billing Period Mapping',
        fields=['billing_period'],
        filters={'ulb': ulb}
    )
    if not billing_period_data:
        frappe.throw(f"No billing period mapping found for ULB: {ulb}")

    return billing_period_data[0].get('billing_period')


@frappe.whitelist()
def is_day_closing(ulb, current_datetime=None):

    if not current_datetime:
        current_datetime = datetime.now()
    elif isinstance(current_datetime, str):
        current_datetime = datetime.strptime(current_datetime, "%Y-%m-%d %H:%M:%S")

    current_date = current_datetime.date()
    current_time = current_datetime.time()
    current_day = current_datetime.strftime('%A')

    day_settings = frappe.get_all(
        "Day settings",
        filters={"ulb": ulb},
        fields=["name"]
    )

    if not day_settings:
        print("false ULB not found")
        frappe.msgprint(f"Not ULB found for the The ULB {ulb}")
        return False

    day_settings_name = day_settings[0]["name"]

    # Check Special Days table first
    special_days = frappe.get_all(
        "Special Day Close",
        filters={"parent": day_settings_name, "date": current_date},
        fields=["from", "to"]
    )

    for special_day in special_days:
        from_time = convert_to_time(special_day["from"])
        to_time = convert_to_time(special_day["to"])
        # print("from_time :", from_time)
        # print("to_time :", to_time)
        # print("current_time :", current_time)
        if from_time <= current_time <= to_time:
            # print("True 1...")
            return False
        else:
            # print("False 1...") 
            return True

    weekly_days = frappe.get_all(
        "Weekly Day Close",
        filters={"parent": day_settings_name, "day": current_day},
        fields=["from", "to"]
    )
    for weekly_day in weekly_days:
        from_time = convert_to_time(weekly_day["from"])
        to_time = convert_to_time(weekly_day["to"])

        if from_time <= current_time <= to_time:
            # print("true end...")
            return False
    # print("...flase end...")
    return True

def convert_to_time(value):
	# Convert timedelta to time
    if isinstance(value, timedelta):
        return (datetime.min + value).time()
    elif isinstance(value, str):
        return datetime.strptime(value, "%H:%M:%S").time()
    return value


# def update_day_closed_status(ulb,current_datetime=None):
def update_day_closed_status(ulb=None,current_datetime=None):
    # ulb="0223"
    if not current_datetime:
        current_datetime = datetime.now()
    elif isinstance(current_datetime, str):
        current_datetime = datetime.strptime(current_datetime, "%Y-%m-%d %H:%M:%S")
    
    # Check if it's a day closing
    is_closed = is_day_closing(ulb, current_datetime)
    # print("is_closed :", is_closed)
    # Fetch the Day Settings document for the given ULB
    day_settings = frappe.get_all(
        "Day settings",
        filters={"ulb": ulb},
        fields=["name"]
    )

    if day_settings:
        day_settings_name = day_settings[0]["name"]
        doc = frappe.get_doc("Day settings", day_settings_name)
        doc.day_closed = 1 if is_closed else 0
        doc.save(ignore_permissions=True)
        frappe.db.commit()

@frappe.whitelist()
def day_closed_by_user(ulb=None, name=None):

    day_settings = frappe.get_all(
    "Day settings",
    filters={"ulb": ulb},
    fields=["name"]
)
    if day_settings:
        day_settings_name = day_settings[0]["name"]
        doc = frappe.get_doc("Day settings", day_settings_name)
        doc.day_closed = 1
        doc.save(ignore_permissions=True)
        frappe.db.commit()
        return True
@frappe.whitelist()
def is_day_closed(ulb):
    # print("ulb :", ulb)
    is_day_closed = frappe.get_all(
        "Day settings",
        filters={"ulb": ulb},
        fields=["day_closed"]
    )
    # print("is_day_closed :", is_day_closed[0]['day_closed'])
    return is_day_closed[0]['day_closed']

@frappe.whitelist()
def fetch_connection_details(d2d_connection_id):
    d2d_connection_doc = frappe.get_doc('D2D Connection', d2d_connection_id)
    colony_name = frappe.db.get_value("Colony", d2d_connection_doc.get('colony'), "colony") or ""
    ward_name = frappe.db.get_value("Ward", d2d_connection_doc.get('ward'), "ward_name") or ""
    zone_name = frappe.db.get_value("Zone", d2d_connection_doc.get('zone'), "zone_name") or ""
    ulb_name = frappe.db.get_value("ULB", d2d_connection_doc.get('select_cityulb_name'), "concatenation_name") or ""
    rate_zone_name = frappe.db.get_value("Rate Zone", d2d_connection_doc.get('rate_zone'), "rate_zone_name") or ""

    connection_details = {
        "d2d_id": d2d_connection_doc.name,
        "old_door_to_door_id": d2d_connection_doc.old_door_to_door_id,
        "property_id":d2d_connection_doc.property_id,
        "old_property_id": d2d_connection_doc.old_property_id,
        "property_type": d2d_connection_doc.property_type,
        "rate_zone_name": rate_zone_name,
        "connection_type": d2d_connection_doc.connection_type,
        "usage_factor_qualityin_tonkg": d2d_connection_doc.usage_factor_quantity,
        "usage_factor": d2d_connection_doc.usage_factor,
        "rate": d2d_connection_doc.rate,
        "water_id": d2d_connection_doc.water_id,
        "address_details": {
            "ulb": ulb_name,
            "ulb_code":d2d_connection_doc.select_cityulb_name,
            "connection_address": {
                "ward": ward_name,
                "zone": zone_name,
                "house_number": d2d_connection_doc.house_number_in_english,
                "locality": d2d_connection_doc.localityin_english,
                "colony": colony_name,
                "city": d2d_connection_doc.city,
                "postal_code": d2d_connection_doc.postal_code,
            },
            "correspondence_address": {
                "c_ward": ward_name,
                "c_zone": zone_name,
                "c_house_number": d2d_connection_doc.corresondence_house_no,
                "c_locality": d2d_connection_doc.corresondence_locality,
                "c_colony": colony_name,
                "c_city": d2d_connection_doc.corresondence_city,
                "c_postal_code": d2d_connection_doc.corresondence_postal_code,
            }
        },
        "details_of_applicant": {
            "owner_name": d2d_connection_doc.applicant_name_in_english,
            "email": d2d_connection_doc.email_id,
            "mobile": d2d_connection_doc.mobile_number,
            "samagra_id": d2d_connection_doc.samagra_id,
            "aadhar_no": d2d_connection_doc.aadhaar_number,
            "father_name": d2d_connection_doc.fathershusband_name_in_english,
        }
    }
    return connection_details