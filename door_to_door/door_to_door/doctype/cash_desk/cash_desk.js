// Copyright (c) 2024, srit and contributors
// For license information, please see license.txt
 
let global_samgara_id = "";
let global_aadhar_number="";
frappe.ui.form.on("Cash Desk", {
 
    refresh: function (frm) {
        frm.disable_save();
        button_html_fields(frm);
        frm.page.set_indicator(__(""), "");
        add_download_receipt_buttons(frm);
        add_pay_button(frm);
  
        frappe.call({
            method: "door_to_door.controllers.queries.track_incomplete_d2d_connection",
            args: {
                d2d_id: frm.doc.d2d_id  // Replace with actual D2D ID
            },
            callback: function(response) {
                if (response.message.status === "incomplete") {
                    console.log("Incomplete profile fields:", response.message.missing_fields);
                } else {
                    console.log(response.message.message);
                }
            }
        });
        
 
        if (frm.is_new()) {
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#download-receipt-eng').hide();
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#download-receipt-hindi').hide();
        }
        
        if (!frm.is_new()) {
            
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#pay').hide();
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#download-receipt-eng').show();
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#download-receipt-hindi').show();
            
            frm.set_df_property('fees_amount', 'read_only', 1);
            frm.set_df_property('arrear_fees', 'read_only', 1);
            frm.set_df_property('advance', 'read_only', 1);
            frm.set_df_property('cash', 'read_only', 1);
            frm.set_df_property('cheque', 'read_only', 1);
            frm.set_df_property('pos', 'read_only', 1);
            frm.set_df_property('upi', 'read_only', 1);
            frm.set_df_property('cdate', 'read_only', 1);
            frm.set_df_property('cnumber', 'read_only', 1);
            frm.set_df_property('account_holder_name', 'read_only', 1);
            frm.set_df_property('bank_name', 'read_only', 1);
            frm.set_df_property('pos_reference_number', 'read_only', 1);
            frm.set_df_property('bank_name_pos', 'read_only', 1);
            frm.set_df_property('transcation_date', 'read_only', 1);
            frm.set_df_property('last_4_digits_of_card', 'read_only', 1);
            frm.set_df_property('payment_id', 'read_only', 1);
            frm.set_df_property('payment_url', 'read_only', 1);
        }
 
          // Apply the flexbox styles directly to the .control-input container
        $('.control-input')
        .filter(function() {
            // Ensure that this is the container for the update button
            return $(this).find('button[data-fieldname="update"]').length > 0;
        })
        .css({
            'display': 'flex',
            'justify-content': 'end',
            'margin-right': '40px'
        });
 
        // Target the button inside the .control-input and apply the necessary styles
        frm.fields_dict.update.$input
        .addClass('btn btn-primary btn-md')  // Add button classes
        .removeClass('btn-xs btn-default')  // Remove unwanted button classes
        .css({
            'width': '140px',
            'height': '40px'
        });
 
 
        frm.$wrapper.find('.help-box.small.text-muted')
            .removeClass('help-box small text-muted')
            .css({
                'color': '#0064DA',
                'font-size': '12px',
                'float':'right',
                'margin-right': '20px'
            });
    },
 
    onload: function(frm) {
        var d2d_id = frm.doc.d2d_id || "";
 
        
 
        if (d2d_id) {
            frm.call({
                method: "get_connection_details",
                doc: frm.doc,
                freeze: true,
                freeze_message: "Loading Demand Data...",
                callback: function(r) {
                    if (!r.message || !r.message[0]) {
                        frappe.msgprint({
                            title: __('No Data Found'),
                            message: __('No applicant details found for the given Door To Door ID.'),
                            indicator: 'red'
                        });
                        return;
                    }
                    global_samgara_id = r.message[0]['samgara_id'];
                    global_aadhar_number = r.message[0]['aadhar_number'];
                    // Helper function to set field value or "No data found"
                    function set_field_value(fieldname, value) {
                        if (value === undefined || value === null) {
                            frm.set_value(fieldname, ('No data found'));
                        } else {
                            frm.set_value(fieldname, value);
                        }
                    }
 
                    set_field_value('d2d_id', r.message[0]['d2d_id']);
                    set_field_value('uld_name1', r.message[0]['uld_name1']);
                    set_field_value('old_door_to_door_id1', r.message[0]['old_door_to_door_id1']);
                    set_field_value('consumer_name1', r.message[0]['consumer_name1']);
                    set_field_value('ward1', r.message[0]['ward1']);
                    set_field_value('zone1', r.message[0]['zone1']);
                    set_field_value('colony1', r.message[0]['colony1']);
                    set_field_value('samgara_id', maskSensitiveData(r.message[0]['samgara_id']));
                    set_field_value('mobile_number1', r.message[0]['mobile_number1']);
                    // set_field_value('water_id', r.message[0]['water_id']);
                    set_field_value('old_property_id1', r.message[0]['old_property_id1']);
                    set_field_value('email', r.message[0]['email']);
                    set_field_value('property_id1', r.message[0]['property_id1']);
                    set_field_value('connection_type', r.message[0]['connection_type']);
                    set_field_value('aadhar_number', maskSensitiveData(r.message[0]['aadhar_number']));
                    set_field_value('gst_number', r.message[0]['gst_number']);
                    set_field_value('usage_factor', r.message[0]['usage_factor']);
                    set_field_value('usage_sub_type', r.message[0]['usage_sub_type']);
                    set_field_value('address1', r.message[0]['address1']);
 
                    // console.log("Demand Master Data:", r.message[0]['demand_master_data']);
                    if (r.message[0]['demand_master_data']) {
                        const totalBalanceFees = r.message[0]['demand_master_data']['total_balance_fees'] || 0;
                        set_field_value('fees_amount_view', totalBalanceFees);
                        // set_field_value('penalty_view', r.message[0]['demand_master_data']['total_balance_penalty']);
                        set_field_value('arrear_fees_view', r.message[0]['demand_master_data']['total_arrear_fees']);
                        set_field_value('total_payment', r.message[0]['demand_master_data']['total_balance']);
                        set_field_value('advance_amount', r.message[0]['advance_balance_credit']['advance_balance_credit']);
                    }
                    cash_desk_day_closed(frm)
                }
            });
        }
    },
 
    amount: function(frm) {
        amount_validation(frm);
        calc_advance(frm);
    },
 
    cash: function(frm) {
        if (frm.doc.cash) {
            frm.set_value('cheque', 0);
            frm.set_value('pos', 0);
            frm.set_value('upi', 0);
            handlePaymentMethodChange(frm, 'cash');
        }
    },
 
    cheque: function(frm) {
        if (frm.doc.cheque) {
            frm.set_value('cash', 0);
            frm.set_value('pos', 0);
            frm.set_value('upi', 0);
            handlePaymentMethodChange(frm, 'cheque');
        }
    },
 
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

    cnumber: function(frm) {
        cheque_validation(frm);
    },

    account_holder_name: function(frm) {
        account_holder_name_validation(frm);
    },
    update : function(frm) {
        frappe.call({
            method: "update_d2d_connection_data",
            doc: frm.doc,
            freeze: true,
            freeze_message: __("Fetching modification data..."),
            callback: function(r){
                console.log("r :", r);
                frappe.msgprint({
                    title: __('Update'),
                    message: __('User information update successfully'),
                    indicator: 'green'
                });
                frm.refresh_fields()
            }
        })
    }
});

