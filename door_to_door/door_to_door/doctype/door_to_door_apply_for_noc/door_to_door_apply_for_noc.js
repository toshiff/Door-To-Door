// Copyright (c) 2024, srit and contributors
// For license information, please see license.txt

// This script manages the behavior of the "Door to Door Apply for NOC" form in Frappe.
frappe.ui.form.on("Door to Door Apply for NOC", {


    refresh(frm) {
        frm.disable_save()
	},
    
    
	onload(frm) {
         
         frappe.call({
            method: 'door_to_door.door_to_door.doctype.door_to_door_apply_for_noc.door_to_door_apply_for_noc.get_user_roles',
            args: {},
            callback: function(response) {
                const roles = response.message; // Get the list of roles for the current user
                
               
                if (roles.includes('Administrator')) {
                    frm.set_value('applied_by', 'ULB');
                    
                    frm.set_df_property('applied_by', 'read_only', 1);
                } else {
                    frm.set_df_property('applied_by', 'read_only', 0);
                }
            }
        });
        
        // Toggle the display of the 'preview_button' based on the terms and conditions checkbox
        frm.toggle_display('preview_button', frm.doc.t_and_c);
        
        var door_to_door_id = "";
        
        if (frm.doc.door_to_door_id){
            door_to_door_id = frm.doc.door_to_door_id;
        }
        
        frappe.call({
            method: "door_to_door.door_to_door.doctype.door_to_door_apply_for_noc.door_to_door_apply_for_noc.get_demand_master_data",
            args: {
                d2d_id: door_to_door_id,
            },
            callback: function(r) {
                // console.log("Demand Master Data Response:", r.message)

                if (r.message) {
                    frm.set_value('fees', r.message.balance_fees);
                    frm.set_value('arrear', r.message.balance_arrear);

                    


                }
            }
        });
        

        frappe.call({
            method: "door_to_door.door_to_door.doctype.door_to_door_apply_for_noc.door_to_door_apply_for_noc.applicant_details",
            args: {
                door_to_door_id: door_to_door_id,
            },
            callback: function(r) {
                console.log(r.message)
                if (!r.message || !r.message[0]) {
                    frappe.msgprint({
                        title: __('No Data Found'),
                        message: __('No applicant details found for the given Door To Door ID.'),
                        indicator: 'red'
                    });
                    return;
                }
        
                // Helper function to set field value or "No data found"
                function set_field_value(fieldname, value) {
                    frm.set_value(fieldname, value || __('No data found'));
                }
                
                // Set the values for multiple fields based on the response from the server
                set_field_value('ulb1', r.message[0].address_details.ulb_code);
                set_field_value('door_to_door_id', r.message[0].d2d_id);
                set_field_value('old_door_to_door_id_1', r.message[0].old_door_to_door_id);
                set_field_value('property_id_1', r.message[0].property_id);
                set_field_value('old_property_id_1', r.message[0].old_property_id);
                set_field_value('consumer_name', r.message[0].details_of_applicant.owner_name);
                set_field_value('ward1', r.message[0].address_details.connection_address.ward);
                set_field_value('zone1', r.message[0].address_details.connection_address.zone);
                set_field_value('colony1', r.message[0].address_details.connection_address.colony);
                set_field_value('address1', r.message[0].address_details.connection_address.house_number);
                set_field_value('property_type', r.message[0].property_type);
                set_field_value('connection_type', r.message[0].connection_type);
                set_field_value('email_id', r.message[0].details_of_applicant.email);
                set_field_value('samagra_id_1', maskSensitiveData(r.message[0]['samagra_id']));
                set_field_value('mobile_number_1', r.message[0].details_of_applicant.mobile);
                set_field_value('aadhar_number', maskSensitiveData(r.message[0].details_of_applicant.aadhar_no));
                set_field_value('usage_factor', r.message[0].usage_factor);
                set_field_value('total_dues',r.message[1].total_amount);
                set_field_value('fees',r.message[1].balance_fees);
                set_field_value('arrear',r.message[1].balance_arrear);

               
                
                
        
                // cash_desk_day_closed(frm)
                frm.docfield.tab.set_active('details_of_applicant_tab');
            }
        });
    },
    cash: function(frm) {
        if (frm.doc.cash) {
            frm.set_value('cheque', 0);
            frm.set_value('pos', 0);
            frm.set_value('upi', 0);
            handlePaymentMethodChange(frm, 'cash');
        }
    },
    // cheque: function(frm) {
    //     if (frm.doc.cheque) {
    //         frm.set_value('cash', 0);
    //         frm.set_value('pos', 0);
    //         frm.set_value('upi', 0);
    //         handlePaymentMethodChange(frm, 'cheque');
    //     }
    // },
    pos: function(frm) {
        if (frm.doc.pos) {
            frm.set_value('cash', 0);
            frm.set_value('cheque', 0);
            frm.set_value('upi', 0);
            handlePaymentMethodChange(frm, 'pos');
        }
    },
    upi: function(frm) {
        if (frm.doc.upi) {
            frm.set_value('cash', 0);
            frm.set_value('cheque', 0);
            frm.set_value('pos', 0);
            handlePaymentMethodChange(frm, 'upi');
        }   
    },

    // Trigger when the 'Terms and Conditions' checkbox is toggled
  // Trigger when the 'Terms and Conditions' checkbox is toggled
  t_and_c(frm) {
        
    const checkbox = document.querySelector('input[data-fieldname="t_and_c"]');
    const buttonContainer = document.getElementById('custom-button-container');

    if (checkbox.checked) {
        if (!buttonContainer) {

            const newButtonContainer = document.createElement('div');
            newButtonContainer.id = 'custom-button-container';

            const checkboxGroup = document.querySelector('.form-group[data-fieldname="t_and_c"]');
            checkboxGroup.after(newButtonContainer);
            const button = document.createElement('button');
            button.id = 'custom-button';

            button.className = 'btn btn-primary btn-md';

            button.textContent = 'Preview';
            $(button).css({
                'width': '140px',          
                'height': '40px',           
                'position': 'absolute',   
                'right': '0px',         
                'top': '0px',              

            });

            button.onclick = function() {
                preview_button(frm);
            };


            newButtonContainer.appendChild(button);
        } else {
            
            buttonContainer.style.display = 'block'; 
        }
    } else {
        console.log('Terms and Conditions not agreed. Hiding the button...');

        if (buttonContainer) {
            buttonContainer.style.display = 'none'; 
        }
    }
    },

});




