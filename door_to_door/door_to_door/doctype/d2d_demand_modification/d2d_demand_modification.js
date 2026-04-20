
// // Copyright (c) 2024, ulb and contributors
// // For license information, please see license.txt

let data_entered = false 
frappe.ui.form.on("D2D Demand Modification", {
    refresh(frm) {
        frm.disable_save()
        frm.fields_dict.add_demand_button.$input.addClass('btn-primary btn-md px-5').removeClass("btn-xs btn-default");
    },
    onload(frm) {
        if (frm.doc.door_to_door_id){
        demand_data(frm)
        }
        frm.fields_dict['demand_list'].grid.cannot_add_rows = true; // Disable 'Add Row'
        frm.fields_dict['demand_list'].grid.only_sortable(); // Disable 'Delete' button
        frm.refresh_field('demand_list'); // Refresh to apply changes
    },

    AddDemand(frm){
		frm.save();
	},

	// for check button functionalty
    add_demand: function(frm) {
        if (frm.doc.add_demand) {
            frm.set_value('delete_demand', 0);  // Uncheck the other checkbox
        }
    },
    
    delete_demand: function(frm) {

        if (frm.doc.door_to_door_id) {
            delete_demand_data(frm)
        }
        if (frm.doc.delete_demand) {
            frm.fields_dict.delete_demand_button.$input.addClass('btn-outline-danger border border-danger btn-md px-5').removeClass("btn-xs btn-default");;
            frm.set_value('add_demand', 0);  // Uncheck the other checkbox
        }
    },

    attach_document: function (frm) {
        if (frm.doc.attach_document) {
            if (frm.__file_validation_in_progress) return;
            frm.__file_validation_in_progress = true;

            frappe.call({
                method: "frappe.client.get",
                args: {
                    doctype: "File",
                    filters: { file_url: frm.doc.attach_document }
                },
                callback: function (r) {
                    if (r.message && r.message.file_size) {
                        let file_size = r.message.file_size;
                        let max_size = 10 * 1024 * 1024; // 10 MB in bytes
                        if (file_size > max_size) {
                            frappe.msgprint({
                                title: __("File Too Large"),
                                message: __("The file exceeds the 10 MB size limit. Please upload a smaller file."),
                                indicator: "red",
                            });
                            frm.set_value("attach_document", null);
                        }
                    }
                    frm.__file_validation_in_progress = false;
                }
            });
        }
    },
    add_demand_button: function(frm) {
        // Check if remark and attach_document fields are filled
        let missingFields = [];
        if (!frm.doc.remark) {
            missingFields.push('Remark');
        }
        if (!frm.doc.attach_document) {
            missingFields.push('Attach Document');
        }
    
        if (missingFields.length > 0) {
            let errorMessage = `Please fill the following field(s): ${missingFields.join(', ')}`;
            frappe.msgprint(__(errorMessage));
            return;
        }
    
        // Check if table_cgdf has any rows
        if (!frm.doc.table_cgdf || frm.doc.table_cgdf.length === 0) {
            frappe.msgprint(__('No demand data is present in the Demand table. Please add data to proceed.'));
            return;
        }
    
        // Validate mandatory fields in each row of table_cgdf
        let invalidRows = [];
        frm.doc.table_cgdf.forEach(function(row, index) {
            let rowErrors = [];
            if (!row.fees_amount) {
                rowErrors.push('Fees Amount');
            }
            if (!row.year) {
                rowErrors.push('Year');
            }
            
            if (rowErrors.length > 0) {
                invalidRows.push(`Please fill ${rowErrors.join(' and ')} in Row ${index + 1}`);
            }
        });
        
        if (invalidRows.length > 0) {
            let errorMessage = `${invalidRows.join(', ')} of Demand Table`;
            frappe.msgprint(__(errorMessage));
            return;
        }
        
        let today = new Date();
        let formattedDate = today.toISOString().slice(0, 10);
        let formattedTime = today.toTimeString().slice(0, 8);
        
        frm.doc.table_cgdf.forEach(function(row) {
            let fees_type = '';
            let doc_type = '';
            
            let month_number=getMonthIndex(row.month)
            if (row.fees_amount){
                fees_type = 'Fees';
            }
            // if (row.fees_amount == 0 && row.penalty != 0) {
            //     fees_type = 'Penalty';
            //     doc_type = 'LT';
            // } else if (row.penalty == 0 && row.fees_amount != 0) {
            //     fees_type = 'Fees';
            //     doc_type = 'MG';
            // } else if (row.fees_amount != 0 && row.penalty != 0) {
            //     fees_type = 'Fees&Penalty';
            //     doc_type = 'MG&LT';
            // }
    
            // Extract start_year and end_year from ass_year (e.g., "2024-25")
            let ass_year_parts = row.year.split('-');
            let start_year = parseInt(ass_year_parts[0]);
            let end_year = parseInt('20' + ass_year_parts[1]);
    
            // Determine bill_year based on zmonth (month)
            let bill_year = (month_number >= 1 && month_number <= 3) ? end_year : start_year;
            record = isCurrentFinancialYear(row.year)
            let arrear_fees=0
            if (record === false) {
                arrear_fees=row.fees_amount,
                row.fees_amount = 0
            }

                        // Check if record exists
                        frappe.call({
                            method: "frappe.client.get_list",
                            args: {
                                doctype: "D2D Demand Master",
                                filters: {
                                    d2did: frm.doc.d2d_id,
                                    zmonth: month_number,
                                    ass_year: row.year
                                },
                                fields: ["name", "fees_amount"]
                            },
                            callback: function(r) {
                                    // Create a new record
                                    let master_data = {
                                        doctype: 'D2D Demand Master',
                                        d2did: frm.doc.d2d_id,
                                        oldid: frm.doc.old_id,
                                        seq: '',
                                        ulb: frm.doc.ulb,
                                        zzone: frm.doc.zone,
                                        ass_year: row.year,
                                        bill_year: bill_year.toString(), // Dynamically set bill_year
                                        zmonth: month_number,
                                        bill_date: formattedDate,
                                        due_date: formattedDate,
                                        doc_type: doc_type,
                                        fees_type: fees_type,
                                        fees_amount: row.fees_amount,
                                        penalty_amount: 0,
                                        balance_fees: row.fees_amount,
                                        balance_penalty: 0,
                                        amount: row.total_amount,
                                        arrear_fees:arrear_fees,
                                        arrear_balance:arrear_fees,
                                        status: "",
                                        remark: frm.doc.remark,
                                        create_date: formattedDate,
                                        create_time: formattedTime,
                                        create_by: frm.doc.owner,
                                        ward: frm.doc.ward
                                    };
                
                                    frappe.call({
                                        method: "frappe.client.insert",
                                        args: {
                                            doc: master_data
                                        },
                                        callback: function(createResponse) {
                                            if (createResponse.exc) {
                                                frappe.msgprint(__('Failed to create new demand record.'));
                                            } else {
                                                // frappe.call({
                                                //     method: "door_to_door.door_to_door.doctype.d2d_demand_master.d2d_demand_master.create_jv_entry_for_demand",
                                                //     args: {
                                                //         doc: createResponse.message.name
                                                //     },
                                                //     callback: function(r) {
                                                //     }
                                                // })
                                                frappe.call({   
                                                    method: 'door_to_door.utils.jobs.run_settlement', // Python method path
                                                    args: { d2d_id: frm.doc.door_to_door_id },
                                                    callback: function(r) {
                                                        if (r.message) {
                                                            console.log("r.message :", r.message);
                                                            
                                                        }
                                                    }
                                                });

                                            }
                                        }
                                    });
                                }
                            }); 
                });
                frappe.msgprint(__('New demand record created successfully.'));
                setTimeout(function() {
                    window.location.href = "/app/demand-search-modifi"; // Redirect to home
                }, 2000); // 2-second delay for redirect
    },
    

    delete_demand_button:function(frm){
        // // Check if remark and attach_document fields are filled
        let missingFields = [];
        if (!frm.doc.remark) {
            missingFields.push('Remark');
        }
        if (!frm.doc.attach_document) {
            missingFields.push('Attach Document');
        }

        if (missingFields.length > 0) {
            // Create a dynamic error message
            let errorMessage = `Please fill the following field(s): ${missingFields.join(', ')}`;
            frappe.msgprint(__(errorMessage));
            return;
        }
        // Check if any rows are selected
        let selectedRows = frm.doc.demand_list.filter(row => row.__checked);
    
        if (selectedRows.length === 0) {
            // Show error message if no rows are selected
            frappe.msgprint(__('You have not selected any demand'));
            return;
        }
    
        // If rows are selected, proceed with deletion
        selectedRows.forEach(function(row) {
            frappe.call({
                method: "door_to_door.door_to_door.doctype.d2d_demand_modification.d2d_demand_modification.delete_demand_entry",
                args: {
                    demand_master_id: row.name, 
                    d2did: frm.doc.door_to_door_id
                },
                callback: function(r) {
                    if (r.message) {
                        resolve();
                    } else {
                        reject(__('Failed to delete entry for book number: ') + row.name);
                    }
                }
            });
        });

            frappe.msgprint(__('Selected demands deleted successfully'));
            setTimeout(function () {
                window.location.href = "/app/demand-search-modifi"; // Redirect to home
            }, 2000); // 2-second delay for redirect
    }
});