const maskSensitiveData = (value) => {
    if (!value) return ''; // Handle empty values
    const maskedLength = value.length - 4;
    return '*'.repeat(maskedLength) + value.slice(-4);
};
 
function handlePaymentMethodChange(frm, method) {
    const paymentMethods = ['cash', 'cheque', 'pos', 'upi'];
    paymentMethods.forEach(pm => {
        if (pm.toLowerCase() !== method.toLowerCase()) {
            frm.set_value(pm, 0);
        }
    });
 
    if (frm.doc[method.toLowerCase()]) {
        frappe.call({
            method: "door_to_door.door_to_door.doctype.cash_desk.cash_desk.get_tax_code",
            args: {
                uld_name1: frm.doc.uld_name1,
                payment_method: method  
            },
            freeze: true,
            callback: function(response) {
                if (response.message && response.message.length > 0) {
                    const taxCode = response.message[0];
                    frm.set_value('tax_code', taxCode.tax_code);
                    frm.set_value('tax_name', taxCode.tax_code_description);
                }
            }
        });
    }
}

function account_holder_name_validation(frm) {
    const original_account_holder_name = frm.doc.account_holder_name || '';
    
    // Remove non-alphabetic characters
    const cleaned_account_holder_name = original_account_holder_name.replace(/[^a-zA-Z]/g, '');

    if (cleaned_account_holder_name !== original_account_holder_name) {
        frappe.msgprint({
            title: __('Invalid Account Holder Name'),
            message: __('Account holder name must contain only alphabetic characters.'),
            indicator: 'red'
        });
    }

    frm.set_value('account_holder_name', cleaned_account_holder_name);
}

