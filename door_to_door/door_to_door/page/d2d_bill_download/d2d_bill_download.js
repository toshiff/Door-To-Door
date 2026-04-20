frappe.pages['d2d-bill-download'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Bill Download',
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
    
  

	// Additional Filters
	$('<h4 class="form-section-heading"></h4>').appendTo(nocPage);
	const filters = [
		{fieldname: 'door_to_door_id', label: __("Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'},
		{fieldname: 'billing_type', label: __("Billing Type"), fieldtype: 'Select' ,placeholder: 'Select', options: 'Flat\nBulk'}, 
		{fieldname: 'connection_type', label: __("Connection Type"), fieldtype: 'Select' ,placeholder: 'Select', options: 'Residential\nBulk\nCommercial'}, 



		{fieldname: 'year', label: __("Year"), fieldtype: 'Select' ,placeholder: 'Select', options: ''}, 
		{fieldname: 'month', label: __("Month"), fieldtype: 'Select' ,placeholder: 'Select', options: ''}, 
		


		{fieldname: 'ward', label: __("Ward"), fieldtype: 'Link', options: 'Ward' ,placeholder: 'Select', reqd: 0, get_query: function() {
            return {
                query: "door_to_door.controllers.queries.get_ward_list",
                    filters: {
                        "ulb": page.select_cityulb_name.get_value()
                    }
                };
            }
        },
        {fieldname: 'zone', label: __("Zone"), fieldtype: 'Link', options: 'Zone' ,placeholder: 'Select', reqd: 0, get_query: function() {
                return {
                    query: "door_to_door.controllers.queries.get_zone_list",
                    filters: {
                        "ulb": page.select_cityulb_name.get_value(),
                        "ward": page.ward.get_value()
                    }
                };
            }
        },
        {fieldname: 'colony', label: __("Colony"), fieldtype: 'Link', options: 'Colony' ,placeholder: 'Select', reqd: 0, get_query: function() {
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


if (page.year && page.year.$input) {
    page.year.$input.on('focus click', function() {
        const yearOptions = [];
        let startYear = 2024; 
        let endYear = 1990;

        for (let year = startYear; year >= endYear; year--) {
            const shortEndYear = (year + 1).toString().slice(-2); // Get last two digits of the next year
            const formattedYear = `${year}-${shortEndYear}`;
            yearOptions.push(formattedYear);
        }
        page.year.$input.empty().append(yearOptions.map(year => `<option value="${year}">${year}</option>`).join(''));
    });
}


    // Create buttons
	const button_group = $(`
		<div class="form-group row">
			<div class="col-sm-12 text-right">
          		<button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>
					<button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>
            </div>
		</div>
	`).appendTo(nocPage);

	

//pagination


//end pagination





//search button click event
$('#search_btn').on('click', function() {
    const filters = {};

    const select_cityulb_name = page.select_cityulb_name.get_value();
    if (!select_cityulb_name) {
        frappe.msgprint({
            title: __('Warning'),
            indicator: 'orange',
            message: __('Please select ULB first.')
        });
        return; 
    }
		filters.select_cityulb_name = page.select_cityulb_name.get_value();

		if (page.door_to_door_id) {
			filters.door_to_door_id = page.door_to_door_id.get_value();
		} else {
			console.error("door_to_door_id is undefined");
			frappe.msgprint({
				title: __('Error'),
				indicator: 'red',
				message: __('The door_to_door_id field is not available.')
			});
			return; 
		}

		const ward = page.ward.get_value();
		filters.ward =page.ward.get_value();
        const zone = page.zone.get_value();
		filters.zone = page.zone.get_value();      
	    const mobile_number = page.mobile_number.get_value();
		filters.mobile_number = page.mobile_number.get_value();
        const colony = page.colony.get_value();


		  // Fetch ass_year
		  const ass_year = page.year.get_value();
		  if (ass_year) filters.ass_year = ass_year;
	  
		  // Fetch zmonth if selected
		  const zmonth = page.month.get_value();
		  if (zmonth) {
			  filters.zmonth = zmonth;
		  }
		

		if (page.year && page.year.$input) {
			const year = page.year.get_value();
			if (year) filters.ass_year = year;
		}
	
		// Fetch selected Month
		if (page.month && page.month.$input) {
			const month = page.month.get_value();
			if (month) filters.zmonth = month;
		}
        

		get_all_cash_desk_entries(filters, page);

	

	});

	$('#clear_btn').on('click', function() {
		page.body.find('.result-container').remove();
		filters.forEach(filter => {
			page[filter.fieldname].set_value('');
		});

		 // Remove the download buttons if they exist
		 page.body.find('.download-buttons').remove();

	});
	
};
	



function get_all_cash_desk_entries(filters, page) {
	page.body.find('.result-container').remove(); // Clear previous results
	
	frappe.call({
		method: 'door_to_door.door_to_door.page.d2d_bill_download.d2d_bill_download.get_all_cash_desk_entries',
		args: { filters: JSON.stringify(filters) }, // Send filters as JSON string
		callback: function(r) {
			if (r.message) {
				display_results(r.message, page); 
			} else {
				display_no_results_message(page); 
			}
		},
		error: function(error) {
			console.error("Error fetching cash desk entries:", error); // Log errors
		}
	});
}

//.table thead th.select-header { visibility: hidden; }

function display_results(results, page) {
	const nocPage = page.body.find('.layout-main-section.page-layout-main-section');

    const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);
    if (results.length === 0) {
        display_no_results_message(page);
        return;
    }

    // Create a table and append it to the result container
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
                    <th style="border: 0.2px"><input type="checkbox" class="select-all-checkbox"></th>
                    <th style="border: 0.2px">Consumer ID</th>
                    <th style="border: 0.2px">Old ID</th>
                    <th style="border: 0.2px">Name</th>
                    <th style="border: 0.2px">Owner Address</th>
                    <th style="border: 0.2px">Ward</th>
                    <th style="border: 0.2px">Zone</th>
                    <th style="border: 0.2px">Colony</th>
                    <th style="border: 0.2px">Mobile No.</th>
                    <th style="border: 0.2px">Connection Type</th>
                    <th style="border: 0.2px">Usage Factor</th>
                    <th style="border: 0.2px">Due Date</th>
                    <th style="border: 0.2px">Current Fees</th>
                    <th style="border: 0.2px"></th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    `).appendTo(result_container); // Append the table here

    // Append each result row to the table body
    results.forEach(result => {
        const row = $(`
            <tr style ="background-color: white">
                <td style="border: 0.2px"><input type="checkbox" class="consumer-checkbox" data-id="${result.d2d_id || ""}"></td>
                <td style="border: 0.2px">${result.d2d_id || ""}</td>
                <td style="border: 0.2px">${result.old_property_id1 || ""}</td>
                <td style="border: 0.2px">${result.consumer_name1 || ""}</td>
                <td style="border: 0.2px">${result.address1 || ""}</td>
                <td style="border: 0.2px">${result.ward1 || ""}</td>
                <td style="border: 0.2px">${result.zone1 || ""}</td>
                <td style="border: 0.2px">${result.colony1 || ""}</td>
                <td style="border: 0.2px">${result.mobile_number1 || ""}</td>
                <td style="border: 0.2px">${result.connection_type || ""}</td>
                <td style="border: 0.2px">${result.usage_factor || ""}</td>
                <td style="border: 0.2px">${result.creation ? new Date(result.creation).toLocaleDateString("en-GB") : ""}</td>
                <td style="border: 0.2px">${result.total_current_fees1 || "0.0"}</td>
                <td style="border: 0.2px">
                    <img src="/assets/door_to_door/images/search-02.png" class="open-dialog-btn" data-id="${result.name}" style="cursor:pointer; width:20px; height:20px;" />
                </td>
            </tr>
        `).appendTo(table.find("tbody"));
	    // Handle selection and download button display
	    attach_checkbox_event(page);
        // Attach the click event for opening the dialog
        row.find(".open-dialog-btn").on("click", function() {
            open_d2d_dialog(result);
        });
    });

    

}


function attach_checkbox_event(page) {
    let selectedIds = [];

    // Attach the event to checkboxes within .consumer-checkbox class
    $(document).on('change', '.consumer-checkbox', function() {
        selectedIds = $('.consumer-checkbox:checked').map(function() {
            return $(this).data('id');
        }).get(); // Collect all selected IDs

        // Check if any checkboxes are selected
        if (selectedIds.length > 0) {
            if ($('.download-buttons').length === 0) {
                // Create download buttons inside the nocPage container
                const nocPage = page.body.find('.layout-main-section.page-layout-main-section');

                const downloadButtons = $(`
                    <div class="form-group row download-buttons">
						<div class="col-sm-12 text-right" style="display: flex; justify-content: flex-end; gap: 10px;">
						    <button class="btn btn-primary transparent-btn" id="download_english_id" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); padding: 10px 20px;">
						        <img src="/assets/door_to_door/images/Vector.svg" style="width: 14px; height: 14px; margin-right: 5px;" alt="Download Icon">
						        Download in English
						    </button>
						    <button class="btn btn-primary transparent-btn" id="download_hindi_id" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); padding: 10px 20px;">
						        <img src="/assets/door_to_door/images/Vector.svg" style="width: 14px; height: 14px; margin-right: 5px;" alt="Download Icon">
						        Download in Hindi
						    </button>
						</div>

                        <div class="col-sm-12 text-left">
                            <label><input type="radio" name="section" value="173" checked> Section 173 </label>
                            <label><input type="radio" name="section" value="174"> Section 174 </label>
                        </div>
                    </div>
                `).appendTo(nocPage); // Append download buttons to nocPage

                // Attach event listeners to download buttons
                $('#download_english_id').on('click', () => downloadPDF(selectedIds, getSelectedSection(), 'en'));
                $('#download_hindi_id').on('click', () => downloadPDF(selectedIds, getSelectedSection(), 'hi'));
            }
        } else {
            // Remove download buttons if no checkboxes are selected
            $('.download-buttons').remove();
        }
    });
}




function getSelectedSection() {
	return $('input[name="section"]:checked').val(); // Retrieve selected section
}

function downloadPDF(ids, section, language) {
	const documentIds = ids.join(','); // Convert array of IDs to a comma-separated string
	const doctype = "D2D Demand Master";  
	const url = `/api/method/door_to_door.door_to_door.page.d2d_bill_download.d2d_bill_download.download_custom_pdf?docIds=${documentIds}&doctype=${doctype}&language=${language}&section=${section}`;
	window.location.href = url;
}

function open_d2d_dialog(result) {
	const dialog = new frappe.ui.Dialog({
		title: "Bill Details",
		fields: [
			{ "fieldname": "consumer_id", "fieldtype": "Data", "label": "Consumer ID", "read_only": 1, "default": result.d2d_id },
			{ "fieldname": "old_id", "fieldtype": "Data", "label": "Old ID", "read_only": 1, "default": result.old_property_id1 },
			{ "fieldname": "consumer_name", "fieldtype": "Data", "label": "Name", "read_only": 1, "default": result.consumer_name1 },
			{ "fieldname": "address", "fieldtype": "Data", "label": "Address", "read_only": 1, "default": result.address1 },
			{ "fieldname": "ward", "fieldtype": "Data", "label": "Ward", "read_only": 1, "default": result.ward1 },
			{ "fieldname": "zone", "fieldtype": "Data", "label": "Zone", "read_only": 1, "default": result.zone1 },
			{ "fieldname": "colony", "fieldtype": "Data", "label": "Colony", "read_only": 1, "default": result.colony1 },
			{ "fieldname": "mobile_number", "fieldtype": "Data", "label": "Mobile No", "read_only": 1, "default": result.mobile_number1 },
			{ "fieldname": "connection_type", "fieldtype": "Data", "label": "Connection Type", "read_only": 1, "default": result.connection_type },
			{ "fieldname": "usage_factor", "fieldtype": "Data", "label": "Usage Factor", "read_only": 1, "default": result.usage_factor },
			{ "fieldname": "dues_dates", "fieldtype": "Data", "label": "Due Date", "read_only": 1, "default": result.creation ? new Date(result.creation).toLocaleDateString("en-GB") : ""},
			{ "fieldname": "total_amount", "fieldtype": "Data", "label": "Total Amount", "read_only": 1, "default": result.total_current_fees1 || "0.0"}
		],
		primary_action: null,
		primary_action_label: null
	});

	dialog.set_secondary_action_label('Close');
	dialog.set_secondary_action(() => dialog.hide());
	dialog.show();
}












 