frappe.pages['credit-modification'].on_page_load = function (wrapper) {
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Credit Modification',
        single_column: true,
    });

    const nocPage = $('<div class="layout-main-section page-layout-main-section"></div>').appendTo(page.body);

    $('<h4 class="form-section-heading">Search Criteria</h4>').appendTo(nocPage);


    // Define filters
    const ulb_filter = { fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true ,placeholder: 'Autofill as per ULB' };
    const additional_filters = [
        { fieldname: 'door_to_door_id', label: __("Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'  },
        { fieldname: 'old_door_to_door_id', label: __("Old Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter' }, 
        { fieldname: 'property_id', label: __("Property ID"), fieldtype: 'Data' ,placeholder: 'Enter'},
        { fieldname: 'old_property_id', label: __("Old Property ID"), fieldtype: 'Data',placeholder: 'Enter' },
        {fieldname: 'ward', label: __("Ward"), fieldtype: 'Link',placeholder: 'Select', options: 'Ward', get_query: function() {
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

		{fieldname: 'mobile_number', label: __("Mobile Number"), fieldtype: 'Data',placeholder: 'Enter'},
		{fieldname: 'consumer_name', label: __("Consumer Name"), fieldtype: 'Data',placeholder: 'Enter'},
    ];

    // Create ULB filter
    const ulb_wrapper = $('<div class="row"></div>').appendTo(nocPage);
    const ulb_field = frappe.ui.form.make_control({
        df: ulb_filter,
        parent: $('<div class="col-md-3"></div>').appendTo(ulb_wrapper),
        render_input: true,
    });
    ulb_field.refresh();
    page[ulb_filter.fieldname] = ulb_field;

    // Create additional filters
    const filter_wrapper = $('<div class="row"></div>').appendTo(nocPage);
    additional_filters.forEach(filter => {
        const field = frappe.ui.form.make_control({
            df: filter,
            parent: $('<div class="col-md-3"></div>').appendTo(filter_wrapper),
            render_input: true,
        });
        field.refresh();
        page[filter.fieldname] = field;
    });
    frappe.require('/assets/door_to_door/js/common_filter.js', function() {
        frappe.d2d_commonFilters.set_default_ulb_based_on_user_permission(page);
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

    // Create buttons
    $('<div class="form-group row"><div class="col-sm-12 text-right">' +
        '<button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>' + " " +
        '<button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>' +
        '</div></div>').appendTo(nocPage);

    $('#search_btn').on('click', function () {
        const filters = { select_cityulb_name: ulb_field.get_value() };

        // Add additional filters if provided
        additional_filters.forEach(filter => {
            const value = page[filter.fieldname].get_value();
            if (value) filters[filter.fieldname] = value;
        });

        if (!filters.select_cityulb_name) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select the ULB first.'),
            });
            return;
        }

        // Ensure at least one filter is applied
        if (Object.keys(filters).length === 1) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select at least one additional field along with the ULB.'),
            });
            return;
        }

        // Check if door_to_door_id is provided and matches the filters
        if (filters.door_to_door_id) {
            frappe.call({
                method: 'door_to_door.door_to_door.page.demand_search_modifi.demand_search_modifi.check_door_to_door_match',
                args: { filters: filters },
                callback: function (r) {
                    if (r.message && r.message.is_match) {
                        search_Door_to_Door(filters, page);
                    } else {
                        frappe.msgprint({
                            title: __('Error'),
                            indicator: 'red',
                            message: __('The Door to Door ID does not match any of the entered criteria.'),
                        });
                        $('.result-container').remove();
                    }
                },
            });
            return;
        }

        search_Door_to_Door(filters, page);
    });

    $('#clear_btn').on('click', function () {
        // Clear all fields except ULB
        additional_filters.forEach(filter => {
            if (page[filter.fieldname] && page[filter.fieldname].set_value) {
                page[filter.fieldname].set_value('');
            }
        });
    
        // Remove results table
        $('.result-container').remove();
    });
};

function search_Door_to_Door(filters, page) {
    let loaderTimeout = setTimeout(() => {
        if (!$('.custom-loader').length) {
            $('<div class="custom-loader">Loading data, please wait...</div>').css({
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                padding: '20px',
                backgroundColor: '#fff',
                border: '1px solid #ccc',
                borderRadius: '8px',
                zIndex: 9999,
                textAlign: 'center',
                fontSize: '16px',
                fontWeight: 'bold',
            }).appendTo('body');
        }
    }, 50);

    frappe.call({
        method: 'door_to_door.door_to_door.page.demand_search_modifi.demand_search_modifi.get_d2d_update_connections',
        args: { filters: JSON.stringify(filters) },
        callback: function (r) {
            clearTimeout(loaderTimeout);
            $('.custom-loader').remove();

            if (r.message) {
                display_results(r.message.data, page);
            } else {
                display_no_results_message(page);
            }
        },
        error: function () {
            clearTimeout(loaderTimeout);
            $('.custom-loader').remove();
            frappe.msgprint(__('An error occurred while fetching data. Please try again.'));
        },
    });
}

function display_results(results, page) {
    $('.result-container').remove();

    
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
                    <th style="border: 0.2px; font-weight: inherit;">Door to Door ID</th>
                    <th style="border: 0.2px; font-weight: inherit;">Old Property ID</th>
                    <th style="border: 0.2px; font-weight: inherit;">Name</th>
                    <th style="border: 0.2px; font-weight: inherit;">Owner Address</th>
                    <th style="border: 0.2px; font-weight: inherit;">Ward</th>    
                    <th style="border: 0.2px; font-weight: inherit;">Zone</th>
                    <th style="border: 0.2px; font-weight: inherit;">Colony</th>
                    <th style="border: 0.2px; font-weight: inherit;">Connection Type</th>
                    <th style="border: 0.2px; font-weight: inherit;">Mobile No.</th>
                    <th style="border: 0.2px; font-weight: inherit;">Rate</th>
                    <th style="border: 0.2px; font-weight: inherit;">Area</th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    `).appendTo(result_container);

    results.forEach(result => {
        const row = $(`
            <tr>
                <td style="border: 0.2px;">${result.name || ""}</td>
                <td style="border: 0.2px;">${result.old_property_id || ""}</td>
                <td style="border: 0.2px;">${result.applicant_name_in_english || ""}</td>
                <td style="border: 0.2px;">${(result.house_number_in_english || "") + " " + (result.ward || "") + " " + (result.city || "")}</td>
                <td style="border: 0.2px;">${result.ward || ""}</td>
                <td style="border: 0.2px;">${result.zone || ""}</td>
                <td style="border: 0.2px;">${result.colony_name || ""}</td>
                <td style="border: 0.2px;">${result.connection_type || ""}</td>
                <td style="border: 0.2px;">${result.mobile_number || ""}</td>
                <td style="border: 0.2px;">${result.rate || ""}</td>
                <td style="border: 0.2px;">${(result.colony_name || "") + " " + (result.city || "")}</td>
            </tr>
        `).appendTo(table.find('tbody'));

        row.on('click', function() {
            const random_string = Math.random().toString(36).substring(7);
            const params = new URLSearchParams({ door_to_door_id: result.name });
            const newUrl = `/app/d2d-credit-modification/new-d2d-credit-modification-${random_string}?${params.toString()}`;
            window.location.href = newUrl;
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