function getMonthIndex(shortMonth) {
    const months = {
        apr: 4,
        may: 5,
        jun: 6,
        jul: 7,
        aug: 8,
        sep: 9,
        oct: 10,
        nov: 11,
        dec: 12,
        jan: 1,
        feb: 2,
        mar: 3
    };

    const lowerCaseMonth = shortMonth.toLowerCase(); // Ensure case insensitivity
    return months[lowerCaseMonth] || "Invalid month abbreviation";
}
function demand_data(frm){
   
    frappe.call({
        method: "get_modification_data",
        doc: frm.doc,
        freeze: true,
        freeze_message: __("Fetching modification data..."),
        callback: function(r){
            frm.refresh_fields()
        }
    })
}

function delete_demand_data(frm){
    
    frm.clear_table('demand_list');
    
    frappe.call({   
        method: 'door_to_door.door_to_door.doctype.d2d_demand_modification.d2d_demand_modification.get_delete_demand__data', // Python method path
        args: { door_to_door_id: frm.doc.door_to_door_id },
        callback: function(r) {
            if (r.message) {
            // Loop through the response data and add rows to the child table
            r.message.forEach(function(row) {
                if (row.delete_demand == 0){
                var child_row = frm.add_child("demand_list"); // Replace with your actual child table fieldname
                var total_amount = (row.fees_amount || 0) + (row.amount || 0) + (row.penalty_amount || 0);
                var fees_amount = row.fees_amount
                if (fees_amount <= 0){
                    fees_amount=total_amount
                }
                frappe.model.set_value(child_row.doctype, child_row.name, 'year', row.ass_year);
                frappe.model.set_value(child_row.doctype, child_row.name, 'month', row.zmonth);
                frappe.model.set_value(child_row.doctype, child_row.name, 'fees_amount', fees_amount);
                frappe.model.set_value(child_row.doctype, child_row.name, 'penalty', row.penalty_amount);
                frappe.model.set_value(child_row.doctype, child_row.name, 'total_amount', total_amount);
                frappe.model.set_value(child_row.doctype, child_row.name, 'remark', row.remark);
                frappe.model.set_value(child_row.doctype, child_row.name, 'date', row.date);
                frappe.model.set_value(child_row.doctype, child_row.name, 'document_type', row.document_type);
                frappe.model.set_value(child_row.doctype, child_row.name, 'name', row.name);
                }
            });

            // Refresh the child table
            frm.refresh_field("demand_list"); // Replace with actual child table field name
        }
    }
    });
}


