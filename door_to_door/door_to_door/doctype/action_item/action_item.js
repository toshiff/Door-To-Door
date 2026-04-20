const actionConfig = {
    approve: {
        title: 'Approve Document',
        successMessage: 'Your Application has been approved',
        attachmentRequired: true
    },
    return: {
        title: 'Return Document',
        successMessage: 'Your Application has been returned',
        attachmentRequired: true
    },
    reject: {
        title: 'Reject Document',
        successMessage: 'Your Application has been rejected',
        attachmentRequired: true
    }
};

frappe.ui.form.on("Action item", {

    onload: function(frm) {
        frm.disable_save();
    },

    refresh: function(frm) {
        frm.disable_save();

        if (!frm.doc.application_number) {
            return;
        }

        const canApprove = frm.doc.status === 'Document Verification' || 
                           frm.doc.status === 'Document Verified' || 
                           frm.doc.status === 'Document Verification Failed';
        const canReturn = frm.doc.status === 'Document Verified';
        const canReject = frm.doc.status === 'Document Verification' || 
                          frm.doc.status === 'Document Verified' || 
                          frm.doc.status === 'Document Verification Failed';

        

        // Style buttons
        cur_frm.$wrapper
            .find('button[data-fieldname="search"]')
            .addClass("btn-primary");
        cur_frm.$wrapper
            .find('button[data-fieldname="clear"]')
            .addClass("btn-danger");
    
      
        // Render HTML buttons conditionally
        var html_buttons = frm.get_field('action_html_buttons'); 
        if (html_buttons) {
            let buttonsHtml = '<div style="margin-top: 10px;">';

            if (canApprove) {
                buttonsHtml += `
                    <button id="approve_btn" style="margin-right: 10px; background-color: #164897; color: white; padding: 8px 30px; font-size: 16px; border-radius: 8px; border: none;">Approve</button>
                `;
            }

            if (canReturn) {
                buttonsHtml += `
                    <button id="return_btn" style="margin-right: 10px; border: 2px solid #32CD32; color: #32CD32; background-color: white; padding: 8px 30px; font-size: 16px; border-radius: 8px;">Return</button>
                `;
            }

            if (canReject) {
                buttonsHtml += `
                    <button id="reject_btn" style="border: 2px solid red; color: red; background-color: white; padding: 8px 30px; font-size: 16px; border-radius: 8px;">Reject</button>
                `;
            }

            buttonsHtml += '</div>';
            html_buttons.html(buttonsHtml);

           
            if (canApprove) $('#approve_btn').on('click', () => handleAction('approve', frm));
            if (canReturn) $('#return_btn').on('click', () => handleAction('return', frm));
            if (canReject) $('#reject_btn').on('click', () => handleAction('reject', frm));
        }

        frappe.call({
            method: "door_to_door.door_to_door.doctype.action_item.action_item.fetch_details_by_action_item_name",
            args: {
                action_item_name: frm.doc.name
            },
            callback: function(r) {
                if (r.message && r.message.success) {
                    if (!r.message.is_new_action && frm.doc.name !== r.message.doc.name) {
                        frappe.set_route('Form', 'Action item', r.message.doc.name);
                    }
                    generateTableHTML(frm);
                } else {
                    frappe.msgprint(__(r.message.message || "Error fetching details"));
                }
            }
        });
        
    
    }
});


