frappe.pages['d2d-apply-for-noc'].on_page_show = function(wrapper) {
    $(wrapper).empty();
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Apply For NOC',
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
    console.log("ulb_filter :", ulb_filter);
    
    // Additional Filters
    $('<h4 class="form-section-heading"></h4>').appendTo(nocPage);
    const filters = [
        {fieldname: 'd2d_id', label: __("Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'},
        {fieldname: 'old_door_to_door_id', label: __("Old Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'},
        {fieldname: 'property_id', label: __("Property ID"), fieldtype: 'Data',placeholder: 'Enter'},
        {fieldname: 'old_property_id', label: __("Old Property ID"), fieldtype: 'Data',placeholder: 'Enter'},
        {fieldname: 'samagra_id', label: __("Samagra ID"), fieldtype: 'Data',placeholder: 'Enter'},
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
        return !page.d2d_id.get_value() &&
               !page.old_door_to_door_id.get_value() &&
               !page.zone.get_value() &&
               !page.colony.get_value() &&
               !page.samagra_id.get_value() &&
               !page.mobile_number.get_value() &&
               !page.property_id.get_value() &&
               !page.old_property_id.get_value()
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
    const button_group = $(`
        <div class="form-group row">
          <div class="col-sm-12 text-right mt-4">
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
                message: __('Please select Ward first Or Door To Door ID')
            });
            return;
        }
        
        filters.ulb = ulb;
        filters.d2d_id = page.d2d_id.get_value();
        filters.property_id = page.property_id.get_value();
        filters.samagra_id = page.samagra_id.get_value();
        filters.old_door_to_door_id = page.old_door_to_door_id.get_value();
        filters.old_property_id = page.old_property_id.get_value();
        filters.mobile_number = page.mobile_number.get_value();
        filters.ward = page.ward.get_value();
        filters.zone = page.zone.get_value();
        filters.colony = page.colony.get_value();

        console.log("filters :", filters);
        
        // Fetch filtered data from the server
        frappe.call({
            method: "door_to_door.door_to_door.page.d2d_apply_for_noc.d2d_apply_for_noc.get_filtered_data",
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
                    <th style="border: 0.2px; font-weight: inherit;">Consumer ID</th>
                    <th style="border: 0.2px; font-weight: inherit;">Old ID</th>
                    <th style="border: 0.2px; font-weight: inherit;">Name</th>
                    <th style="border: 0.2px; font-weight: inherit;">House No.</th>
                    <th style="border: 0.2px; font-weight: inherit;">Ward</th>
                    <th style="border: 0.2px; font-weight: inherit;">Zone</th>
                    <th style="border: 0.2px; font-weight: inherit;">Colony</th>
                    <th style="border: 0.2px; font-weight: inherit;">Mobile No.</th>
                    <th style="border: 0.2px; font-weight: inherit;">Connection Type</th>
                    <th style="border: 0.2px; font-weight: inherit;">Usage Factor</th>
                    <th style="border: 0.2px; font-weight: inherit;">Rate Zone</th>
                    <th style="border: 0.2px; font-weight: inherit;">Quantity(In Ton, KG, Area)</th>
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
                <td style="border: 0.2px;">${result.house_number_in_english || ""}</td>
                <td style="border: 0.2px;">${result.ward_name || ""}</td> <!-- Use ward_name -->
                <td style="border: 0.2px;">${result.zone_name || ""}</td> <!-- Use zone_name -->
                <td style="border: 0.2px;">${result.colony_name || ""}</td> <!-- Use colony_name -->
                <td style="border: 0.2px;">${result.mobile_number || ""}</td>
                <td style="border: 0.2px;">${result.connection_type || ""}</td>
                <td style="border: 0.2px;">${result.usage_factor || ""}</td>
                <td style="border: 0.2px;">${result.rate_zone_name || ""}</td>
                <td style="border: 0.2px;">${result.usage_factor_quantity || ""}</td>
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
                door_to_door_id: result.name,
            });

            const newUrl = `/app/door-to-door-apply-for-noc/new-door-to-door-apply-for-noc-${random_string}?${params.toString()}`;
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


