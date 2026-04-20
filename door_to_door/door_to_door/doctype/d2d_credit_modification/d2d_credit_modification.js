// Copyright (c) 2024, SRIT India Pvt Ltd and contributors
// For license information, please see license.txt

frappe.ui.form.on("D2D Credit Modification", {
    refresh(frm) {
        frm.disable_save()
    },
    onload(frm) {
        if (frm.doc.door_to_door_id){
            credit_data(frm)
            console.log("Form Data:", frm.doc);

        }
        frm.fields_dict['credit_list'].grid.cannot_add_rows = true;
        frm.fields_dict['credit_list'].grid.only_sortable();
        frm.refresh_field('credit_list');


        setTimeout(() => {
            const addCreditButton = frm.fields_dict['add_credit_button'].$input; 
            $(addCreditButton).addClass('btn-primary btn-md float-right').removeClass('btn-xs btn-default');
        }, 100);
    },
    AddDemand(frm){
		// frm.save();
	},

    add_credit: function(frm) {
        if (frm.doc.add_credit) {
            frm.set_value('delete_credit', 0);

            frm.clear_table('credit_list');
            frm.refresh_field('credit_list'); 
        
        }

      

    },
    
    delete_credit: function(frm) {

        if (frm.doc.door_to_door_id) {
            delete_credit_data(frm)
        }
        if (frm.doc.delete_credit) {
            frm.fields_dict.delete_credit_button.$input.addClass('btn-danger btn-md float-right').removeClass('btn-xs btn-default');
            frm.set_value('add_credit', 0); 
            frm.clear_table('table_cgdf'); 
            frm.refresh_field('table_cgdf'); 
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
    add_credit_button: function(frm) {
        // Get today's date
        let today = new Date();
        let day = today.getDate();
        let month = today.getMonth() + 1;
        let year = today.getFullYear();

        day = day < 10 ? '0' + day : day;
        month = month < 10 ? '0' + month : month;

        let formattedDate = year + '-' + month + '-' + day;

        let hours = today.getHours();
        let minutes = today.getMinutes();
        let seconds = today.getSeconds();
        
        hours = hours < 10 ? '0' + hours : hours;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        seconds = seconds < 10 ? '0' + seconds : seconds;
        
        let formattedTime = hours + ':' + minutes + ':' + seconds;
        
        // Initialize an array to hold the entries to process
        let entriesToProcess = [];
        let promises = [];

        frm.doc.table_cgdf.forEach(function(row) {
            let promise = new Promise((resolve, reject) => {
                try {
                    let ulb_code = frm.doc.ulb; 
                    let monthValue = typeof row.month === 'number' ? row.month : getMonthIndex(row.month);

                    let master_data = {
                        'doctype': 'D2D Credit Master',
                        'd2did': frm.doc.door_to_door_id,
                        'oldid': frm.doc.old_id,
                        "ulb": ulb_code, 
                        "year_ass": row.year, 
                        "zmonth": monthValue, 
                        "posting_date": formattedDate,
                        "posting_time": formattedTime,
                        "posted_by": frm.doc.owner,
                        "tax_code": "CS",
                        "tax_name": "Cash",
                        "del_status": "",
                        "cleared": 0,
                        "receipt_no": row.receipt_number,
                        "receipt_date": row.receipt_date,
                        "remark": frm.doc.remark,
                        "type": "CM",
                        "ward": frm.doc.ward,
                        "amount": row.fees_amount,
                    };


                    // console.log("Master Data:", master_data);
                    entriesToProcess.push(master_data);
                    resolve();
                } catch (error) {
                    // console.error("Error preparing master data:", error);
                    reject(error);
                }
            });
            promises.push(promise);
        });

        Promise.all(promises).then(() => {
            // console.log("All entries prepared, starting sequential processing");
            processEntriesSequentially(entriesToProcess);
            // frm.save();

        }).catch(error => {
            frappe.msgprint(error);
        });
    },

    delete_credit_button: function(frm) {
        let promises = []; // Array to hold promises

        frm.doc.credit_list.forEach(function(row) {
            if (row.__checked) {
                // Create a promise for each entry
                let promise = new Promise((resolve, reject) => {
                    frappe.call({
                        method: "door_to_door.door_to_door.doctype.d2d_credit_modification.d2d_credit_modification.delete_credit_entry",
                        args: {
                            credit_master_id: row.book_number, 
                            d2did: frm.doc.door_to_door_id
                        },
                        callback: function(r) {
                            if (r.message) {
                                resolve();
                            } else {
                                reject(__('Failed to delete entry for book number: ') + row.book_number);
                            }
                        }
                    });
                });

                promises.push(promise);
            }
        });

        // Process all promises
        Promise.all(promises).then(() => {

    
            // Call the fix_credit_record_after_insert function to update the balance
            frappe.call({
                method: 'door_to_door.utils.credit.fix_credit_record_after_insert',
                args: {
                    d2did: frm.doc.door_to_door_id
                },
                callback: function(r) {
                    let message;
                    if (r && r.message) {
                        message = __('All selected credits have been deleted successfully. Balance updated successfully.');
                    } else {
                        message = __('All selected credits have been deleted successfully, but failed to update balance.');
                    }
                    // Show the custom modal with the message
                    showCustomModal(__('Operation Result'), message);
                }
            });
    
        }).catch(error => {
            frappe.msgprint(error);
        });
    }
});

function updateChildTableDoorToDoorID(frm, cdt, cdn) {
    let row = frappe.get_doc(cdt, cdn);
    frappe.model.set_value(row.doctype, row.name, 'door_to_door_id', frm.doc.door_to_door_id);
}

frappe.ui.form.on('Add Credit Modification List', {
    table_cgdf_add: function(frm, cdt, cdn) {
        updateChildTableDoorToDoorID(frm, cdt, cdn);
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

    const lowerCaseMonth = shortMonth.toLowerCase();
    return months[lowerCaseMonth] || null; 
}

function getMonthName(monthIndex) {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return monthNames[monthIndex - 1] || "Invalid month";
}

function credit_data(frm){
   
    frappe.call({   
        method: 'door_to_door.door_to_door.doctype.d2d_credit_modification.d2d_credit_modification.get_modification_data', // Python method path
        args: { door_to_door_id: frm.doc.door_to_door_id },
        door_to_door_id: frm.doc.door_to_door_id,
        callback: function(r) {
            if (r.message) {
                console.log("Server response:", r.message);

            function set_field_value(fieldname, value) {
                frm.set_value(fieldname, value || __('No data found'));
            }
            set_field_value('ulb', r.message['select_cityulb_name']);
            set_field_value('d2d_id', r.message['name']);
            set_field_value('consumer_name', r.message['applicant_name_in_english']);
            set_field_value('ward', r.message['ward']);
            set_field_value('zone', r.message['zone']);
            set_field_value('colony', r.message['colony']);
            set_field_value('old_id', r.message['old_door_to_door_id']);
            set_field_value('address', r.message['ward']+' '+r.message['colony']+' '+r.message['city']);
        }
    }
    });
}

function delete_credit_data(frm) {
    frm.clear_table('credit_list');
    
    frappe.call({   
        method: 'door_to_door.door_to_door.doctype.d2d_credit_modification.d2d_credit_modification.get_delete_credit_data',
        args: { door_to_door_id: frm.doc.door_to_door_id },
        callback: function(r) {
            if (r.message) {
                console.log("Received data:", r.message);

                r.message.forEach(function(row, index) {
                    console.log("Processing row:", index, row);

                    var child_row = frm.add_child("credit_list");
                    if (child_row) {
                        frappe.model.set_value(child_row.doctype, child_row.name, 'doc_number', row.docnumber);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'year', row.year_ass);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'month', getMonthName(row.zmonth));
                        frappe.model.set_value(child_row.doctype, child_row.name, 'receipt_date', row.receipt_date);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'fees_amount', row.amount);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'doc_type', row.receipt_date);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'book_number', row.name);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'receipt_number', row.receipt_no);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'total_amount', row.amount);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'remark', row.remark);
                        frappe.model.set_value(child_row.doctype, child_row.name, 'door_to_door_id', row.d2did);
                    } else {
                        console.error("Failed to add child row for index:", index);
                    }
                });

                frm.refresh_field("credit_list");
                console.log("UI refreshed with new data. Total rows added:", frm.doc.credit_list.length);
            } else {
                console.log("No data received.");
            }
        }
    });
}



