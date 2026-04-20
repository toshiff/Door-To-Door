
// Copyright (c) 2024, SRIT India Pvt Ltd and contributors
// For license information, please see license.txt

frappe.ui.form.on("D2D Create Missing Connection", {
    // refresh(frm) {
	// },
	// onload(frm) {
    // },

    on_submit: function(frm,d2d_id) {
        // This code will run after the form is submitted
        let start_date = frm.doc.start_date;
        
        // Parse the date to extract the month
        let date_obj = new Date(start_date);
        let month = date_obj.getMonth() + 1;  // JavaScript months are zero-indexed (0 = Jan, 11 = Dec)
        if (month == 1) {
            month = 13;
        } else if (month == 2) {
            month = 14;
        } else if (month == 3) {
            month = 15;
        }
        // Initialize fiscal year variable
        let fiscal_year;
        if (month <= 12) {
            // If month is greater than or equal to April (4), fiscal year is current year and next year
            let current_year = date_obj.getFullYear();
            let next_year = current_year + 1;
            fiscal_year = `${current_year}-${next_year.toString().slice(-2)}`;
        } else {
            // If month is less than April, fiscal year is previous year and current year
            let current_year = date_obj.getFullYear();
            let previous_year = current_year - 1;
            fiscal_year = `${previous_year}-${current_year.toString().slice(-2)}`;
        }
        const filters = {};

        filters.ulb = frm.doc.select_cityulb_name;
        filters.d2d_id = d2d_id;
        filters.fiscal_year = fiscal_year;
        filters.starting_month= month;
        filters.start_date=frm.doc.start_date;
        filters.property_type=frm.doc.property_type;
        filters.rate_type=frm.doc.rate_type;
        filters.rate=frm.doc.rate
        if (frm.doc.select_cityulb_name === '0152'){
            filters.calculation_based_on=frm.doc.calculation_based_on
        }
        if (d2d_id){
            frappe.call({
                method: "door_to_door.door_to_door.doctype.d2d_demand_master.d2d_demand_master.generate_d2d_demand_entries",
                args: { filters: JSON.stringify(filters) },
                callback: function(r) {
                    console.log("Create Demand by D2D Missing Connection:");
                }
            })
        }  
    },


    setup: function (frm) {
		set_ward_filter(frm);
		set_zone_filter(frm);
		set_colony_filter(frm);
		// set_city_filter(frm);

        if (frm.doc.select_cityulb_name != '0152')
            filter_property_type(frm);
        filter_usage_factor(frm);
	},

 
	refresh: function (frm) {
        
        frm.fields_dict.mobile_number.$wrapper.find('input').on('keypress', function (e) {
            if (this.value.length >= 10) {
                e.preventDefault();
            }
        });
        frm.fields_dict.aadhaar_number.$wrapper.find('input').on('keypress', function (e) {
            if (this.value.length >= 12) {
                e.preventDefault();
            }
        });
        frm.fields_dict.samagra_id.$wrapper.find('input').on('keypress', function (e) {
            if (this.value.length >= 8) {
                e.preventDefault();
            }
        });
        frm.fields_dict.property_id.$wrapper.find('input').on('keypress', function (e) {
            if (this.value.length >= 10) {
                e.preventDefault();
            }
        });
        // frm.fields_dict.water_id.$wrapper.find('input').on('keypress', function (e) {
        //     if (this.value.length >= 15) {
        //         e.preventDefault();
        //     }
        // });
        frm.fields_dict.old_property_id.$wrapper.find('input').on('keypress', function (e) {
            if (this.value.length >= 10) {
                e.preventDefault();
            }
        });
        frm.fields_dict.old_door_to_door_id.$wrapper.find('input').on('keypress', function (e) {
            if (this.value.length >= 15) {
                e.preventDefault();
            }
        });
        frm.disable_save();
		set_ward_filter(frm);
		set_zone_filter(frm);
		set_colony_filter(frm);
        // set_postal_filter(frm);
        // set_city_filter(frm);
        // restrict_mobile_number();
        // restrict_aadhaar_number();
        if (frm.doc.select_cityulb_name != '0152')
            filter_property_type(frm);
        filter_usage_factor(frm);
        if (!frm.doc.property_type ) {
            frm.set_df_property('usage_factor', 'read_only', 1);
            frm.set_df_property('rate_zone', 'read_only', 1);
        }   
        if (frm.doc.select_cityulb_name === '0152') {
            if (frm.doc.calculation_based_on === "Quantity") {
                frm.set_df_property('rate_zone', 'read_only', 1);
                frm.set_df_property('rate_zone', 'reqd',0);
                frm.set_df_property('usage_factor', 'hidden', 0);
                frm.set_df_property('usage_factor', 'read_only',0);
                frm.set_df_property('usage_factor', 'reqd', 1);    
                
            }else if (frm.doc.calculation_based_on === "Fixed Rate") {
                frm.set_df_property('property_type', 'read_only', 0);
                frm.set_df_property('rate_zone', 'hidden', 0);  
                frm.set_df_property('rate_zone', 'reqd',1);
                frm.set_df_property('rate_zone', 'read_only',0);
                frm.set_df_property('usage_factor', 'read_only', 1);
                frm.set_df_property('usage_factor', 'reqd', 0);
    
            }
        }

    },
    calculation_based_on: function(frm) {   

        frm.set_value('rate', '');
        frm.set_value('rate_type', '');
        frm.set_value('property_type', '');
        frm.set_value('rate_zone', '');
        frm.set_value('connection_type', '');
        frm.set_value('usage_factor', '');
        frm.set_value('property_type_name', '');
        frm.set_value('indore_rate_type', '');
        frm.set_value('from_quantity', '');
        frm.set_value('to_quantity', '');
        frm.set_value('uom', '');

        if (frm.doc.calculation_based_on === "Quantity") {
            frm.set_df_property('rate_zone', 'read_only', 1);
            frm.set_df_property('rate_zone', 'reqd',0);
            frm.set_df_property('usage_factor', 'hidden', 0);
            frm.set_df_property('usage_factor', 'read_only',0);
            frm.set_df_property('usage_factor', 'reqd', 1);
            
        }else if (frm.doc.calculation_based_on === "Fixed Rate") {
            frm.set_df_property('property_type', 'read_only', 0);
            frm.set_df_property('rate_zone', 'hidden', 0);  
            frm.set_df_property('rate_zone', 'reqd',1);
            frm.set_df_property('rate_zone', 'read_only',0);
            frm.set_df_property('usage_factor', 'read_only', 1);
            frm.set_df_property('usage_factor', 'reqd', 0);

        }else{
            frm.set_df_property('usage_factor', 'read_only',1);
            frm.set_df_property('rate_zone', 'read_only',1);
            frm.set_df_property('rate_zone', 'hidden', 0);  
            frm.set_df_property('usage_factor', 'hidden', 0);  
        }
    },
    property_type: function(frm) {
     
        if (frm.doc.select_cityulb_name != '0152' && frm.doc.property_type_name == 'RES') {

            frm.set_query('usage_factor', function(doc) {
                return {
                    filters: {
                        usage_factor_test: "RESIDENTIAL",
                        ulb: frm.doc.select_cityulb_name
                    }
                };
            });
        } else if (frm.doc.select_cityulb_name != '0152' && frm.doc.property_type_name == 'COM') {
            frm.set_query('usage_factor', function(doc) {
                return {
                    filters: {
                        usage_factor_test: ["!=", "RESIDENTIAL"],
                        ulb: frm.doc.select_cityulb_name
                    }
                };
            });
        }
     
        if (frm.doc.calculation_based_on=="Fixed Rate"){
            frm.set_value('rate_zone', '');
        }
        if (frm.doc.select_cityulb_name === '0152') {
            frm.set_query("property_type", function() {
                if (frm.doc.calculation_based_on === "Quantity") {
                    return {
                        filters: { connection_type: "BUL" ,
                            ulb: frm.doc.select_cityulb_name
                        },
                        distinct: true
                    };
                   
                } else if (frm.doc.calculation_based_on === "Fixed Rate") {
                    return {
                        filters: { connection_type: ["in", ["COM", "RES"]] ,
                          ulb: frm.doc.select_cityulb_name
                        },
                        distinct: true
                    };
                }
            });
        }else{
            frm.set_df_property('usage_factor', 'read_only', 0);
            frm.set_df_property('rate_zone', 'read_only', 0);
        }
        if (frm.doc.select_cityulb_name != '0152') {
            if (frm.doc.property_type_name == 'RES') {
                return {
                    filters: { bhavan_type: "RES" ,
                        ulb: frm.doc.select_cityulb_name
                    },
                    distinct: true
                };
            }
        }
  
        frappe.db.get_value('D2D Property Type', frm.doc.property_type, 'connection_type')
        .then(response => {
            const connectionTypeText = response.message?.connection_type;

            if (connectionTypeText) {
                frm.set_value('property_type_name', connectionTypeText);
                frm.refresh_field('property_type_name');
            } 
        })
    },
	async ulb_name(frm) {
		if (frm.doc.ulb_name) {
			frm.set_value("city", frm.doc.ulb_name.split(" ")[0]);
		}
    },
    select_cityulb_name: function(frm) {
        validate_mandatory_fields(frm);
        if (frm.doc.select_cityulb_name === '0152') {
            fetch_indore_rate_type(frm);
        }
    },
    mobile_number: function (frm) {
        let mobile_number = frm.doc.mobile_number || "";
        // Regular expression to match only numeric values
        const aadhaarPattern = /^[0-9]+$/;

        let correctedNumber = mobile_number.replace(/[^0-9]/g, ''); // Remove non-numeric characters

        // Show the message only if corrections are made
        if (mobile_number !== correctedNumber) {
            frappe.model.set_value(frm.doctype, frm.docname, "mobile_number", correctedNumber);
            frappe.msgprint(__('Only numeric values are allowed for mobile number.'));
            return; // Exit to prevent further checks
        }
    },


    aadhaar_number: function (frm) {
        let aadhaar_number = frm.doc.aadhaar_number || "";

        // Regular expression to match only numeric values
        const aadhaarPattern = /^[0-9]+$/;

        let correctedNumber = aadhaar_number.replace(/[^0-9]/g, ''); // Remove non-numeric characters

        // Show the message only if corrections are made
        if (aadhaar_number !== correctedNumber) {
            frappe.model.set_value(frm.doctype, frm.docname, "aadhaar_number", correctedNumber);
            frappe.msgprint(__('Only numeric values are allowed for Aadhaar number.'));
            return; // Exit to prevent further checks
        }
    },
    
    samagra_id: function (frm) {
        let samagra_id = frm.doc.samagra_id || "";

        // Regular expression to match only numeric values
        const samagraPattern = /^[0-9]+$/;

        let correctedNumber = samagra_id.replace(/[^0-9]/g, ''); // Remove non-numeric characters

        // Show the message only if corrections are made
        if (samagra_id !== correctedNumber) {
            frappe.model.set_value(frm.doctype, frm.docname, "samagra_id", correctedNumber);
            frappe.msgprint(__('Only numeric values are allowed for Samagra Id.'));
            return; // Exit to prevent further checks
        }
    },

    
    
    applicant_name_in_english: function (frm) {
        let nameField = frm.doc.applicant_name_in_english;
        const namePattern = /^[a-zA-Z\s]+$/;
        if (nameField && !namePattern.test(nameField)) {
            let correctedName = nameField.replace(/[^a-zA-Z\s]/g, "");
            frappe.model.set_value(frm.doctype, frm.docname, "applicant_name_in_english", correctedName);
            if (!frm._invalid_name_shown) {
                frappe.msgprint(__('Invalid name. Only letters (A-Z, a-z) are allowed.'));
                frm._invalid_name_shown = true;
                setTimeout(() => {
                    frm._invalid_name_shown = false;
                }, 2000);
            }
        }
    },
    
    fathershusband_name_in_english: function (frm) {
        let nameField = frm.doc.fathershusband_name_in_english; 
        const namePattern = /^[a-zA-Z\s]+$/;
        if (nameField && !namePattern.test(nameField[nameField.length - 1])) {
            let correctedName = nameField.slice(0, -1);
            frappe.model.set_value(frm.doctype, frm.docname, "fathershusband_name_in_english", correctedName);
            if (!frm._invalid_father_name_shown) {
                frappe.msgprint(__('Invalid name. Only letters (A-Z, a-z) are allowed.'));
                frm._invalid_father_name_shown = true;
                    setTimeout(() => {
                    frm._invalid_father_name_shown = false;
                }, 2000);
            }
        }
    },
    old_door_to_door_id: function(frm) {
        frappe.db.get_value('D2D Create Missing Connection', { 'old_door_to_door_id': frm.doc.old_door_to_door_id }, 'name', function(r) {
            if (r && r.name) {
                frappe.msgprint(__('This Old Door to Door ID is already mentioned in another record.'));
                frm.set_value('old_door_to_door_id', null);
            }
        });
    },
    
    is_correspondence_address_same_as_connection_address: function(frm) {
        const address_fields = ['corresondence_house_no', 'corresondence_locality', 'corresondence_city', 'corresondence_postal_code'];
        const connection_fields = ['house_number_in_english', 'localityin_english', 'city', 'postal_code'];
    
        address_fields.forEach((field, index) => {
            const value = frm.doc[connection_fields[index]] || "N/A"; // Default to "N/A" if the value is not available
            frm.set_value(field, frm.doc.is_correspondence_address_same_as_connection_address ? value : "");
        });
      
        frappe.call({
            method: "door_to_door.door_to_door.doctype.d2d_create_missing_connection.d2d_create_missing_connection.get_address",
            args: {
                doc: cur_frm.doc
            },
            callback: function(r) {
                if (r.message) {
                    if (r.message.ward) {
                        frm.set_value('corresondence_ward', r.message.ward);
                    }
                    if (r.message.zone) {
                        frm.set_value('corresondence_zone', r.message.zone);
                    }
                    if (r.message.colony) {
                        frm.set_value('corresondence_colony', r.message.colony);
                    }
                }
            }
            
        });
        if (frm.doc.is_correspondence_address_same_as_connection_address==0){
            frm.set_value('corresondence_ward', '');
            frm.set_value('corresondence_zone', '');
            frm.set_value('corresondence_colony', '');
            cur_frm.refresh_field("corresondence_ward");
            cur_frm.refresh_field("corresondence_zone");
            cur_frm.refresh_field("corresondence_colony");
        }


    },
    usage_factor:function(frm) {
        if(frm.doc.usage_factor){
            frm.set_df_property('usage_factor_quantity_section', 'hidden', 0);  
        }
        else{
            frm.set_df_property('usage_factor_quantity_section', 'hidden', 1);
        }
        
        if (frm.doc.select_cityulb_name !== '0152'){
            frappe.call({
                method: "door_to_door.door_to_door.doctype.d2d_create_missing_connection.d2d_create_missing_connection.set_rate",
                args: {
                    doc: cur_frm.doc
                },
                callback: function(r) {
                    frm.set_value('rate', r.message[0]['rate']);
                }
                });
            }
        }, 
       
/*         mapping_date: function(frm) {
            if (frm.doc.select_cityulb_name === '0152' && frm.doc.calculation_based_on=="Fixed Rate") {
               

                frappe.call({
                    method: "door_to_door.door_to_door.doctype.d2d_create_missing_connection.d2d_create_missing_connection.indore_fixed_rate",
                    args: {
                        doc: frm.doc
                    },
                    callback: function(r) {
                        if (r.message && r.message.length > 0) {

                            if (frm.doc.mapping_date) {
                                console.log("Rate value to set:", r.message[0]); // Debug log to confirm the value
                                frm.set_value('rate', r.message[0]); // Directly set the first element of the array
                                frm.refresh_field('rate'); // Refresh the field to update the UI
                            }
                        } else {
                            
                            frappe.msgprint(__('No rates found for the selected criteria.'));
                        }
                    }
                });
            }
        },
 */


        rate_type: function(frm) {
            if (frm.doc.select_cityulb_name === '0152' && frm.doc.calculation_based_on === 'Quantity') {
                frappe.call({
                    method: "door_to_door.door_to_door.doctype.d2d_create_missing_connection.d2d_create_missing_connection.set_indore_rate",
                    args: {
                        doc: frm.doc
                    },
                    callback: function(r) {
                        if (r.message && r.message.length > 0) {
                            frm.set_value('rate', r.message[0]['rate']);
                            frm.set_value('from_quantity', r.message[0]['from_quantity']);
                            frm.set_value('to_quantity', r.message[0]['to_quantity']);
                            frm.set_value('uom', r.message[0]['uom']);
                            frm.set_value('indore_rate_type', r.message[0]['indore_rate_type']);
                        } else {
                            
                        }
                    },
                    error: function(err) {
                        frappe.msgprint(__('An error occurred while fetching the rate data.'));
                        console.error(err);
                    }
                });
            }
        },
        colony: function(frm) {
            let city_code = frm.doc.select_cityulb_name.split(':')[0].trim();
            frappe.call({
                method: "door_to_door.controllers.queries.get_postal_code_list",
                args: {
                    filters: {
                        ulb: city_code,
                        ward: frm.doc.ward,
                        zone: frm.doc.zone,
                        colony: frm.doc.colony
                    }
                },
            
                callback: function(r) {
                    if (r.message && r.message.length > 0) {
                        // console.log("r.message: " + r.message);
                        frm.set_value('postal_code', r.message[0]);
                    } 
                },
            });
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.colony){
                    frm.set_value('corresondence_colony', cur_frm.doc.colony);
                    frm.refresh_field("corresondence_colony")
                }else{
                    frm.set_value('corresondence_colony',"N/A");
                    frm.refresh_field("corresondence_colony")
                }
           
            }
        },
        house_number_in_english: function(frm) { 
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.house_number_in_english){
                    frm.set_value('corresondence_house_no', cur_frm.doc.house_number_in_english);
                    frm.refresh_field("corresondence_house_no")
                }else{
                    frm.set_value('corresondence_house_no',"N/A");
                    frm.refresh_field("corresondence_house_no")
                }
            }
        },
        ward: function(frm) { 
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.ward){
                    frm.set_value('corresondence_ward', cur_frm.doc.ward);
                    frm.refresh_field("corresondence_ward")
                }else{
                    frm.set_value('corresondence_ward',"N/A");
                    frm.refresh_field("corresondence_ward")
                }
            }
        },
        zone: function(frm) { 
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.zone){
                    frm.set_value('corresondence_zone', cur_frm.doc.zone);
                    frm.refresh_field("corresondence_zone")
                }else{
                    frm.set_value('corresondence_zone',"N/A");
                    frm.refresh_field("corresondence_zone")
                }
            }
        },
        localityin_english: function(frm) { 
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.localityin_english){
                    frm.set_value('corresondence_locality', cur_frm.doc.localityin_english);
                    frm.refresh_field("corresondence_locality")
                }else{
                    frm.set_value('corresondence_locality',"N/A");
                    frm.refresh_field("corresondence_locality")
                }
            }
        },
        city: function(frm) { 
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.city){
                    frm.set_value('corresondence_city', cur_frm.doc.city);
                    frm.refresh_field("corresondence_city")
                }else{
                    frm.set_value('corresondence_city',"N/A");
                    frm.refresh_field("corresondence_city")
                }
            }
        },
        postal_code: function(frm) { 
            if(cur_frm.doc.is_correspondence_address_same_as_connection_address === 1){
                if (cur_frm.doc.postal_code){
                    frm.set_value('corresondence_postal_code', cur_frm.doc.postal_code);
                    frm.refresh_field("corresondence_postal_code")
                }else{
                    frm.set_value('corresondence_postal_code',"N/A");
                    frm.refresh_field("corresondence_postal_code")
                }
            }
        },
        preview_button(frm) {
            if (!frm.doc.attachment) {
                frappe.msgprint({
                    title: __('Add Receipt'),
                    message: __('Please attach the Agreement before Previewing.'),
                    indicator: 'red'
                            });  
                return;
            }
            let d = new frappe.ui.Dialog({
                title: 'Preview',
                fields: [
                    {
                        "fieldname": "details_of_applicant_section",
                        "fieldtype": "Section Break",
                        "label": "Details of Applicant"
                    },
                    {
                        "fieldname": "name1",
                        "fieldtype": "Data",
                        "label": "Name",
                        "read_only": 1,
                        "default": cur_frm.doc.applicant_name_in_english
                    },                
                    {
                        "fieldname": "samagra_id_1",
                        "fieldtype": "Data",
                        "label": "Samagra ID",
                        "read_only": 1,
                        "default": cur_frm.doc.samagra_id
                    },
                    {
                        "fieldname": "old_property_id_1",
                        "fieldtype": "Data",
                        "label": "Old Property ID",
                        "read_only": 1,
                        "default": cur_frm.doc.old_property_id
                    },
                    {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                    {
                        "fieldname": "fathershusband_name_in_english",
                        "fieldtype": "Data",
                        "label": "Father Name",
                        "read_only": 1,
                        "default": cur_frm.doc.fathershusband_name_in_english
                    },                
                    {  "fieldname": "aadhar_number",
                        "fieldtype": "Data",
                        "label": "Aadhar Number",
                        "read_only": 1,
                        "default": cur_frm.doc.aadhaar_number
                    },
                    {
                        "fieldname": "old_door_to_door_id_1",
                        "fieldtype": "Data",
                        "label": "Old Door to Door ID",
                        "read_only": 1,
                        "default": cur_frm.doc.old_door_to_door_id
                    },           
                    {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },     
                    {
                        "fieldname": "mobile_number",
                        "fieldtype": "Data",
                        "label": "Mobile Number",
                        "read_only": 1,
                        "default": cur_frm.doc.mobile_number
                    },                
                    {
                        "fieldname": "property_id_1",
                        "fieldtype": "Data",
                        "label": "Property ID",
                        "read_only": 1,
                        "default": cur_frm.doc.property_id
                    },   
                    {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                    {
                        "fieldname": "email_id",
                        "fieldtype": "Data",
                        "label": "Email Id",
                        "read_only": 1,
                        "default": cur_frm.doc.email_id
                    },               
                    {
                        "fieldname": "connection_address_section",
                        "fieldtype": "Section Break",
                        "label": "Connection Address"
                    },
                    {
                        "fieldname": "house_number_in_english",
                        "fieldtype": "Data",
                        "label": "House Number",
                        "read_only": 1,
                        "default": cur_frm.doc.house_number_in_english
                       },
                       {
                        "fieldname": "localityin_english",
                        "fieldtype": "Data",
                        "label": "Locality",
                        "read_only": 1,
                        "default": cur_frm.doc.localityin_english
                       },
                       {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                       {
                        "fieldname": "ward",
                        "fieldtype": "Data",
                        "label": "Ward",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_ward
                       },
                       {
                        "fieldname": "city",
                        "fieldtype": "Data",
                        "label": "City",
                        "read_only": 1,
                        "default": cur_frm.doc.city
                       },
                       {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                       {
                        "fieldname": "zone",
                        "fieldtype": "Data",
                        "label": "Zone",
                        "read_only": 1,
                        "default":cur_frm.doc.corresondence_zone
    
                       },
                       {
                        "fieldname": "postal_code",
                        "fieldtype": "Data",
                        "label": "Postal Code",
                        "read_only": 1,
                        "default": cur_frm.doc.postal_code
                       },
                       {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                       {
                        "fieldname": "colony",
                        "fieldtype": "Link",
                        "label": "Colony",
                        "read_only": 1,
                        "options":"Colony",
                        "default": cur_frm.doc.colony
                       },
                       {
                        "fieldname": "correspondence_address_section",
                        "fieldtype": "Section Break",
                        "label": "Correspondence Address"
                        },
                       {
                        "fieldname": "corresondence_house_no",
                        "fieldtype": "Data",
                        "label": "House Number",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_house_no
                       },
                       {
                        "fieldname": "corresondence_locality",
                        "fieldtype": "Data",
                        "label": "Locality",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_locality
                       },
                       {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                       {
                        "fieldname": "corresondence_ward",
                        "fieldtype": "Data",
                        "label": "Ward",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_ward
                       },
                       {
                        "fieldname": "corresondence_city",
                        "fieldtype": "Data",
                        "label": "City",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_city
                       },
                       {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                       {
                        "fieldname": "corresondence_zone",
                        "fieldtype": "Data",
                        "label": "Zone",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_zone
    
                       },
                       {
                        "fieldname": "corresondence_postal_code",
                        "fieldtype": "Data",
                        "label": "Postal Code",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_postal_code
                       },
                       {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                       {
                        "fieldname": "corresondence_colony",
                        "fieldtype": "Link",
                        "label": "Colony",
                        "options":"Colony",
                        "read_only": 1,
                        "default": cur_frm.doc.corresondence_colony
                       },
                       {
                       "fieldname": "connection_details",
                       "fieldtype": "Section Break",
                       "label": "Connection Details"
                       },
                       {
                        "fieldname": "property_type",
                        "fieldtype": "Data",
                        "label": "Property Type",
                        "read_only": 1,
                        "default": cur_frm.doc.property_type_name
                       },
                        {
                        "fieldname": "usage_factor_quantity",
                        "fieldtype": "Data",
                        "label": "Usage Factor Quantity(In/Ton/Area)",
                        "hidden": 1,
                        },
                       {
                           "fieldname": "column_break_nlmc",
                           "fieldtype": "Column Break"
                        },
                       {
                        "fieldname": "rate_zone",
                        "fieldtype": "Data",
                        "label": "Rate Zone",
                        "read_only": 1,
                        "default": cur_frm.doc.rate_zone
                       },
                       {
                        "fieldname": "rate",
                        "fieldtype": "Data",
                        "label": "Rate",
                        "read_only": 1,
                        "default": cur_frm.doc.rate,
                        "hidden": 1,
                    },
                    {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                    {
                        "fieldname": "start_date",
                        "fieldtype": "Date",
                        "label": "Connection Start Date",
                        "read_only": 1,
                        "default": cur_frm.doc.start_date
    
                    },
                       {
                        "fieldname": "connection_type",
                        "fieldtype": "Data",
                        "label": "Connection Type",                 
                        "read_only": 1,
                        "default": cur_frm.doc.connection_type,
                        "hidden": 1,
                    },
                   
                    {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                    {
                        "fieldname": "usage_factor",
                        "fieldtype": "Data",
                        "label": "Usage Factor",
                        "read_only": 1,
                        "default": cur_frm.doc.usage_factor_text
                    },
                    
                    {
                        "fieldname": "household_details_section",
                        "fieldtype": "Section Break",
                        "label": "Household Details",
                        "hidden": 1,
                    },
    
                    {
                        "fieldname": "no_of_household",
                        "fieldtype": "Data",
                        "label": "No. of Household",
                        "read_only": 1,
                        "default": cur_frm.doc.no_of_household
                    },
                    {
                        "fieldname": "new_table_section",
                        "fieldtype": "Section Break",
                    },
                    {
                        "fieldname": "html_table",
                        "fieldtype": "HTML",
                        "label": "Additional Documents Table",
                        "reqd": 0,
                        "options": `
                            <div style="width: 100%; border: 1px solid #ccc; border-radius: 10px; overflow: hidden; background-color: #EEF2FF;">
                                <table style="width: 100%; border-collapse: collapse; background-color: #EEF2FF;">
                                    <thead>
                                        <tr>
                                            <th style="padding: 8px; text-align: center;">Property Type</th>
                                            <th style="padding: 8px; text-align: center;">Rate Zone</th>
                                            <th style="padding: 8px; text-align: center;">Usage Factor</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr style="background-color: white;">
                                            <td style="padding: 8px; text-align: center;">{{ cur_frm.doc.property_type_name }}</td>
                                            <td style="padding: 8px; text-align: center;">{{cur_frm.doc.rate_zone}}</td>
                                            <td style="padding: 8px; text-align: center;">{{cur_frm.doc.usage_factor_text}}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        `
                    },
                    {
                        "fieldname": "attachment_tab",
                        "fieldtype": "Section Break",
                        "label": "Attachment",
                        "description": "<div style=\"color: red; font-weight: bold; font-size: 12px;\">Supported Formats: .jpg, .png, .svg, .pdf | Max File Size: 10MB</div>"
                    },
                    {
                        "fieldname": "attachment",
                        "fieldtype": "Attach",
                        "label": "Agreement",
                        "reqd": 1,
                        "default":cur_frm.doc.attachment
                    },
                    {
                        "fieldname": "column_break_nlmc",
                        "fieldtype": "Column Break"
                    },
                    {
                        "fieldname": "other_attachment",
                        "fieldtype": "Attach",
                        "label": "Other Document",
                        "reqd": 0,
                        "default":cur_frm.doc.other_attachment
                    },
                    {
                        "fieldname": "t_and_c_tab",
                        "fieldtype": "Section Break"
                    },
                    {
                        "default": "0", 
                        "fieldname": "t_and_c",
                        "fieldtype": "Check",
                        "label": "I agree to all the <a href='https://www.figma.com/proto/CKtbqlt0DDoLbiQbMn3oBl/Srit-Project?node-id=812-6193&starting-point-node-id=208%3A6867' target='_blank' style='color: #164897; text-decoration: underline;'>terms and conditions</a> of e-Nagarpalika."
                    }
                ],
                size: 'extra-large',
                primary_action_label: 'Submit',
                primary_action() {
                    if (!d.get_value('t_and_c')) {
                        frappe.msgprint({
                            title: __('Terms and Conditions'),
                            message: __('Please agree to the terms and conditions before submitting.'),
                            indicator: 'red'
                        });
                        return;
                    }
                   
    
                    frm.call("submit_form").then((r) => {
                        frm.events.on_submit(frm, r.message);
                            const dialog = new frappe.ui.Dialog({
                                title: 'D2D Create Missing Connection',
                                fields: [
                                    {
                                        fieldtype: 'HTML',
                                        fieldname: 'confirmation_message',
                                        options: `
                                        <div style="display: flex; align-items: center; justify-content: space-between; color: var(--primary); gap: 20px;">
                                            <span>Door to Door ID ${r.message} has been Created</span>
                                            <button class="btn btn-primary" id="dialog-ok-button" style="margin: 0; width: 78.13px;">OK</button>
                                        </div>
                                        `
                                    }
                                ]
                            });
                            dialog.show(); 
                            $(dialog.$wrapper).css({
                                width: '496px',
                                position: 'fixed',
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%)',
                            });
                           
                            $(dialog.$wrapper).find('.btn-modal-close').hide();
                            dialog.$wrapper.find('#dialog-ok-button').on('click', () => {
                                window.location.href = "/app/d2d";
                            });
                            setTimeout(() => {
                                window.location.href = "/app/d2d"; 
                            }, 2000);  
    
        
                        
                    }).catch((error) => {
                        console.error("Error during submission:", error);
                    });
                    d.hide();
                }
            });
            d.show();
            // d.fields_dict.other_attachment.df.read_only = 1; // Mark the field as read-only
            // d.fields_dict.other_attachment.refresh(); // Refresh the field to apply changes
            d.fields_dict.attachment.df.read_only = 1; 
            d.fields_dict.attachment.refresh();
        }

});

function set_ward_filter(frm) {
    frm.set_query("ward", function () {
        if (frm.doc.select_cityulb_name) {
            let city_code = frm.doc.select_cityulb_name.split(':')[0].trim();
            return {
                query: "door_to_door.controllers.queries.get_ward_list",
                filters: {
                    ulb: city_code
                }
            };
        } 
    });
}


function set_zone_filter(frm) {
	frm.set_query("zone", function (doc) {
        if (frm.doc.select_cityulb_name) {
            
            let city_code = frm.doc.select_cityulb_name.split(':')[0].trim();
            return {
                query: "door_to_door.controllers.queries.get_zone_list",
                filters: {
                    ulb: city_code,
                    "ward":frm.doc.ward
                }
            };
        }
	});
}
function set_colony_filter(frm) {
	frm.set_query("colony", function (doc) {
        if (frm.doc.select_cityulb_name) {
            let city_code = frm.doc.select_cityulb_name.split(':')[0].trim();
            return {
                query: "door_to_door.controllers.queries.get_colony_list",
                filters: {
                    ulb: city_code,
                    "ward": frm.doc.ward,
                    "zone": frm.doc.zone
                }
            };
        }
	});
}

function filter_usage_factor(frm) {    
    frm.set_query("usage_factor", function() {
        return {
            filters: [
                ["D2D Usage Factor","ulb","=",frm.doc.select_cityulb_name]
            ]
        }; 
    });
}
function filter_property_type(frm) {    
    frm.set_query("property_type", function() {
        return {
            filters: [
                ["D2D Property Type","ulb","=",frm.doc.select_cityulb_name]
            ]
        }; 
    });
}
function validate_mandatory_fields(frm) {
    
    if (frm.doc.select_cityulb_name === '0152')
        {
            frm.set_df_property('usage_factor', 'reqd', false);
        } 
        else 
            {
            frm.set_df_property('usage_factor', 'reqd', false);
            }
}

function check_and_fetch_start_dates(frm) {
    if (frm.doc.select_cityulb_name === '0152' && frm.doc.rate_zone && frm.doc.property_type) {
      
        fetch_start_dates(frm);
    }
}

function fetch_start_dates(frm) {
    frappe.call({
        method: "door_to_door.door_to_door.doctype.d2d_create_missing_connection.d2d_create_missing_connection.get_start_dates",
        args: {
            doc: frm.doc
        },
        callback: function(r) {
            if (r.message) {
                frm.set_df_property('mapping_date', 'options', r.message.map(date => ({
                    label: date,
                    value: date
                })));
            }
        }
    });
}


function fetch_indore_rate_type(frm) {
    frappe.call({
        method: "door_to_door.door_to_door.doctype.d2d_create_missing_connection.d2d_create_missing_connection.get_indor_rate_type",
        args: {
            doc: frm.doc
        },
        callback: function(r) {
            if (r.message) {
                const rateTypes = r.message.map(item => item.rate_type);
                frm.set_df_property('rate_type', 'options', rateTypes);
            } else {
                frappe.msgprint(__('No rate types found for the selected ULB.'));
            }
        }
    });
}
frappe.ui.form.on('D2D Create Missing Connection', {
    refresh: function(frm) {
        frm.fields_dict.preview_button.$input.addClass('btn-primary');
        frm.fields_dict.preview_button.$wrapper
            .css('width', '100%')
            .addClass('d-flex justify-content-end');

        frm.fields_dict.preview_button.$input.css({
            'width': '120px',
            'height': '35.38px',
        });

        frm.fields_dict.create_connection_from_property.$input.addClass('btn-primary');
        frm.fields_dict.create_connection_from_property.$wrapper
            .css('width', '100%')
            .addClass('d-flex justify-content-end');
            frm.fields_dict.create_connection_from_property.$input.css({
                'width': '250px',
            'height': '35.38px',
        });
        
        if (frappe.session.user != "Administrator") {
            frappe.call({
                method: 'frappe.client.get_value',
                args: {
                    'doctype': 'User Permission',
                    'filters': { 'user': frappe.session.user, 'allow': "ULB" },
                    'fieldname': ['for_value']
                },
                callback: function(r) {
                    if (r.message) {
                        frm.set_value("select_cityulb_name", r.message.for_value);
                        frm.refresh_field("select_cityulb_name");
                    }
                }
            });
        }

        var fileLinks = document.querySelectorAll('.attached-file-link');
        fileLinks.forEach(function(link) {
            link.style.whiteSpace = 'normal';
            link.style.wordWrap = 'break-word';
        });
    },

    create_connection_from_property: function(frm) {

        if (!frm.doc.select_cityulb_name) {
            frappe.msgprint({
                title: __('Missing ULB'),
                message: __('Please fill the ULB field before proceeding.'),
                indicator: 'red'
            });
            return;
        }
    
        let dialog = new frappe.ui.Dialog({
            title: __('Enter Property ID'),
            fields: [
                {
                    label: __('Property ID'),
                    fieldname: 'property_id',
                    fieldtype: 'Data',
                    reqd: 1
                },
                {
                    "fieldname": "column_break_nlmc",
                    "fieldtype": "Column Break"
                },
                {
                    label: __('ULB'),
                    fieldname: 'ulb_id',
                    read_only: 1,
                    fieldtype: 'Data',
                    default: frm.doc.select_cityulb_name || ""
                },
                {
                    "fieldname": "commen_section",
                    "fieldtype": "Section Break",
                    "label": ""
                   },
                {
                    fieldname: 'msgbtn',
                    fieldtype: 'HTML'
                },
                {
                    fieldname: 'error_message',
                    fieldtype: 'HTML',
                    options: '',
                    hidden: 1
                }
            ],
            primary_action_label: __('Fetch User Details From Property'),
            primary_action: function(data) {
                if (data.property_id) {
                    frappe.call({
                        method: 'door_to_door.controllers.queries.create_d2d_connection_from_property',
                        args: { property_id: data.property_id },
                        callback: function(response) {
                            const propertyOwnerDetails = response.message.property_owner_details;
    
                            if (Array.isArray(propertyOwnerDetails)) {
                                const mainOwners = propertyOwnerDetails.filter(owner => owner.is_main_owner === 1);
    
                                frappe.call({
                                    method: 'frappe.client.get_value',
                                    args: {
                                        'doctype': 'User Permission',
                                        'filters': { 'user': frappe.session.user, 'allow': "ULB" },
                                        'fieldname': ['for_value']
                                    },
                                    callback: function(r) {
                                        if (r.message) {
                                            if (data.ulb_id != response.message.ulb_city_code) {
                                                // Show error message and keep the dialog open
                                                dialog.fields_dict.error_message.$wrapper.html(
                                                    `<div class="alert alert-danger" role="alert">
                                                        Invalid Property ID for the entered ULB. Please correct and try again.
                                                    </div>`
                                                );
                                                dialog.fields_dict.error_message.df.hidden = 0;
                                                dialog.fields_dict.error_message.refresh();
                                                return; // Stop further execution to keep the dialog open
                                            }
    
                                            // Populate fields on success
                                            frm.set_value('applicant_name_in_english', mainOwners[0].owner_name);
                                            frm.set_value('fathershusband_name_in_english', mainOwners[0].father_husband_name_in_english);
                                            frm.set_value('mobile_number', mainOwners[0].mobile_no);
                                            frm.set_value('aadhaar_number', mainOwners[0].aadhar);
                                            frm.set_value('samagra_id', mainOwners[0].samagarh_id);
                                            frm.set_value('email_id', mainOwners[0].email_id);
                                            frm.set_value('old_property_id', response.message.old_property_id);
    
                                            frm.set_value('property_id', response.message.name);
                                            frm.set_value('select_cityulb_name', response.message.ulb_city_code);
                                            frm.set_value('house_number_in_english', response.message.house_no);
                                            frm.set_value('ward', response.message.ward_no);
                                            frm.set_value('zone', response.message.zone);
                                            frm.set_value('colony', response.message.colony);
                                            frm.set_value('localityin_english', response.message.locality);
                                            frm.set_value('postal_code', response.message.postal_code);
    
                                            frm.set_value('corresondence_house_no', response.message.house_no_correspondence);
                                            frm.set_value('corresondence_ward', response.message.ward_correspondence);
                                            frm.set_value('corresondence_zone', response.message.zone_correspondence);
                                            frm.set_value('corresondence_colony', response.message.colony_correspondence);
                                            frm.set_value('corresondence_locality', response.message.locality_correspondence);
                                            frm.set_value('corresondence_city', response.message.city_correspondence);
                                            frm.set_value('corresondence_postal_code', response.message.postal_code_correspondence);
    
                                            frm.set_value('rate_zone', response.message.rate_zone);
    
                                            frappe.msgprint({
                                                title: __('Success'),
                                                message: __('Property Data Sync successfully!'),
                                                indicator: 'green'
                                            });
    
                                            dialog.hide(); // Close dialog after success
                                        }
                                    }
                                });
                            }
                        }
                    });
                }
            }
        });
    
        dialog.show(); // Display the dialog
    }
    
});


function validateStartDate(frm) {
    if (frm.doc.mapping_date && frm.doc.start_date) {
        // Convert mapping_date from DD/MM/YYYY to YYYY-MM-DD format
        var parts = frm.doc.mapping_date.split("/");
        var formatted_mapping_date = parts[2] + "-" + parts[1] + "-" + parts[0];

        // Parse mapping_date and start_date into Date objects
        var mapping_date = frappe.datetime.str_to_obj(formatted_mapping_date);
        var start_date = frappe.datetime.str_to_obj(frm.doc.start_date);

        if (!mapping_date || !start_date) {
            frappe.msgprint(__('Invalid date format.'));
            return false;
        }

        // Calculate end date (365 days after mapping_date)
        var end_date = new Date(mapping_date.getTime());
        end_date.setDate(end_date.getDate() + 365);

        // Function to format a Date object to DD/MM/YYYY
        function formatDateToDDMMYYYY(date) {
            var day = ('0' + date.getDate()).slice(-2);
            var month = ('0' + (date.getMonth() + 1)).slice(-2);
            var year = date.getFullYear();
            return day + '/' + month + '/' + year;
        }

        var mapping_date_str = formatDateToDDMMYYYY(mapping_date);
        var end_date_str = formatDateToDDMMYYYY(end_date);

        // Check if start_date is within mapping_date and end_date
        if (start_date < mapping_date || start_date > end_date) {
            frappe.msgprint(__('Start Date must be between Mapping Date: {0} and End Date: {1}', [mapping_date_str, end_date_str]));
            frm.doc.start_date = null;  // Clear the incorrect start_date
            refresh_field('start_date');  // Refresh the field to reset the value
            return false;
        }
    }
    return true;
}