// Function to handle confirmation of payment and NOC creation
function confirmPaymentAndCreateNOC(frm) {
    let dialog = new frappe.ui.Dialog({
        fields: [{
            fieldname: 'confirmation_message',
            fieldtype: 'HTML',
            options: `
                <div style="text-align: center; font-size: 21px;color: var(--primary); margin-bottom: 20px;">
                   Do you wish to confirm the payment and creation of NOC?
                </div>
            `
        }]
    });

    const customButtonsHTML = `
        <div style="display: flex; justify-content: center; gap: 20px; margin-top: 20px;">
            <button class="btn btn-secondary btn-no" style="width: 177px; height: 40px;">No</button>
            <button class="btn btn-primary btn-yes" style="width: 177px; height: 40px;">Yes</button>
        </div>
    `;
    dialog.$wrapper.find('.modal-body').append(customButtonsHTML);

    dialog.$wrapper.find('.btn-no').on('click', () => {
        dialog.hide();
    });

    dialog.$wrapper.find('.btn-yes').on('click', () => {
        dialog.hide();
        let noc_number;

        // First create NOC entry
        frm.call("submit_form")
            .then((r) => {
                if (r.message) {
                    console.log("NOC Creation Response:", r.message);
                    noc_number = r.message.name;  // Store NOC number
                }
                    // Now create payment entry with NOC number
                    return frappe.call({
                        method: "door_to_door.door_to_door.doctype.door_to_door_apply_for_noc.door_to_door_apply_for_noc.save_payment_entry",
                        args: { 
                            doc: {
                                ...frm.doc,
                                noc_number: noc_number  // Add NOC number to the doc
                            }
                        }
                    });
                })
                .then((paymentResponse) => {
                                    
                    frappe.call({   
                        method: 'door_to_door.utils.jobs.fixscreen_run_settlement', // Python method path
                        args: { doc: frm.doc.door_to_door_id},
                        callback: function(r) {
                            if (r.message) {
                                console.log("r.message NOC:", r.message);
                        }
                    }
                });
                
                handlePaymentResponse(paymentResponse, noc_number, frm);
            })
            .catch((error) => {
                console.error("Error during submission:", error);
                frappe.msgprint({
                    title: __('Error'),
                    message: __('An error occurred during submission. Please try again.'),
                    indicator: 'red'
                });
            });
    });

    dialog.show();
}