frappe.ui.form.on('Add Credit Modification List', {
    total_amount: function (frm, cdt, cdn) {
        var row = frappe.get_doc(cdt, cdn);
        if (row.total_amount && row.total_amount.toString().length > 16) {
            row.total_amount = 0;
            frappe.msgprint(__('Invalid Total Amount'));
        }
    },
    fees_amount: function (frm, cdt, cdn) {
        var row = frappe.get_doc(cdt, cdn);
        if (row.fees_amount && row.fees_amount.toString().length > 16) {
            row.fees_amount = 0;
            frappe.msgprint(__('Invalid Fees Amount'));
        }
        row.total_amount = (row.fees_amount || 0) + (row.penalty || 0);
        frm.refresh();
    },

   
    
});



// The processEntriesSequentially function processes a list of 
// entries one by one. It inserts each entry into the database 
//  After each successful insertion, 
// it updates related records and recursively processes the next 
// entry until all entries are handled, ensuring sequential execution.
// This will solve the issue of race condition where our backend function 
// was not able to process credit records and update the balance_credit field correct

function processEntriesSequentially(entries) {
    let messages = [];
    let successCount = 0; 
    let failureCount = 0;
    function processNextEntry() {
        if (entries.length === 0) {
            // All entries have been processed
            let summaryMessage = `Payment records for  ${successCount} entries successfully processed and ${failureCount} entries failed.`;
            if (messages.length > 0) {
                const allMessages = messages.join('<br>'); 
                showCustomModal(__('Summary'), summaryMessage + '<br>' + allMessages); 
            } else {
                showCustomModal(__('Success'), summaryMessage); 
            }
            return;
        }


        // Get the next entry from the queue
        let entry = entries.shift();

        
        frappe.call({
            method: "frappe.client.insert",
            args: {
                doc: entry
            },
            callback: function(r) {
                if (r.exc) {
                    frappe.msgprint(__('There was an error in saving the data'));
                    failureCount++;
                } else {
                    frappe.call({
                        method: 'door_to_door.utils.credit.fix_credit_record_after_insert',
                        args: {
                            d2did: entry.d2did
                        },
                        callback: function(r) {
                            // Check if the response is valid
                            if (r && r.message) {
                                
                                successCount++; // Store a single success message for this entry and increment success count
                            } else {
                               
                                failureCount++;  // Log unexpected response structure and increment failure count
                            }

                            // Process the next entry in the queue
                            processNextEntry();
                        }
                    });
                }
            }
        });
    }

    // Start processing the queue
    processNextEntry();
}