function cheque_validation(frm) {
    let cnumber = frm.doc.cnumber || '';

    // Remove special characters and keep only digits
    cnumber = cnumber.replace(/[^0-9]/g, '');

    frm.set_value('cnumber', cnumber);

    // Validate the length of the cheque number
    if (cnumber.length < 6) {
        frappe.msgprint({
            title: __('Invalid Cheque Number'),
            message: __('Cheque number must be 6 digits long.'),
            indicator: 'red'
        });
        return;
        
    }

    if (cnumber.length >= 8) {
        frappe.msgprint({
            title: __('Invalid Cheque Number'),
            message: __('Cheque number cannot be greater than 8 digits.'),
            indicator: 'red'
        });
       
        return; 
    }

    if (cnumber % 1 !== 0) {
        frappe.msgprint({
            title: __('Invalid Cheque Number'),
            message: __('Cheque number cannot be a decimal value.'),
            indicator: 'red'
        });
        frm.set_value('cnumber', '');
        return; 
    }
}

function amount_validation(frm) {
    const total_payment = frm.doc.total_payment || 0;
    const amount = frm.doc.amount || 0;
 
    if (amount < 0) {
        frappe.msgprint({
            title: __('Invalid Amount'),
            message: __('Amount cannot be negative.'),
            indicator: 'red'
        });
        frm.set_value('amount', 0);
        return;
    }
 
    // Check if the amount is a decimal
    if (amount % 1 !== 0) {
        // If it's a decimal, round it down to the nearest integer
        const roundedAmount = Math.floor(amount);
        frappe.msgprint({
            title: __('Invalid Amount'),
            message: __('Amount cannot be a decimal value. It has been rounded down to: ') + roundedAmount,
            indicator: 'red'
        });
        frm.set_value('amount', roundedAmount);
        return;
    }
 
    if (amount < total_payment) {
        frm.set_value('partial_payment', 1);
    } else {
        frm.set_value('partial_payment', 0);
    }
}
 
function calc_advance(frm) {
    const amount = frm.doc.amount || 0;
    const total_payment = frm.doc.total_payment || 0;
 
    if (amount > total_payment) {
        frm.set_value('advance', amount - total_payment);
    } else {
        frm.set_value('advance', 0);
    }
 
    if (amount > total_payment) {
        frm.set_value('advance_payment', 1);
    } else {
        frm.set_value('advance_payment', 0);
    }
}
 
