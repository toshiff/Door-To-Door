frappe.pages['d2d-cash-desk-search'].on_page_load = function(wrapper) {
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Cashdesk Search',
        single_column: true
    });
    page.start = 0;
    page.clear_actions();
    page.clear_menu();
    page.clear_custom_actions();
    const nocPage = $('<div class="noc-page" style="background-color: white; padding: 20px;"></div>').appendTo(page.body);
    $('<h4 class="form-section-heading">Search Criteria</h4>').appendTo(nocPage);
    // ULB Filter
    const ulb_filter = [
        { fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true }
    ];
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
    frappe.require('/assets/door_to_door/js/common_filter.js', function() {
        frappe.d2d_commonFilters.set_default_ulb_based_on_user_permission(page);
    });
    // Additional Filters
    $('<hr><h4 class="form-section-heading"></h4>').appendTo(nocPage);
    const filters = [
        { fieldname: 'd2d_id', label: __("Door to Door ID"), fieldtype: 'Data' },
        { fieldname: 'old_door_to_door_id', label: __("Old Door to Door ID"), fieldtype: 'Data' },
        { fieldname: 'property_id', label: __("Property ID"), fieldtype: 'Data' },
        { fieldname: 'old_property_id', label: __("Old Property ID"), fieldtype: 'Data' },
        { fieldname: 'samagra_id', label: __("Samagra ID"), fieldtype: 'Data' },
        { fieldname: 'mobile_number', label: __("Mobile Number"), fieldtype: 'Data' },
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
        { fieldname: 'address', label: __("Address"), fieldtype: 'Data' },
        { fieldname: 'consumer_name', label: __("Consumer Name"), fieldtype: 'Data' },
        { fieldname: 'rental_id', label: __("Rental ID"), fieldtype: 'Data' },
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
    // Create buttons
    const button_group = $(`<div class="form-group row">
        <div class="col-sm-12 text-right">
            <button class="btn btn-danger" id="clear_btn" style="width: 120px; height: 35px; color: #FF4C51; background-color: transparent; border: 1px solid #FF4C51; font-size: 14px;">Clear</button>
            <button class="btn btn-primary" id="search_btn" style="width: 120px; height: 35px; font-size: 14px;">Search</button>
        </div>
    </div><hr>`).appendTo(nocPage);
    let currentPage = 1;
    const resultsPerPage = 15; // Set the number of records per page
    let totalResults = 0;
    let allResults = []; // Global array to store all results
    let issueD2DIds = [];
    const loader = $('<div class="spinner-border text-primary" role="status" style="display: none; margin-top: 20px;"><span class="sr-only">Loading...</span></div>');
    $('#search_btn').on('click', function(event) {
        event.preventDefault(); // Prevent default action
        $('.result-container').remove();
        $('.no-results-message').remove();
        const selectedUlb = page.select_cityulb_name.get_value();
        const selectedWard = page.ward.get_value();
        if (!selectedUlb) {
            frappe.msgprint({
                title: __('Validation Error'),
                indicator: 'red',
                message: __('Please select ULB first.')
            });
            return; // Exit if ULB is not selected
        }
        // Check if Ward is selected only if other filters are empty
        if (!selectedWard && isOtherFiltersEmpty()) {
            frappe.msgprint({
                title: __('Validation Error'),
                indicator: 'red',
                message: __('Please select Ward first')
            });
            return; // Exit if Ward is not selected and other filters are empty
        }
        currentPage = 1; // Reset to first page on new search
        // Show loader and disable the button
        loader.show();
        $('#search_btn').prop('disabled', true);

        const d2dIdValue = page.d2d_id.get_value();
// console.log("D2D ID being sent to backend:", d2dIdValue); // Log the argument

        frappe.call({
            method: "door_to_door.utils.datautility.get_bad_demand",
            args: { d2did: d2dIdValue  },
            
            callback: function(r) {
                // console.log("Server response:", r); // Log the server response

                if (r.message && r.message.length > 0) {
                    issueD2DIds = r.message.map(record => String(record.d2did)); // Convert to string and store the D2D IDs with issues
                    // console.log("Stored Issue D2D IDs as strings:", issueD2DIds); // Log the stored IDs for verification

                    // Store the D2D IDs with issues
                }
                fetch_results();
                
            },
           
        });
    });
    function isOtherFiltersEmpty() {
        return !page.d2d_id.get_value() &&
               !page.old_door_to_door_id.get_value() &&
               !page.property_id.get_value() &&
               !page.old_property_id.get_value() &&
               !page.samagra_id.get_value() &&
               !page.mobile_number.get_value() &&
               !page.zone.get_value() &&
               !page.colony.get_value() &&
               !page.address.get_value() &&
               !page.consumer_name.get_value() &&
               !page.rental_id.get_value();
    }
    function fetch_results() {
        const filters = {
            d2d_id: page.d2d_id.get_value(),
            select_cityulb_name: page.select_cityulb_name.get_value(),
            property_id: page.property_id.get_value(),
            samagra_id: page.samagra_id.get_value(),
            old_door_to_door_id: page.old_door_to_door_id.get_value(),
            old_property_id: page.old_property_id.get_value(),
            mobile_number: page.mobile_number.get_value(),
            ward: page.ward.get_value(),
            zone: page.zone.get_value(),
            colony: page.colony.get_value(),
        };
        const start = (currentPage - 1) * resultsPerPage;
        frappe.call({
            method: "door_to_door.controllers.queries.get_connections_from_mappings",
            args: {
                filters: JSON.stringify(filters),
                start: start,
            },
            callback: function(r) {
                if (r && r.message && r.message.connections) {
                    allResults = r.message.connections; // Store all results
                    totalResults = r.message.total_count; // Total count of results
                    display_results(allResults); // Display results for the current page
                } else {
                    display_no_results_message(); // Show message if no results
                }
                // Hide loader and enable the button after results are processed
                loader.hide();
                $('#search_btn').prop('disabled', false);
            },
            error: function(err) {
                console.error(err);
                frappe.msgprint({
                    title: __('Error'),
                    indicator: 'red',
                    message: __('An error occurred while trying to fetch data. Please try again.')
                });
                // Hide loader and enable the button on error
                loader.hide();
                $('#search_btn').prop('disabled', false);
            }
        });
    }
    function display_results(results) {
        // console.log("Results array:", results); // Log the entire results array

        $('.result-container').remove(); 
        $('.no-results-message').remove(); 
        const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(page.body);
        result_container.append(loader); 
        if (results.length === 0) {
            display_no_results_message(); 
            return;
        }
        const table = $(
            
            `
              <style>
            .table thead {
                background-color: #eef2ff;
            }
            .table tbody tr:hover {
                background-color: #f5f5f5;
                cursor:pointer;
            }
            .table tbody tr.issue-row {
                background-color: #ffcccc; /* Light red background for issue rows */
            }
        </style>
        <table class="table table-bordered" style="border-collapse: separate; border-spacing: 0; border-radius: 9px; overflow: hidden; border: 1px solid #D9D9D9;">
                <thead>
                    <tr>
                        <th style="border: none; text-align: center;">Consumer ID</th>
                        <th style="border: none; text-align: center;">Old D2D ID</th>
                        <th style="border: none; text-align: center;">Name</th>
                        <th style="border: none; text-align: center;">Address</th>
                        <th style="border: none; text-align: center;">Ward</th>
                        <th style="border: none; text-align: center;">Zone</th>
                        <th style="border: none; text-align: center;">Colony</th>
                        <th style="border: none; text-align: center;">Mobile No.</th>
                        <th style="border: none; text-align: center;">Property Type</th>
                        <th style="border: none; text-align: center;">Connection Usage Sub Type</th>
                        <th style="border: none; text-align: center;">Rate Zone</th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>`
        ).appendTo(result_container);
        results.forEach(result => {
            // console.log("Result object:", result); // Log each result object
            
            const d2did = String(result.name).trim(); // Convert to string and trim spaces
            // console.log("Checking D2D ID:", d2did);


            // console.log("Issue D2D IDs:", issueD2DIds);

            const isIssue = d2did && issueD2DIds.includes(d2did); 
            // console.log(`D2D ID: ${d2did}, Is Issue: ${isIssue}`);

            const rowClass = isIssue ? 'issue-row' : ''; // Apply 'issue-row' class if there's an issue
            const row = $(`
                <tr class="${rowClass}">
                    <td style="border: none; text-align: center;">${result.name || ""}</td>
                    <td style="border: none; text-align: center;">${result.old_door_to_door_id || ""}</td>
                    <td style="border: none; text-align: center;">${result.applicant_name_in_english || ""}</td>
                    <td style="border: none; text-align: center;">${result.house_number_in_english || ""}</td>
                    <td style="border: none; text-align: center;">${result.ward || ""}</td>
                    <td style="border: none; text-align: center;">${result.zone || ""}</td>
                    <td style="border: none; text-align: center;">${result.colony || ""}</td>
                    <td style="border: none; text-align: center;">${result.mobile_number || ""}</td>
                    <td style="border: none; text-align: center;">${result.property_type || ""}</td>
                    <td style="border: none; text-align: center;">${result.connection_type || ""}</td>
                    <td style="border: none; text-align: center;">${result.rate_zone || ""}</td>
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
                    d2d_id: d2did,
                    has_issues: isIssue ? '1' : '0'
                });

                const newUrl = `/app/cash-desk/new-cash-desk-${random_string}?${params.toString()}`;
                window.location.href = newUrl; 
            });
        });
        createPaginationControls(result_container); // Create pagination controls after displaying results
    }
    function createPaginationControls(container) {
        $('.pagination-controls').remove(); // Clear existing controls
        const paginationContainer = $('<div class="pagination-controls" style="text-align: center; margin-top: 20px;"></div>').appendTo(container);
        // Previous button
        const prevButton = $('<button class="btn btn-secondary" id="prev_btn" style="margin-right: 10px; width: 120px; height: 35px;">Previous</button>').appendTo(paginationContainer);        prevButton.prop('disabled', currentPage === 1);
        // Next button with dynamic count
        const nextButton = $('<button class="btn btn-secondary" id="next_btn" style=" width: 120px; height: 35px;">Next</button>').appendTo(paginationContainer);
        nextButton.prop('disabled', totalResults <= currentPage * resultsPerPage);
        // Event listeners for pagination buttons
        $('#prev_btn').on('click', function() {
            if (currentPage > 1) {
                currentPage--;
                fetch_results();
            }
        });
        $('#next_btn').on('click', function() {
            if (totalResults > currentPage * resultsPerPage) {
                currentPage++;
                fetch_results();
            }
        });
    }
    function display_no_results_message() {
        if ($('.no-results-message').length === 0) {
            $('<div class="no-results-message" style="text-align: center; margin: 20px;">No results found.</div>').appendTo(page.body);
        }
    }
    // Clear button functionality
    $('#clear_btn').on('click', function(event) {
        event.preventDefault(); // Prevent default action
        filters.forEach(filter => {
            page[filter.fieldname].set_value('');
        });
        currentPage = 1; // Reset to first page
        allResults = [];
        totalResults = 0;
        $('.result-container').remove(); // Clear previous results
        $('.no-results-message').remove(); // Clear existing no-results message
    });
};