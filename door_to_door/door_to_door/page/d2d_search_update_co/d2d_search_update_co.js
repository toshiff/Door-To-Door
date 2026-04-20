frappe.pages['d2d-search-update-co'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Update in Door to Door Connection Details',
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
		{fieldname: 'door_to_door_id', label: __("Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'},
		{fieldname: 'old_door_to_door_id', label: __("Old Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'},
		{fieldname: 'property_id', label: __("Property ID"), fieldtype: 'Data',placeholder: 'Enter'},
		{fieldname: 'old_property_id', label: __("Old Property ID"), fieldtype: 'Data',placeholder: 'Enter'},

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

		{fieldname: 'mobile_number', label: __("Mobile Number"), fieldtype: 'Data',placeholder: 'Enter'},
		{fieldname: 'consumer_name', label: __("Consumer Name"), fieldtype: 'Data',placeholder: 'Enter'},
	];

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
// Regex to detect any special characters (only allows alphanumeric characters)
const specialCharRegex = /[^a-zA-Z0-9]/;

// Object to store error messages for each field
const errorMessages = {};

// Function to validate a single field
function validateField(field, label) {
    const value = page[field].get_value();

    // Clear existing error message if any
    if (errorMessages[field]) {
        frappe.msgprint.clear(errorMessages[field]);
        delete errorMessages[field]; // Remove from errorMessages after clearing
    }

    // Check for special characters or length exceeding 15
    if (specialCharRegex.test(value) || value.length > 15) {
        const errorMessageId = `${field}_error`; // Unique error message ID for each field
        const errorMessage = frappe.msgprint({
            title: __('Invalid ' + label),
            message: __('Please enter a valid ' + label),
            indicator: 'red',
            id: errorMessageId // Set a unique ID for the message
        });
        
        errorMessages[field] = errorMessageId; // Store the error message ID
        return false; // Stop further action if validation fails
    }

    return true; // Validation passed
}

// Apply validation on field change for each field separately
page['door_to_door_id'].df.onchange = () => {
    validateField('door_to_door_id', 'Door to Door ID');
};

page['old_door_to_door_id'].df.onchange = () => {
    validateField('old_door_to_door_id', 'Old Door to Door ID');
};


	
	// Create buttons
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
		filters.select_cityulb_name = page.select_cityulb_name.get_value();
		filters.door_to_door_id = page.door_to_door_id.get_value();
		filters.property_id = page.property_id.get_value();
		filters.old_door_to_door_id = page.old_door_to_door_id.get_value();
		filters.old_property_id = page.old_property_id.get_value();
		filters.ward = page.ward.get_value();
		filters.zone = page.zone.get_value();
		filters.colony = page.colony.get_value();
		filters.mobile_number = page.mobile_number.get_value();
		filters.consumer_name = page.consumer_name.get_value();
		
		// Log the collected filters to the console

		// Perform search action
		search_Door_to_Door(filters, page);
	});

	$('#clear_btn').on('click', function() {
		page.body.find('.result-container').remove();
		filters.forEach(filter => {
			page[filter.fieldname].set_value('');
		});
	});
	}

	function search_Door_to_Door(filters, page) {
	// Remove any existing result containers
	page.body.find('.result-container').remove();


	// Make a call to the backend method with the collected filters
	frappe.call({
		method: 'door_to_door.door_to_door.page.d2d_search_update_co.d2d_search_update_co.get_d2d_update_connections',
		args: { filters: JSON.stringify(filters) }, // Pass the filters object as a JSON string
		callback: function(r) {
			if (r.message) {
				const results = r.message.data; // Access the data property from the response
				// console.log(results); // Log the parsed data to the console
				display_results(results, page); // Display the results
			} else {
				display_no_results_message(page); // Display a no results message
			}
		}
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
					<th style="border: 0.2px; font-weight: inherit;">Address</th>
					<th style="border: 0.2px; font-weight: inherit;">Ward</th>
					<th style="border: 0.2px; font-weight: inherit;">Zone</th>
					<th style="border: 0.2px; font-weight: inherit;">Colony</th>
					<th style="border: 0.2px; font-weight: inherit;">Mobile No.</th>
					<th style="border: 0.2px; font-weight: inherit;">Connection Type</th>
					<th style="border: 0.2px; font-weight: inherit;">Usage Type</th>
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
				<td style="border: 0.2px;">${result.address|| ""}</td>
				<td style="border: 0.2px;">${result.ward_name || ""}</td>
				<td style="border: 0.2px;">${result.zone_name || ""}</td>
				<td style="border: 0.2px;">${result.colony || ""}</td>
				<td style="border: 0.2px;">${result.mobile_number || ""}</td>
				<td style="border: 0.2px;">${result.connection_type || ""}</td>
				<td style="border: 0.2px;">${result.usage_factor || ""}</td>
				<td style="border: 0.2px;">${result.rate_zone || ""}</td>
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
			const newUrl = `/app/d2d-connection/${result.name}`;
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