function button_html_fields(frm) {
    // Check if the buttons have already been added
    if (frm.fields_dict.buttons.$wrapper.find('.custom-btn').length === 0) {
        // Define button configurations for receipt buttons
        const buttons = [
            // {
            //     label: '<img src="/assets/door_to_door/images/Vector.svg" style="width: 14px; height: 14px; margin-right: 5px;"> Check Monthwise Ledger',
            //     class: 'monthwise-ledger-btn',
            //     action: () => check_monthwise_ledger(frm)
            // },
            {
                label: '<img src="/assets/door_to_door/images/Vector.svg" style="width: 14px; height: 14px; margin-right: 5px;"> Check Yearwise Ledger',
                class: 'yearwise-ledger-btn',
                action: () => check_yearwise_ledger(frm)
            },
            {
                label: '<img src="/assets/door_to_door/images/Vector.svg" style="width: 14px; height: 14px; margin-right: 5px;"> Duplicate Receipt',
                class: 'duplicate-receipt-btn',
                action: () => generate_receipt(frm, 'en')
            },
            {
                label: '<img src="/assets/door_to_door/images/Vector.svg" style="width: 14px; height: 14px; margin-right: 5px;"> Bill Hindi/English',
                class: 'bill-hindi-english-btn',
                action: () => generate_receipt(frm, 'hi')
            }
        ];
        
        // Create the buttons container with Flexbox styling
        let buttons_html = `<div style="display: flex; justify-content: flex-end; width: 100%; gap: 10px; padding-right: 0;">`;
 
        // Generate each button's HTML and add event listeners
        buttons.forEach(btn => {
            buttons_html += `
                <button type="button" class="btn ${btn.class} custom-btn" style="
                    width: 215px;
                    padding: 5px;
                    height: 34px;
                    border-radius: 12px;
                    background-color: transparent;
                    color: var(--primary);
                    border: 1px solid var(--primary);
                    text-align: center;
                    white-space: nowrap;
                ">${btn.label}</button>
            `;
        });
 
        buttons_html += `</div>`;
 
        // Append the buttons to the wrapper
        frm.fields_dict.buttons.$wrapper.append(buttons_html);
 
        // Attach event listeners for each button action
        buttons.forEach(btn => {
            frm.fields_dict.buttons.$wrapper.find(`.${btn.class}`).on('click', btn.action);
        });
    }
}
// Function to add the "Pay" button
function add_pay_button(frm) {
    if (frm.fields_dict.bottom_buttons_section) {
        if (!$(frm.fields_dict.bottom_buttons_section.wrapper).find('#pay').length) {
            const pay_button_html = `
               <div id="pay-container" style="display: flex; justify-content: flex-end; width: 100%;">
                    <button class="btn btn-primary" id="pay" style="width: 177px; height: 40px; margin-top: 10px;">
                        Pay
                    </button>
                </div>
            `;
 
            // Append the button to the section's wrapper
            $(frm.fields_dict.bottom_buttons_section.wrapper).append(pay_button_html);
 
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#pay').on('click', function () {
                pay(frm);
            });
        }
    } else {
        console.warn("Field 'bottom_buttons_section' does not exist in the form.");
    }
}
 
// Function to add the "Download Receipt" buttons
function add_download_receipt_buttons(frm) {
    // Check if the bottom_buttons_section exists
    if (frm.fields_dict.bottom_buttons_section) {
        if (!$(frm.fields_dict.bottom_buttons_section.wrapper).find('#receipt-buttons').length) {
            const receipt_buttons_html = `
                <div id="receipt-buttons" style="display: flex; gap: 10px; margin-top: 10px; position: relative; left: 100%; transform: translateX(-100%);">
                    <button class="btn btn-primary" id="download-receipt-eng" style="width: 177px; height: 40px;">Receipt in English</button>
                    <button class="btn btn-primary" id="download-receipt-hindi" style="width: 177px; height: 40px;">Receipt in Hindi</button>
                </div>
            `;
 
            // Append the buttons to the section's wrapper
            $(frm.fields_dict.bottom_buttons_section.wrapper).append(receipt_buttons_html);
 
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#download-receipt-eng').on('click', function () {
                generate_receipt(frm, 'en'); // Call the function to generate the English receipt
            });
 
            $(frm.fields_dict.bottom_buttons_section.wrapper).find('#download-receipt-hindi').on('click', function () {
                generate_receipt(frm, 'hi'); // Call the function to generate the Hindi receipt
            });
        }
    } else {
        console.warn("Field 'bottom_buttons_section' does not exist in the form.");
    }
}
 
let isSubmitting = false; // Flag to prevent multiple submissions
 