frappe.ui.form.on('Add Demand Modification List', {
    total_amount: function (frm, cdt, cdn) {
        // Get the current row document
        var row = frappe.get_doc(cdt, cdn);
        // Convert total_amount to a string and check its length
        if (row.total_amount && row.total_amount.toString().length > 16) {
            row.total_amount = 0;
            frappe.msgprint(__('Invalid Total Amount'));
        }
    },
    fees_amount: function (frm, cdt, cdn) {
        // Get the current row document
        var row = frappe.get_doc(cdt, cdn);
        // Convert fees_amount to a string and check its length
        if (row.fees_amount && row.fees_amount.toString().length > 16) {
            row.fees_amount = 0;
            frappe.msgprint(__('Invalid Fees Amount'));
        }
        // Calculate total amount based on fees_amount and penalty
        row.total_amount = (row.fees_amount || 0) + (row.penalty || 0);

        frm.refresh();
    },
    
    // penalty: function (frm, cdt, cdn) {
    //     // Get the current row document
    //     var row = frappe.get_doc(cdt, cdn);
        
    //     // Calculate total amount based on fees_amount and penalty
    //     row.total_amount = (row.fees_amount || 0) + (row.penalty || 0);
        
    //     // Refresh the field
    //     frm.refresh();
    // },

    demand_list_remove:function(frm){
        // let selected_rows = frm.get_selected()
        let selected_rows = frm.fields_dict.demand_list.grid.get_selected_children();

    },

    month: function (frm, cdt, cdn) {
        var row = frappe.get_doc(cdt, cdn);
    
        // Get the current date
        var current_date = frappe.datetime.now_date();
        var current_year = parseInt(current_date.split("-")[0]); // Extract current year
        var current_month = parseInt(current_date.split("-")[1]); // Extract current month
    
        // Determine current fiscal year
        var current_fy_start_year = (current_month >= 4) ? current_year : current_year - 1;
    
        // Extract selected fiscal year parts
        let ass_year_parts = row.year.split('-');
        let fy_start_year = parseInt(ass_year_parts[0]);
        let fy_end_year = parseInt('20' + ass_year_parts[1]);

        // Get the selected month
        var month_number = getMonthIndex(row.month);
    
        // Determine the selected year's calendar year for the given month
        var selected_year = (month_number <= 3) ? fy_end_year : fy_start_year;
    
        if (
            fy_start_year < current_fy_start_year || // If selected FY is before the current FY, it's valid
            (fy_start_year === current_fy_start_year && selected_year < current_year) || // Allow months before today in the current FY
            (fy_start_year === current_fy_start_year && selected_year === current_year && month_number < current_month) // Allow past months in the current year
        ) {
            return; // Valid selection
        }
    
        // Invalid selection
        frappe.msgprint({
            title: __('Invalid Selection'),
            indicator: 'red',
            message: __('Please select previous years or months.')
        });
        row.month = "Apr";
        frm.refresh_field("demand_list"); // Refresh the child table field
    }
    
});


function isCurrentFinancialYear(rowYear) {
    let today = new Date();
    let currentYear = today.getFullYear();
    let currentMonth = today.getMonth() + 1; 
    let startYear, endYear;

    if (currentMonth >= 4) {

        startYear = currentYear;
        endYear = currentYear + 1;
    } else {
        startYear = currentYear - 1;
        endYear = currentYear;
    }
    let currentFinancialYear = `${startYear}-${endYear.toString().slice(-2)}`;
    return rowYear === currentFinancialYear;
}