// Function to handle payment response and show the appropriate dialog
function handlePaymentResponse(paymentResponse, noc_number, frm) {
    if (paymentResponse && paymentResponse.message) {
        console.log("Payment Response:", paymentResponse.message);

        if (frm.doc.total_dues > 0) {
            // Show combined success dialog with receipt options
            let successDialog = new frappe.ui.Dialog({
                fields: [{
                    fieldname: 'success_message',
                    fieldtype: 'HTML',
                    options: `
                        <div style="text-align: center; font-size: 21px; margin-bottom: 20px; color: var(--primary);">
                            NOC Application Created Successfully!<br>
                            Your NOC Number is: ${noc_number}<br><br>
                            Payment Successful!<br>
                            Download payment receipt.
                        </div>
                        <div style="display: flex; justify-content: center; gap: 20px; margin-top: 20px;">
                            <button class="btn btn-primary" id="download-receipt-eng" style="width: 177px; height: 40px;">Receipt in English</button>
                            <button class="btn btn-primary" id="download-receipt-hindi" style="width: 177px; height: 40px;">Receipt in Hindi</button>
                        </div>
                        <div style="display: flex; justify-content: center; margin-top: 20px;">
                            <button class="btn btn-secondary" id="go-home" style="width: 177px; height: 40px;">Go to Home</button>
                        </div>
                    `
                }]
            });

            successDialog.get_close_btn().hide();

            successDialog.$wrapper.css({
                width: '600px',
                height: '450px',
                borderRadius: '16px',
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                overflow: 'hidden'
            });

            successDialog.$wrapper.find('.modal-body').css({
                padding: '30px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center'
            });

            successDialog.show();

            setTimeout(() => {
                successDialog.$wrapper.find('#download-receipt-eng').on('click', function() {
                    console.log("Download English Receipt clicked");
                    generate_receipt(frm, 'en',noc_number);
                });

                successDialog.$wrapper.find('#download-receipt-hindi').on('click', function() {
                    console.log("Download Hindi Receipt clicked");
                    generate_receipt(frm, 'hi',noc_number);
                });

                successDialog.$wrapper.find('#go-home').on('click', function() {
                    window.location.href = "/app/d2d";
                });
            }, 100);
        }
         else {
            // If total dues are 0, show a simple success dialog with the NOC number and "Go to Home" button
            let goHomeDialog = new frappe.ui.Dialog({
                fields: [{
                    fieldname: 'go_home_message',
                    fieldtype: 'HTML',
                    options: `
                        <div style="text-align: center; font-size: 21px; margin-bottom: 20px; color: var(--primary);">
                            NOC Application Created Successfully!<br>
                            Your NOC Number is: ${noc_number}<br><br>
                        </div>
                        <div style="display: flex; justify-content: center; margin-top: 20px;">
                            <button class="btn btn-secondary" id="go-home" style="width: 177px; height: 40px;">Go to Home</button>
                        </div>
                    `
                }]
            });

            goHomeDialog.get_close_btn().hide();

            goHomeDialog.$wrapper.css({
                width: '600px',
                height: '300px',
                borderRadius: '16px',
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                overflow: 'hidden'
            });

            goHomeDialog.$wrapper.find('.modal-body').css({
                padding: '30px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center'
            });

            goHomeDialog.show();

            goHomeDialog.$wrapper.find('#go-home').on('click', function() {
                window.location.href = "/app/d2d";
            });
        }
    }
}


// Prevent automatic save