function pay(frm) {
    if (isSubmitting) {
        return; // Prevent multiple submissions
    }
    isSubmitting = true; // Set flag to true
 
    let payment_methods_selected = frm.doc.cash || frm.doc.cheque || frm.doc.upi || frm.doc.pos;
    let amount_entered = frm.doc.amount > 0;
 
    // Check for validation errors
    if (!payment_methods_selected && !amount_entered) {
        frappe.msgprint({
            title: __('Validation Error'),
            message: __('Please select at least one payment method and enter amount'),
            indicator: 'red'
        });
        isSubmitting = false; // Reset the flag
        return;
    } else if (!payment_methods_selected) {
        frappe.msgprint({
            title: __('Validation Error'),
            message: __('Please select at least one payment method (Cash, Cheque, UPI, or POS).'),
            indicator: 'red'
        });
        isSubmitting = false; // Reset the flag
        return;
    } else if (!amount_entered) {
        frappe.msgprint({
            title: __('Validation Error'),
            message: __('Please enter amount'),
            indicator: 'red'
        });
        isSubmitting = false; // Reset the flag
        return;
    }
 
    // Create a new dialog instance for confirmation
    let dialog = new frappe.ui.Dialog({
        fields: [
            {
                fieldname: 'confirmation_message',
                fieldtype: 'HTML',
                options: `
                    <div style="text-align: center; font-size: 21px;color: var(--primary); margin-bottom: 20px;">
                        Do you want to confirm payment?
                    </div>
                `,
            }
        ]
    });
 
    // Remove the header (title and close button)
    dialog.$wrapper.find('.modal-header').hide();
 
    // Remove the default action buttons in the footer
    dialog.$wrapper.find('.modal-footer').hide();
 
    // Add custom Yes and No buttons
    const customButtonsHTML = `
        <div style="display: flex; justify-content: center; gap: 20px; margin-top: 20px;">
            <button class="btn btn-secondary btn-no" style="width: 177px; height: 40px;">No</button>
            <button class="btn btn-primary btn-yes" style="width: 177px; height: 40px;">Yes</button>
        </div>
    `;
    dialog.$wrapper.find('.modal-body').append(customButtonsHTML);
 
    // Event handler for Yes button
    dialog.$wrapper.find('.btn-yes').on('click', () => {
        // Validate that remark is not empty
        if (!frm.doc.remark) {
            frappe.msgprint({
                title: __('Validation Error'),
                message: __('Remark is mandatory. Please fill it before proceeding.'),
                indicator: 'red'
            });
            dialog.hide();
            isSubmitting = false;
            return;
        }
        frm.doc.samgara_id=global_samgara_id
        frm.doc.aadhar_number=global_aadhar_number
        console.log("frm.doc :", frm.doc)
        frm.save().then(function () {
            console.log("Insie the save function..");
            
            // Hide the pay button
            $(frm.fields_dict.bottom_buttons_section.wrapper)
                .find('#pay')
                .hide();

            // Show the download receipt buttons
            $(frm.fields_dict.bottom_buttons_section.wrapper)
                .find('#receipt-buttons')
                .show();

    
 
        // Save the payment entry
 
        frappe.call({
            method: "door_to_door.door_to_door.doctype.cash_desk.cash_desk.save_payment_entry",
            args: { doc: frm.doc },
            callback: function (r) {
                if (r.message) {
                    let credit_master_id=r.message
                    // Show a custom dialog for successful payment
                    let successDialog = new frappe.ui.Dialog({
                        fields: [
                            {
                                fieldname: 'success_message',
                                fieldtype: 'HTML',
                                options: `
                                    <div style="text-align: center; font-size: 21px; margin-bottom: 20px;  color: var(--primary);">
                                        Payment Successful! Download payment receipt.
                                    </div>
                                    <div style="display: flex; justify-content: center; gap: 20px; margin-top: 20px;">
                                        <button class="btn btn-primary" id="download-receipt-eng" style="width: 177px; height: 40px;">Receipt in English</button>
                                        <button class="btn btn-primary" id="download-receipt-hindi" style="width: 177px; height: 40px;">Receipt in Hindi</button>
                                    </div>
                                    <div style="text-align: center; margin-top: 20px; display: flex; align-items: center; justify-content: center; gap: 8px;">
                                        <span style="
                                            font-family: Poppins;
                                            font-size: 14px;
                                            font-weight: 400;
                                            line-height: 18px;
                                            text-align: center;
                                            text-underline-position: from-font;
                                            text-decoration-skip-ink: none;">
                                            Send to
                                        </span>
                                        <img src="/assets/door_to_door/images/whatsapp_icon.svg" alt="whatsapp_icon" style="height: 31px; width: auto;">
                                        <img src="/assets/door_to_door/images/email_icon.svg" alt="email_icon" style="height: 31px; width: auto;">
                                        <img src="/assets/door_to_door/images/icon.svg" alt="icon" style="height: 31px; width: auto;">
                                    </div>
                                `
                            }
                        ]
                    });
 
                    successDialog.$wrapper.css({
                        width: '409px',
                        height: '288px',
                        borderRadius: '16px',
                        position: 'fixed',
                        top: '19%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        overflow: 'hidden'
                    });
 
                    successDialog.$wrapper.find('.modal-header').hide();
                    successDialog.show();
 
                    // Add functionality to download receipt in English
                    successDialog.$wrapper.find('#download-receipt-eng').on('click', () => {
                        generate_receipt(frm, 'en');
                    });
 
                    // Add functionality to download receipt in Hindi
                    successDialog.$wrapper.find('#download-receipt-hindi').on('click', () => {
                        generate_receipt(frm, 'hi');
                    });
                    frappe.call({   
                        method: 'door_to_door.utils.jobs.fixscreen_run_settlement', // Python method path
                        args: { doc: frm.doc.d2d_id},
                        callback: function(r) {
                            if (r.message) {
                                console.log("r.message :", r.message);
                                
                            }
                        }
                    });
 
                    // Update the UI after successful payment
                    // frm.dirty();
                //     frm.call({
                //         method: "door_to_door.door_to_door.doctype.cash_desk.cash_desk.convert_usage_factur_code_to_name",
                //         args: { doc: frm.doc },
                //         callback: function(r) {
                            
                //             frm.doc.usage_factor=r.message


                //     }
                // }) 
                     // Close successDialog on outside click
                     $(document).on('click', function closeSuccessDialog(e) {
                        const $modalContent = successDialog.$wrapper.find('.modal-content');
                        if (!$modalContent.is(e.target) && $modalContent.has(e.target).length === 0) {
                            successDialog.hide();
                            $(document).off('click', closeSuccessDialog);
                        }
                    });
                }
            }
        });
            }).catch(function (error) {
                console.error("Save failed: ", error);
        });
        dialog.hide();
        frm.set_df_property('amount', 'read_only', 1);
        
    });
 
    // Handle No button click
    dialog.$wrapper.find('.btn-no').on('click', () => {
        dialog.hide();
        isSubmitting = false; // Reset the flag if the user cancels
    });
 
    // Close dialog on outside click
    $(document).on('click', function closeDialog(e) {
        const $modalContent = dialog.$wrapper.find('.modal-content');
        if (!$modalContent.is(e.target) && $modalContent.has(e.target).length === 0) {
            dialog.hide();
            isSubmitting = false; // Reset the flag
        }
    });
 
    dialog.show(); // Show the confirmation dialog
}
 
 

 
function generate_receipt(frm, lang) {
    if (frm.is_dirty()) {
        frappe.msgprint(__("Please Pay to generate Receipt."));
        return
    }
    if(!lang){
        lang = null
    }
    
    frappe.call({
        method: "door_to_door.door_to_door.doctype.cash_desk.cash_desk.download_documents",
        args: {
            doc: frm.doc,
            lang: lang || null,
        },
        callback: function(response) {
            if (response && response.message) {
                const content = response.message; 

                const printSettings = {
                    orientation: 'Portrait', 
                    report_name: `${frm.doc.name}_Payment-Receipt.pdf`,
                };
                frappe.render_pdf(content, printSettings);
            } else {
                frappe.msgprint(__('Failed to generate receipt.'));
            }
        },
        error: function() {
            frappe.msgprint(__('There is some issue in generating receipt, please try again'));
        }
    });
}

