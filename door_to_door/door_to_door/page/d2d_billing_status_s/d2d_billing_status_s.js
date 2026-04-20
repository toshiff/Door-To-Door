frappe.pages['d2d_billing_status_s'].on_page_load = function(wrapper) {
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Billing Status',
        single_column: true
    });

    page.start = 0;
    page.clear_actions();
    page.clear_menu();
    page.clear_custom_actions();

    const nocPage = $('<div class="layout-main-section page-layout-main-section"></div>').appendTo(page.body);

    $('<h4 class="form-section-heading">Search Criteria</h4>').appendTo(nocPage);

    // ULB Filter
    const ulb_filter = [
        {fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true, placeholder: 'Autofill as per ULB', onchange: () => {
            const ulbValue = page.select_cityulb_name.get_value()
            show_month(ulbValue)}},
        {fieldname: 'billing_type', label: __("Billing Type"), fieldtype: 'Select', options: 'Flat',placeholder: 'Select'}, 
        { 
            fieldname: 'year', 
            label: __("Year"), 
            fieldtype: 'Link', 
            options: 'Fiscal Year', 
            reqd: true,
            placeholder: 'Select'  // Placeholder for Link field
        },
        { 
            fieldname: 'month', 
            label: __("Month"), 
            fieldtype: 'Select',    
            options: '\nJanuary\nFebruary\nMarch\nApril\nMay\nJune\nJuly\nAugust\nSeptember\nOctober\nNovember\nDecember', 
            hidden:1,
            placeholder: 'Select'  // Placeholder for Select field
        }
    ];
    frappe.require('/assets/door_to_door/js/common_filter.js', function() {
        frappe.d2d_commonFilters.set_default_ulb_based_on_user_permission(page);
    });
    const ulb_group = $('<div class="row"></div>').appendTo(nocPage);

    ulb_filter.forEach(filter => {
        const field_wrapper = $('<div class="col-md-3"></div>').appendTo(ulb_group);

        // Create the form control field
        const field = frappe.ui.form.make_control({
            df: filter,
            parent: field_wrapper,
            render_input: true
        });

        field.refresh();  
        page[filter.fieldname] = field;  
    });
    // Add the button group (Clear and Search buttons)
    const button_group = $(`
        <div class="form-group row">
                <div class="col-sm-12 text-right mt-4">
					<button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>
					<button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>
				</div>

        </div>
    `).appendTo(nocPage);

    // Add the result container (initially hidden, to be shown later)
    const result_container = $(`
        <div class="result-container" style="margin-top: 20px; width: 100%; max-width: 617px; background-color: #f9f9f9; border-radius: 13px; display: none;">
        </div>
    `).appendTo(nocPage);

    function display_results(results) {
        // Create the result table
        const table = $(`
            <table class="table table-bordered" style="border-radius: 8px; overflow: hidden; border-collapse: separate; border-spacing: 0; background-color: #FFFFFF;">
                <thead style="background: #EEF2FF; border-radius: 8px;">
                    <tr style="border-bottom: 1px solid #ddd;">
                        <th style="border-radius: 8px; border: none;">Log Details</th>
                        <th style="border-radius: 8px; border: none;"></th>
                    </tr>
                </thead>
                <tbody>
                    <tr style="border-bottom: 1px solid #ddd;">
                        <td style="border-radius: 8px; border: none;">Total Consumer</td>
                        <td id="total_consumer" style="border-radius: 8px; border: none; text-align: center;">${results.d2d_connection_count || "0"}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #ddd;">
                        <td style="border-radius: 8px; border: none; ">Billing Done</td>
                        <td id="billing_done" style="border-radius: 8px; border: none; text-align: center;">${results.d2d_demand_master_count || "0"}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #ddd;">
                        <td style="border-radius: 8px; border: none; ">Billing Not Done</td>
                        <td id="billing_not_done" style="border-radius: 8px; border: none; text-align: center;">${results.d2d_connection_count-results.d2d_demand_master_count-results.demand_error_count  || "0"}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #ddd;">
                        <td style="border-radius: 8px; border: none;">Error</td>
                        <td id="error" style="border-radius: 8px; border: none; text-align: center;">${results.demand_error_count|| "0"}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #ddd;">
                        <td style="border-radius: 8px; border: none;"></td>
                        <td style="border: none;">
                    <button type="button" class="open-dialog-btn btn btn-info" style="margin-left: 126px; width: 120px; height: 35px; background-color: transparent; color: var(--primary); border: 1px solid var(--primary);">View List</button>
                </td>
                    </tr>
                </tbody>
            </table>
        `).appendTo(result_container);
    // Add a click event listener to the "View List" button
$('.open-dialog-btn').on('click', function() {
    showResultsDialog(results);
});
        
        // Show the result container after appending the table and button
        result_container.show();
    }
    
    function show_month(ulb) {
        frappe.call({
            method: 'door_to_door.utils.common.get_billing_period',
            args: {ulb: ulb},
            freeze: true,
            freeze_message: "Searching Result...",
            callback: function(r) {
                if (r.message === "Y") {
                    page.month.df.hidden = true; // Set the field as not required
                    page.month.df.read_only = true; // Set the field as read-only
                    page.month.df.reqd = 0; 
                    page.month.set_value('')
                    page.month.refresh();
                }
                else{
                    page.month.df.hidden = 0; // Set the field as not required
                    page.month.df.reqd = 1; // Set the field as read-only
                    page.month.df.read_only = 0;
                    page.month.refresh(); 
                }
            }
        })
    }
    if (page.month.df.reqd === 1){
        frappe.msgprint({
            title: __('Warning'),
            indicator: 'orange',
            message: __('Please select Month first.')
        });
        return;
    }
    // Attach event listeners for buttons (Clear and Search)
    $('#clear_btn').on('click', function() {
        // Clear inputs or reset as needed
        page.select_cityulb_name.set_value('');
        page.billing_type.set_value('');
        page.year.set_value('');
        page.month.set_value('');
        result_container.hide(); // Hide result container when clearing
    });
    $('#search_btn').on('click', function() {

        if (page.month.df.reqd === 1 && !page.month.get_value()){
                    frappe.msgprint({
                        title: __('Warning'),
                        indicator: 'orange',
                        message: __('Please select Month first.')
                    });
                    return;
                }

        const fiscal_year = page.year.get_value();
        const select_cityulb_name = page.select_cityulb_name.get_value();
        
        if (!fiscal_year || !select_cityulb_name) {
            let missingField = !fiscal_year && !select_cityulb_name ? "Year and ULB" :
                                !fiscal_year ? "Year" : "ULB";
            
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select {0} first.', [missingField])
            });
            return;
        }
         // Define the filters for the reschedule request
         const filters = {
            billing_type: page.billing_type.get_value(),
            select_cityulb_name: page.select_cityulb_name.get_value(),
            year: page.year.get_value(),
            month: page.month.get_value(),

        };
        // Actual API call with the filters
        frappe.call({
            method: 'door_to_door.door_to_door.page.d2d_billing_status_s.d2d_billing_status_s.get_all_Billing_related_data',
            args: { filters: JSON.stringify(filters) },
            freeze: true,
            freeze_message: "Searching Result...",
            callback: function(r) {
                if (r.message) {
                    // Hide the result container if any
                    result_container.empty();
    
                    // Show the results dynamically
                    display_results(r.message); 
    
                } else {
                    display_no_results_message(page); // Handle no results case
                }
            },
            error: function(error) {
                console.error("Error fetching Billing related data:", error);
            }
        });
    });
    
    
    
}
function showResultsDialog(results) {
    // Validate the input
    if (typeof results !== 'object') {
        console.error('Results is not an object:', results);
        frappe.msgprint(__('Data is not in the expected format.'));
        return;
    }

    if (!Array.isArray(results.error_details) || results.error_details.length === 0) {
        frappe.msgprint(__('No error details available.'));
        return;
    }

    // Create a new dialog
    const dialog = new frappe.ui.Dialog({
        title: 'Error Details',
        fields: [
            {
                label: __("Error Details"),
                fieldtype: 'HTML',
                fieldname: 'error_details_html'
            }
        ]
    });

    // Build the HTML content for the table
    let htmlContent = '<table class="table table-bordered">';
    htmlContent += '<thead><tr><th>Door to Door ID</th><th>Error Message</th></tr></thead><tbody>';

    results.error_details.forEach(error => {
        htmlContent += `
            <tr>
                <td>${error.d2d_id || 'N/A'}</td>
                <td>${error.error_docname || 'N/A'}</td>
            </tr>
        `;
    });

    htmlContent += '</tbody></table>';

    // Insert HTML content into the dialog
    dialog.fields_dict.error_details_html.$wrapper.html(htmlContent);

    // Show the dialog
    dialog.show();
}




function display_error_modal(errorDetails) {
    const modalHtml = $(`
        <div class="modal fade" id="errorModal" tabindex="-1" role="dialog" aria-labelledby="errorModalLabel" aria-hidden="true">
            <div class="modal-dialog" role="document">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="errorModalLabel">Log Details</h5>
                        <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body">
                        <table class="table table-bordered">
                            <thead>
                                <tr>
                                    <th>Door to Door ID</th>
                                    <th>Errors</th>
                                </tr>
                            </thead>
                            <tbody id="error-list-body">
                                ${errorDetails.map(error => `
                                    <tr>
                                        <td>${error.door_to_door_id}</td>
                                        <td>${error.error_message}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-primary" id="download_btn">Download</button>
                        <button type="button" class="btn btn-secondary" data-dismiss="modal">OK</button>
                    </div>
                </div>
            </div>
        </div>
    `).appendTo('body');

    $('#errorModal').modal('show');

    // Download button functionality
    $('#download_btn').on('click', function() {
        // Add your download functionality here
        frappe.msgprint("Download functionality is not implemented yet.");
    });

    // Clean up modal on close
    $('#errorModal').on('hidden.bs.modal', function() {
        $(this).remove();
    });
}