function showCustomModal(title, message) {
    // Ensure message is a string
    if (typeof message !== 'string') {
        message = JSON.stringify(message); 
    }

    // dialog
    let customDialog = new frappe.ui.Dialog({
        title: title,
        fields: [{
            fieldname: 'message',
            fieldtype: 'HTML',
            options: `
                <div style="text-align: center; font-size: 21px; margin-bottom: 20px;">
                    ${message}
                </div>
                <div style="display: flex; justify-content: center; margin-top: 20px;">
                    <button class="btn btn-primary" id="homeButton" style="width: 177px; height: 40px;">Home</button>
                </div>
            `
        }]
    });

    // Hide  close button
    customDialog.get_close_btn().hide();

    customDialog.$wrapper.css({
        width: '600px',
        height: '300px',
        borderRadius: '16px',
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        overflow: 'hidden'
    });

    // Show the dialog
    customDialog.show();

    const redirectTimeout = setTimeout(() => {
        window.location.href = '/app/d2d'; 
    }, 3000);

    customDialog.$wrapper.find('#homeButton').on('click', function() {
        clearTimeout(redirectTimeout); 
       window.location.href = '/app/d2d';
    });

    // Prevent closing the dialog when clicking outside
    customDialog.$wrapper.on('click', function(event) {
        event.stopPropagation();
    });
}


