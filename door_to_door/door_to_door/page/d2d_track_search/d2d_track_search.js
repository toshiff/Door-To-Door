frappe.pages['d2d-track-search'].on_page_show = function(wrapper) {
    $(wrapper).empty();
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Track Application Search',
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
        {fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true,placeholder: 'Autofill as per ULB'}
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

    // Additional Filters
    $('<h4 class="form-section-heading"></h4>').appendTo(nocPage);


    const filters = [
        // { fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true },
        { fieldname: 'application_type', label: __("Application Type"), fieldtype: 'Select', options: 'NOC' ,placeholder: 'Select'},
        { fieldname: 'status', label: __("Status"), fieldtype: 'Select', options: '\nDocument Verified\nDocument Verification\nApproved\nRejected',placeholder: 'Select' },
        { fieldname: 'application_number', label: __("Application Number"), fieldtype: 'Data',placeholder: 'Enter'},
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
 
        filters.ward = page.ward.get_value();
 
        filters.zone = page.zone.get_value();
        filters.colony = page.colony.get_value();
        filters.name = page.application_number.get_value()
        filters.mobile_number = page.mobile_number.get_value()
        filters.status = page.status.get_value()

        // Fetch filtered data from the server
        frappe.call({
            method: "door_to_door.door_to_door.page.d2d_track_search.d2d_track_search.get_filtered_data",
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

        // Repopulate dropdowns with initial data
        const ulb = page.select_cityulb_name.get_value();
        const filtered_mappings = mappings.filter(mapping => mapping.ulb === ulb);

        // Populate ward dropdown
        const ward_field = page.ward;
        const ward_options = [...new Set(filtered_mappings.map(mapping => mapping.ward_name))];
        ward_field.df.options = ward_options.join('\n');
        ward_field.refresh();

        // Populate zone dropdown
        const zone_field = page.zone;
        const zone_options = [...new Set(filtered_mappings.map(mapping => mapping.zone_name))];
        zone_field.df.options = zone_options.join('\n');
        zone_field.refresh();

        // Populate colony dropdown
        const colony_field = page.colony;
        const colony_options = [...new Set(filtered_mappings.map(mapping => mapping.colony_name))];
        colony_field.df.options = colony_options.join('\n');
        colony_field.refresh();
    });
}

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
                    <th style="border: 0.2px; font-weight: inherit;">Door to Door ID</th>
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
                <td style="border: 0.2px;">${"NOC"|| ""}</td>
                <td style="border: 0.2px;">${result.workflow_state || ""}</td>
                <td style="border: 0.2px;">${result.name || ""}</td>
                <td style="border: 0.2px;">${result.door_to_door_id || ""}</td>
                <td style="border: 0.2px;">${result.ward1 || ""}</td>
                <td style="border: 0.2px;">${result.zone1 || ""}</td>
                <td style="border: 0.2px;">${result.colony1 || ""}</td>
                <td style="border: 0.2px;">${result.mobile_number_1|| ""}</td>
                <td style="border: 0.2px;">${result.creation ? new Date(result.creation).toLocaleDateString("en-GB") : ""}</td>
                <td style="border: 0.2px;">${result.applied_by || ""}</td>
                <td style="border: 0.2px;">${result.owner || ""}</td>
            </tr>
        `).appendTo(table.find('tbody'));
        row.on('click', function() {
            const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            let random_string = '';
            const charactersLength = characters.length;
            for (let i = 0; i < 10; i++) {
                random_string += characters.charAt(Math.floor(Math.random() * charactersLength));
            }

                const params = new URLSearchParams({
                application_number: result.name
            });

           
            const newUrl = `/app/d2d-track-app/new-d2d-track-app-${random_string}?${params.toString()}`;
            window.location.href = newUrl;

        });
    });
}

function display_no_results_message(page) {
    const result_container = $('<div class="result-container"></div>').appendTo(page.body);
    const message = $('<div>No Door to Door data found based on the selected filter.</div>').css({
        'text-align': 'center',
        'font-weight': 'bold',
        'padding': '50px',
        'color': '#333',
        'background-color': '#f8f9fa',
        'border': '1px solid #ddd',
        'border-radius': '4px',
        'margin-top': '20px'
    }).appendTo(result_container);
}