frappe.ui.form.on('Door to Door Apply for NOC', {
    attach_recipts: function(frm) {
        frm.disable_save(); 
    
    }
});


function generate_receipt(frm, lang,noc_number, door_to_door_id) {
    frappe.call({
        method: "door_to_door.door_to_door.doctype.door_to_door_apply_for_noc.door_to_door_apply_for_noc.download_documents",
        args: {
            doc: frm.doc,
            lang: lang || null,
            noc_number:noc_number,
            door_to_door_id:frm.doc.door_to_door_id
        },
        callback: function(response) {
            if (response && response.message) {
                const content = response.message; 

                const printSettings = {
                    orientation: 'Portrait', 
                    report_name: `${noc_number}_Payment-Receipt.pdf`,
                };
                frappe.render_pdf(content, printSettings);
            } else {
                frappe.msgprint(__('Failed to generate receipt.'));
            }
        },
        error: function(error) {
            console.error("Error calling server method:", error);
            frappe.msgprint(__('Error generating receipt.'));
        }
    });
}


function handlePaymentMethodChange(frm, method) {
    const paymentMethods = ['cash', 'cheque', 'pos', 'upi'];
    paymentMethods.forEach(pm => {
        if (pm.toLowerCase() !== method.toLowerCase()) {
            frm.set_value(pm, 0);
        }
    });
    console.log("frm.doc :", frm.doc);
    
    if (frm.doc[method.toLowerCase()]) {
        frappe.call({
            method: "door_to_door.door_to_door.doctype.cash_desk.cash_desk.get_tax_code",
            args: {
                uld_name1: frm.doc.ulb1,
                payment_method: method  
            },
            freeze: true,
            callback: function(response) {
                console.log("response :", response);
                console.log("response message :", response.message);
                
                if (response.message && response.message.length > 0) {
                    const taxCode = response.message[0];
                    frm.set_value('tax_code', taxCode.tax_code);
                    frm.set_value('tax_name', taxCode.tax_code_description);
                }
            }
        });
    }
}



	
function cash_desk_day_closed(frm){
    
    frappe.call({
        method: "door_to_door.utils.common.is_day_closed",
        args: {
            ulb: frm.doc.ulb1,
        },
        callback: function(r) {
            if (r.message === 1)
                {
                    frappe.msgprint({
                        title: __('Warning'),
                        indicator: 'orange',
                        message: __('Day-end operations are completed. Please return on the next working day...')
                    });
                        frm.set_df_property('t_and_c', 'hidden', 1);
                }
            }
        })
    }

