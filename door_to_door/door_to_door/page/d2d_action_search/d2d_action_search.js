frappe.pages['d2d-action-search'].on_page_show = function(wrapper) {
    $(wrapper).empty();
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Action item',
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
        {fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true ,placeholder: 'Autofill as per ULB'}
    ];
    frappe.require('/assets/door_to_door/js/common_filter.js', function() {
        frappe.d2d_commonFilters.set_default_ulb_based_on_user_permission(page);
    });
    const ulb_group = $('<div class="row"></div>').appendTo(nocPage);
    ulb_filter.forEach(filter => {
        const field_wrapper = $('<div class="col-md-3"></div>').appendTo(ulb_group);
        const field = frappe.ui.form.make_control({
            df: filter,
            parent: field_wrapper,
            render_input: true
        });
        field.refresh();
        page[filter.fieldname] = field;
    });

    const filters = [
        { fieldname: 'application_type', label: __("Application Type"), fieldtype: 'Select', options: 'NOC',placeholder: 'Select' },
        { fieldname: 'status', label: __("Status"), fieldtype: 'Select', options: '\nDocument Verified\nDocument Verification\nApproved\nRejected',placeholder: 'Select' },
        { fieldname: 'application_number', label: __("NOC Application Number"), fieldtype: 'Data' ,placeholder: 'Enter'},
        {fieldname: 'mobile_number', label: __("Mobile Number"), fieldtype: 'Data',placeholder: 'Enter'},
        
        {fieldname: 'ward', label: __('Ward'), fieldtype: 'Link',placeholder: 'Select', options: 'Ward', get_query: function() {
            return {
                    query: "door_to_door.controllers.queries.get_ward_list",
                    filters: {
                        "ulb": page.select_cityulb_name.get_value()
                    }
                };
            }
        },
        {fieldname: 'zone', label: __("Zone"), fieldtype: 'Link',placeholder: 'Select', options: 'Zone', get_query: function() {
                return {
                    query: "door_to_door.controllers.queries.get_zone_list",
                    filters: {
                        "ulb": page.select_cityulb_name.get_value(),
                        "ward": page.ward.get_value()
                    }
                };
            }
        },
        {fieldname: 'colony', label: __("Colony"), fieldtype: 'Link',placeholder: 'Select', options: 'Colony', get_query: function() {
            return {
                query: "door_to_door.controllers.queries.get_colony_list",
                filters: {
                    "ulb": page.select_cityulb_name.get_value(),
                    "ward": page.ward.get_value(),
                    "zone": page.zone.get_value()
                  }
                };
            }
        },

    ];

    function isOtherFiltersEmpty() {
        return !page.application_number.get_value() &&
               !page.zone.get_value() &&
               !page.colony.get_value() &&
               !page.mobile_number.get_value() &&
               !page.status.get_value()
    }

    const filter_group = $('<div class="row"></div>').appendTo(nocPage);
    filters.forEach(filter => {
        const field_wrapper = $('<div class="col-md-3"></div>').appendTo(filter_group);
        const field = frappe.ui.form.make_control({
            df: filter,
            parent: field_wrapper,
            render_input: true
        });
        field.refresh();
        page[filter.fieldname] = field;
    });

    page.select_cityulb_name.$input.on('change', function () {
        clear_dependent_fields('ward', 'zone', 'colony');
    });

    page.ward.$input.on('change', function () {
        clear_dependent_fields('zone', 'colony');
    });

    page.zone.$input.on('change', function () {
        clear_dependent_fields('colony');
    });
    $('<h4 class="form-section-heading">Created On</h4>').appendTo(nocPage);

    const date_group = $('<div class="row mb-4"></div>').appendTo(nocPage);

    const from_date_wrapper = $('<div class="col-md-3 mb-2"></div>').appendTo(date_group);
    const from_date_field = frappe.ui.form.make_control({
        df: { fieldname: 'from_date', label: __("From Date"), fieldtype: 'Date',placeholder: 'Select' },
        parent: from_date_wrapper,
        render_input: true
    });
    from_date_field.refresh();
    page.from_date = from_date_field;

    const to_date_wrapper = $('<div class="col-md-3 mb-2"></div>').appendTo(date_group);
    const to_date_field = frappe.ui.form.make_control({
        df: { fieldname: 'to_date', label: __("To Date"), fieldtype: 'Date',placeholder: 'Select' },
        parent: to_date_wrapper,
        render_input: true
    });
    to_date_field.refresh();
    page.to_date = to_date_field;

    // Create buttons
    const button_group = $(`
        <div class="form-group row">
            <div class="col-sm-12 text-right">
          		<button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>
					<button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>
            </div>
        </div>
    `).appendTo(nocPage);

    $('#search_btn').on('click', function() {
        const filters = {};
        
        const ulb = page.select_cityulb_name.get_value();
        const selectedWard = page.ward.get_value();
        if (!ulb) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select ULB first.')
            });
            return;
        }

        if (!selectedWard && isOtherFiltersEmpty()) {
            frappe.msgprint({
                title: __('Validation Error'),
                indicator: 'red',
                message: __('Please select Ward first Or Application Number')
            });
            return;
        }
        filters.ulb = ulb;
        filters.ward = page.ward.get_value();
        filters.zone = page.zone.get_value();
        filters.colony = page.colony.get_value();
        filters.application_number = page.application_number.get_value();
        filters.mobile_number = page.mobile_number.get_value();
        filters.from_date = page.from_date.get_value();
        filters.to_date = page.to_date.get_value();
        filters.status = page.status.get_value(); // Added status filter

        // Fetch filtered data from the server
        frappe.call({
            method: "door_to_door.door_to_door.page.d2d_action_search.d2d_action_search.get_filtered_data",
            args: { filters: JSON.stringify(filters) },
            callback: function(r) {
                if (r.message) {
                    const data = r.message;
                    const connections = data.connections;

                    // Clear existing results
                    page.body.find('.result-container').remove();

                    // Display filtered connections
                    display_results(connections, page);
                }
            }
        });
});

    $('#clear_btn').on('click', function() {
        page.body.find('.result-container').remove();
        filters.forEach(filter => {
            page[filter.fieldname].set_value('');
        });
    });
    const workflow_state = frappe.route_options && frappe.route_options.workflow_state;
    if (workflow_state) {   
        //    console.log("workflow_state",workflow_state);
           page["status"].set_value(workflow_state);
           setTimeout(function() {
            $('#search_btn').click();
        }, 3000); // 3 seconds
    }
};