// handle actions
function handleAction(actionType, frm) {
    const config = actionConfig[actionType];
    const button = $(`#${actionType}_btn`);
    
    button.prop('disabled', true);

    let d = new frappe.ui.Dialog({
        title: config.title,
        fields: [
            {
                label: 'Remarks',
                fieldname: 'remarks',
                fieldtype: 'Small Text',
                reqd: 1
            },
            {
                label: 'Attachment',
                fieldname: 'attachment',
                fieldtype: 'Attach',
                reqd: config.attachmentRequired,
                description: 'Supported Formats: .jpg, .png, .svg, .pdf | Max File Size: 10MB'
            }
        ],
        primary_action_label: 'Submit',
        primary_action(values) {
            frappe.call({
                method: "door_to_door.door_to_door.doctype.action_item.action_item.process_noc_action",
                args: {
                    action_type: actionType,
                    noc_application_id: frm.doc.application_number,
                    remarks: values.remarks,
                    attachment: values.attachment
                },
                freeze: true,
                callback: function(response) {
                    if (response.message && response.message.success) {
                        frappe.msgprint(__(config.successMessage));
                        if (response.message.new_state) {
                            frm.set_value('status', response.message.new_state);
                            frm.refresh_field('status');
                        }
                        // Refresh the history table after successful action
                        generateTableHTML(frm);
                        setTimeout(() => {
                            window.location.href = '/app/d2d';
                        }, 2000);
                    } else {
                        frappe.msgprint(__(`${actionType} failed: ${response.message.message}`));
                    }
                }
            }).always(() => {
                button.prop('disabled', false);
            });

            d.hide();
        }
    });

    d.show();
}
// Function to generate the HTML table
function generateTableHTML(frm) {
    function formatTime(dateTimeStr) {
        if (!dateTimeStr) return '';
        const date = new Date(dateTimeStr);
        return date.toLocaleTimeString('en-GB', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });
    }

    function formatDate(dateTimeStr) {
        if (!dateTimeStr) return '';
        const date = new Date(dateTimeStr);
        return date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
    }

    function getStatusColor(status) {
        const statusColors = {
            'Approved': '#28a745',
            'Rejected': '#dc3545',
            'Returned': '#ffc107',
            'Document Verification': '#17a2b8',
            'Document Verified': '#007bff'
        };
        return statusColors[status] || '#6c757d';
    }

    let html = `
        <div class="table-responsive" style="box-shadow: 0 0 20px rgba(0, 0, 0, 0.1); border-radius: 8px; overflow: hidden; margin: 20px 0;">
            <table class="table table-bordered table-hover">
                <thead>
                    <tr style="background-color: #eef2ff; color: #164897;">
                        <th style="padding: 12px 15px; text-align: left; font-weight: 500;">User</th>
                        <th style="padding: 12px 15px; text-align: left; font-weight: 500;">Remark</th>
                        <th style="padding: 12px 15px; text-align: left; font-weight: 500;">Date</th>
                        <th style="padding: 12px 15px; text-align: left; font-weight: 500;">Time</th>
                        <th style="padding: 12px 15px; text-align: left; font-weight: 500;">Status</th>
                        <th style="padding: 12px 15px; text-align: left; font-weight: 500;">Attachment</th>
                    </tr>
                </thead>
                <tbody>`;

    frappe.call({
        method: "door_to_door.door_to_door.doctype.action_item.action_item.get_action_history",
        args: {
            application_number: frm.doc.application_number
        },
        callback: function(r) {
            if (r.message) {
                r.message.forEach(action => {
                    html += `
                        <tr style="border-bottom: 1px solid #ddd;">
                            <td style="padding: 12px 15px;">${action.owner || ''}</td>
                            <td style="padding: 12px 15px;">${action.remark || ''}</td>
                            <td style="padding: 12px 15px;">${formatDate(action.creation)}</td>
                            <td style="padding: 12px 15px;">${formatTime(action.creation)}</td>
                            <td style="padding: 12px 15px;">
                                <span style="
                                    padding: 4px 8px;
                                    border-radius: 4px;
                                    font-size: 12px;
                                    background-color: ${getStatusColor(action.status)};
                                    color: white;">
                                    ${action.status || ''}
                                </span>
                            </td>
                            <td style="padding: 12px 15px;">
                                ${action.attachment ? 
                                    `<a href="${action.attachment}" target="_blank" style="color: #164897; text-decoration: none; font-weight: 500;">
                                        <i class="fa fa-file-o" style="margin-right: 5px;"></i>View
                                    </a>` : ''}
                            </td>
                        </tr>`;
                });
            }
            
            html += `</tbody></table></div>`;
            
            let workflow_history = frm.get_field('workflow_history_html');
            if (workflow_history) {
                workflow_history.html(html);
            }
        }
    });
}
     