function preview_button(frm) {  
    if (!frm.doc.attach_recipts) {
        frappe.msgprint({
            title: __('Add Receipt'),
            message: __('Please attach a receipt before previewing.'),
            indicator: 'red'
                  });  
        return;
    }
	let payment_methods_selected = frm.doc.cash || frm.doc.cheque || frm.doc.upi || frm.doc.pos;
	if (!payment_methods_selected && frm.doc.total_dues>0) {
        frappe.msgprint({
            title: __('Payment Type'),
            message: __('Please select at least one payment method (Cash, Cheque, UPI, or POS).'),
            indicator: 'red'
                    });  
        return;
    }
    let d = new frappe.ui.Dialog({
        title: 'Enter details',
        fields: [
            {
                "fieldname": "ulb1",
                "fieldtype": "Data",
                "label": "ULB Code",
                "read_only": 1,
                "default": cur_frm.doc.ulb1
            },
            {
                "fieldname": "old_property_id_1",
                "fieldtype": "Data",
                "label": "Old Property ID",
                "read_only": 1,
                "default": cur_frm.doc.old_property_id_1
            },
            {
                "fieldname": "colony1",
                "fieldtype": "Data",
                "label": "Colony",
                "read_only": 1,
                "default": cur_frm.doc.colony1
            },
            {
                "fieldname": "usage_factor",
                "fieldtype": "Data",
                "label": "Usage Factor",
                "read_only": 1,
                "default": cur_frm.doc.usage_factor
            },
            {
                "fieldname": "aadhar_number" ,
                "fieldtype": "Data",
                "label": "Aadhar Number",
                "read_only": 1,
                "default": cur_frm.doc.aadhar_number
            },
            {
                "fieldname": "column_break_nlmc",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "door_to_door_id",
                "fieldtype": "Data",
                "label": "Door to Door ID",
                "read_only": 1,
                "default": cur_frm.doc.door_to_door_id
            },
            {
                "fieldname": "consumer_name",
                "fieldtype": "Data",
                "label": "Consumer Name",
                "read_only": 1,
                "default": cur_frm.doc.consumer_name
            },
            {
                "fieldname": "address1",
                "fieldtype": "Data",
                "label": "Address",
                "read_only": 1,
                "default": cur_frm.doc.address1
            },
            {
                "fieldname": "email_id",
                "fieldtype": "Data",
                "label": "Email ID",
                "read_only": 1,
                "default": cur_frm.doc.email_id
            },
            {
                "fieldname": "column_break_nlmc",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "old_door_to_door_id_1",
                "fieldtype": "Data",
                "label": "Old Door to Door ID",
                "read_only": 1,
                "default": cur_frm.doc.old_door_to_door_id_1
            },
            {
                "fieldname": "ward1",
                "fieldtype": "Data",
                "label": "Ward",
                "read_only": 1,
                "default": cur_frm.doc.ward1
            },
            {
                "fieldname": "property_type",
                "fieldtype": "Data",
                "label": "Property Type",
                "read_only": 1,
                "default": cur_frm.doc.property_type
            },
            {
                "fieldname": "samagra_id_1",
                "fieldtype": "Data",
                "label": "Samagra ID",
                "read_only": 1,
                "default": cur_frm.doc.samagra_id_1
            },
            {
                "fieldname": "column_break_nlmc",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "property_id_1",
                "fieldtype": "Data",
                "label": "Property ID",
                "read_only": 1,
                "default": cur_frm.doc.property_id_1
            },
            {
                "fieldname": "zone1",
                "fieldtype": "Data",
                "label": "Zone",
                "read_only": 1,
                "default": cur_frm.doc.zone1
            },
            {
                "fieldname": "connection_type",
                "fieldtype": "Data",
                "label": "Connection Type",
                "read_only": 1,
                "default": cur_frm.doc.connection_type
            },
            {
                "fieldname": "mobile_number_1",
                "fieldtype": "Data",
                "label": "Mobile Number",
                "read_only": 1,
                "default": cur_frm.doc.mobile_number_1
            },
            {
                "fieldname": "dues_details_section",
                "fieldtype": "Section Break",
                "label": "Dues Details"
            },
            {
                "fieldname": "total_dues",
                "fieldtype": "Data",
                "label": "Total Dues",
                "read_only": 1,
                "default": cur_frm.doc.total_dues
            },
            {
                "fieldname": "column_break_dxpj",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "attachments_section",
                "fieldtype": "Section Break",
                "label": "Attachment"
            },
            {
                "fieldname": "attach_recipts",
                "fieldtype": "Attach",
                "label": "Attach Receipt",
                "default": cur_frm.doc.attach_recipts
            },
            {
                "fieldname": "column_break_5dfa",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "description",
                "fieldtype": "Data",
                "label": "Description",
                "default": cur_frm.doc.description
            },
            {
                "fieldname": "column_break_jlnh",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "other",
                "fieldtype": "Attach",
                "label": "Other",
                "default": cur_frm.doc.other
            },
            {
                "fieldname": "column_break_jlnh",
                "fieldtype": "Column Break"
            },
            {
                "fieldname": "description1",
                "fieldtype": "Data",
                "label": "Description",
                "default": cur_frm.doc.description1
            },
            {
                "fieldname": "section_break_sqvq",
                "fieldtype": "Section Break"
            },
        ],
        size: 'extra-large', 
        primary_action_label: 'Submit',
        primary_action() {
            confirmPaymentAndCreateNOC(frm);
            d.hide();  
        }
    });
    d.show();
}   

const maskSensitiveData = (value) => {
	if (!value) return ''; // Handle empty values
	const maskedLength = value.length - 4;
	return '*'.repeat(maskedLength) + value.slice(-4);
};