// // Function to check monthwise ledger
// function check_monthwise_ledger(frm) {
//     // Implement the logic to check monthwise ledger
//     frappe.msgprint(__('Monthwise Ledger functionality is not yet implemented.'));
// }
 
// Function to check yearwise ledger
function check_yearwise_ledger(frm) {
    frappe.show_alert({
        message: __('Loading Yearwise Ledger...'),
        indicator: 'blue'
    });
 
    const d2d_id = frm.doc.d2d_id;
 
    if (d2d_id) {
        const downloadUrl = `/api/method/door_to_door.door_to_door.doctype.cash_desk.cash_desk.download_yearly_ledger?d2d_id=${encodeURIComponent(d2d_id)}`;
        
        window.location.href = downloadUrl;
    } else {
        frappe.msgprint(__('d2d_id is missing. Please ensure it is set before generating the yearwise ledger.'));
    }
}
 
 
function cash_desk_day_closed(frm){
    frappe.call({
        method: "door_to_door.utils.common.is_day_closed",
        args: {
            ulb: frm.doc.uld_name1,
        },
        callback: function(r) {
            if (r.message === 1)
                {
                    console.log("r.message :", r.message);
                    frappe.msgprint({
                        title: __('Warning'),
                        indicator: 'orange',
                        message: __('Day-end operations are completed. Please return on the next working day...')
                    });
                        $(frm.fields_dict.bottom_buttons_section.wrapper).find('#pay').hide();
                }
            }
        })
    }