function display_results(results, page) {
    const nocPage = page.body.find('.layout-main-section.page-layout-main-section');

    const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);  
    
    if (results.length === 0) {
        display_no_results_message(page);
        return;
    }

    const table = $(`
        <style>
            .table {
                border-collapse: separate;
                border-spacing: 0;
                border-radius: 9px;
                overflow: hidden;
                border: 1px solid #D9D9D9;
                width: 100%;
            }

            .table thead {
                background-color: #eef2ff;
            }

            .table tbody tr:hover {
                background-color: #f5f5f5;
                cursor: pointer;
            }

            .table th, .table td {
                text-align: center;
                vertical-align: middle;
            }

            .table th:first-child, .table td:first-child {
                border-top-left-radius: 9px;
                border-bottom-left-radius: 9px;
            }

            .table th:last-child, .table td:last-child {
                border-top-right-radius: 9px;
                border-bottom-right-radius: 9px;
            }
        </style>
        <table class="table table-bordered">
            <thead>
                <tr>
                    <th style="border: 0.2px; font-weight: inherit;">Application Type</th>
                    <th style="border: 0.2px; font-weight: inherit;">Status</th>
                    <th style="border: 0.2px; font-weight: inherit;">Application No.</th>
                    <th style="border: 0.2px; font-weight: inherit;">Ward</th>
                    <th style="border: 0.2px; font-weight: inherit;">Zone</th>
                    <th style="border: 0.2px; font-weight: inherit;">Colony</th>
                    <th style="border: 0.2px; font-weight: inherit;">Mobile No.</th>
                    <th style="border: 0.2px; font-weight: inherit;">Created On</th>
                    <th style="border: 0.2px; font-weight: inherit;">Applied By</th>
                    <th style="border: 0.2px; font-weight: inherit;">Approved On</th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    `).appendTo(result_container);

    results.forEach(result => {
        const row = $(`
            <tr>
                <td style="border: 0.2px;">${"NOC" || ""}</td>
                <td style="border: 0.2px;">${result.workflow_state || ""}</td>
                <td style="border: 0.2px;">${result.name || ""}</td>
                <td style="border: 0.2px;">${result.ward1 || ""}</td>
                <td style="border: 0.2px;">${result.zone1 || ""}</td>
                <td style="border: 0.2px;">${result.colony1 || ""}</td>
                <td style="border: 0.2px;">${result.mobile_number_1 || ""}</td>
                <td style="border: 0.2px;">${result.creation ? new Date(result.creation).toLocaleDateString("en-GB") : ""}</td>

                <td style="border: 0.2px;">${result.owner || ""}</td>
                <td style="border: 0.2px;">${result.modified ? new Date(result.modified).toLocaleDateString("en-GB") : ""}</td>


            </tr>
        `).appendTo(table.find('tbody'));
        console.log("result",result.name);

        row.on('click', function() {
            // Step 1: Check if the action item with check_action_item = 1 already exists
            frappe.call({
                method: "frappe.client.get_list",
                args: {
                    doctype: "Action item",
                    filters: {
                        application_number: result.name,
                        check_action_item: 1
                    },
                    fields: ["name"],
                    order_by: "creation desc",
                    limit: 1
                },
                callback: function(res) {
                    if (res.message && res.message.length > 0) {
                        // If an action item with check_action_item = 1 exists, redirect to it
                        window.location.href = `/app/action-item/${res.message[0].name}`;
                    } else {
                        // Step 2: Check if the action item with check_action_item = 0 exists
                        frappe.call({
                            method: "frappe.client.get_list",
                            args: {
                                doctype: "Action item",
                                filters: {
                                    application_number: result.name,
                                    check_action_item: 0
                                },
                                fields: ["name"],
                                order_by: "creation desc",
                                limit: 1
                            },
                            callback: function(res) {
                                if (res.message && res.message.length > 0) {
                                    // If an action item with check_action_item = 0 exists, redirect to it
                                    window.location.href = `/app/action-item/${res.message[0].name}`;
                                } else {
                                    // Step 3: If no such action item exists, create a new one
                                    frappe.call({
                                        method: "door_to_door.door_to_door.page.d2d_action_search.d2d_action_search.create_view_action_item",
                                        args: {
                                            noc_application_id: result.name
                                        },
                                        callback: function(r) {
                                            if (r.message && r.message.success) {
                                                window.location.href = `/app/action-item/${r.message.name}`;
                                            } else {
                                                frappe.msgprint(__(r.message.message || "Error creating action item"));
                                            }
                                        }
                                    });
                                }
                            }
                        });
                    }
                }
            });
        });
    });
}

function display_no_results_message(page) {
    const result_container = $('<div class="result-container"></div>').appendTo(page.body);
    const message = $('<div>No Door to Door data found based on the selected filter.</div>').css({
        'text-align': 'center',
        'font-weight': 'bold',
        'padding': '200px',
        'color': '#000000',
        'background-color': '#eef2ff',
        'border': '2px solid #000000',
        'border-radius': '5px'
    }).appendTo(result_container);
}
