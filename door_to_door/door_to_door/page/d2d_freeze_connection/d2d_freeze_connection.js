frappe.pages['d2d-freeze-connection'].on_page_show = function(wrapper) {
    $(wrapper).empty();
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Freeze Connection',
        single_column: true
    });


    $(page.body).addClass("page-layout-main-section");

    // Initialize pagination properties
    page.current_page = 1;
    page.limit = 20;
    // page.max_pages = 5; // Set as per the maximum allowed pages

    //pre filled ulb
    rental_tax.set_default_ulb(page,'ulb')


    const filters = [
        {
        fieldname: "action_type", label: __("Type"), fieldtype: "Select", reqd: true,options: [
            { value: "Freeze", label: "Freeze" },
            { value: "Unfreeze", label: "Unfreeze" }],
        },
        { fieldname: "select_cityulb_name", label: __("ULB"), fieldtype: "Link", reqd: true, options: "ULB" },
        { fieldname: "name", label: __("Door to Door ID"), fieldtype: "Data" },
        { fieldname: "old_door_to_door_id", label: __("Old Door to Door ID"), fieldtype: "Data" },
        { fieldname: 'ward', label: __('Ward'), fieldtype: 'Link', options: 'Ward', get_query: function () {
            return {
                query: "property_tax.controllers.queries.get_ward_filter",
                filters: {
                    "ulb_city_code": page.select_cityulb_name.get_value()
                }
            };
        }},
        { fieldname: 'zone', label: __('Zone'), fieldtype: 'Link', options: 'Zone', get_query: function () {
            return {
                query: "property_tax.controllers.queries.get_zone_filter",
                filters: {
                    "ulb_city_code": page.select_cityulb_name.get_value()
                }
            };
        }},
        {
            fieldname: 'colony', label: __('Colony'), fieldtype: 'Link', options: 'Colony', get_query: function () {
                return {
                    query: "property_tax.controllers.queries.get_colony_filter",
                    filters: {
                        "ward": page.ward.get_value(),
                        "ulb_city_code": page.select_cityulb_name.get_value()
                    }
                };
            }
        },
        { fieldname: "applicant_name_in_english", label: __("Consumer Name"), fieldtype: "Data" },
        { fieldname: "mobile_number", label: __("Mobile No"), fieldtype: "Data" },
        { fieldname: "property_id", label: __("Property ID"), fieldtype: "Data" },
        { fieldname: "old_property_id", label: __("Old Property ID"), fieldtype: "Data"} 
    ];
    const filterGroup = $('<div class="row"></div>').appendTo(page.body);
    const filterFields = {};
    
    filters.forEach((filter) => {
        const fieldWrapper = $('<div class="col-md-3"></div>').appendTo(filterGroup);
        const field = frappe.ui.form.make_control({
            df: filter,
            parent: fieldWrapper,
            render_input: true,
        });
        field.refresh();
        
        
        // Mobile number not more than 10 digits and not contains any character
        if (filter.fieldname === "mobile_number") {
            $(field.$input).on("input", function () {
                const sanitizedValue = $(this).val().replace(/\D/g, "").substring(0, 10);
                $(this).val(sanitizedValue);
            });
        }
        
        
        filterFields[filter.fieldname] = field;
        page[filter.fieldname] = field;
        
    });
    page.action_type.set_value("Freeze")
    


    const buttonGroup = $(`
        <div class="form-group row mt-4">
            <div class="col-sm-12 text-right">
                <button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>
                <button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>
            </div>
        </div>
    `).appendTo(page.body);

    $("#search_btn").on("click", () => {
        const ulb = page.select_cityulb_name.get_value();
        if (!ulb) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select ULB first.')
            });
            return;
        }
        const filters = getFilterValues(filterFields);
        searchDoorToDoor(filters, page.current_page);
    });

    $("#clear_btn").on("click", () => {
        clearFilters(filterFields);
    });

    function getFilterValues(filters) {
        return Object.fromEntries(
            Object.entries(filters).map(([key, field]) => [key, field.get_value()]).filter(([, value]) => value)
        );
    }

    function clearFilters(filters) {
        Object.values(filters).forEach((field) => field.set_value(""));
        clearResults();
    }

    function clearResults() {
        page.body.find(".result-container").remove();
    }

    function displayResults(results, currentPage) {
        clearResults();
        const resultContainer = $('<div class="result-container"></div>').appendTo(page.body);
        resultContainer.css({ overflowX: "auto",  });
        
        const columns = [
            // { id: "index", name: "#", width: 50, format: (value, row) => ((currentPage - 1) * page.limit) + row.meta.rowIndex + 1 },
            { id: "name", name: __("Consumer ID"), width: 150, format: (value) => `<a href="#" class="d2d-id-link" data-id="${value}">${value}</a>` },
            { id: "old_door_to_door_id", name: __("Old ID"), width: 150,editable: false },
            { id: "applicant_name_in_english", name: __("Name"), width: 150,editable: false },
            { id: "owner_address", name: __("Address"), width: 200,editable: false },
            { id: "ward", name: __("Ward"), width: 100, editable: false},
            { id: "zone", name: __("Zone"), width: 100,editable: false},
            { id: "colony", name: __("Colony"), width: 150,editable: false},
            { id: "connection_type", name: __("Connection Type"), width: 150,editable: false },
            { id: "usage_factor", name: __("Usage Type"), width: 150,editable: false },
            { id: "rate_zone", name: __("Rate Zone"), width: 200,editable: false },
            { id: "usage_factor_quantity", name: __("Quantity(In Ton, KG, Area)"), width: 200 }, // Updated column
        ];
		// Validation for mobile number
		results.forEach(result => {
            
			if (result.mobile_number) {
				result.mobile_number = result.mobile_number.replace(/\D/g, "").substring(0, 10);
			}
		});
    
        const dataTable = new frappe.DataTable(resultContainer[0], {
            columns: columns,
            data: results,
            layout: "fixed",
            serialNoColumn: false,
            noDataMessage: "No Door To Door data found",
        });

        resultContainer.on("click", ".d2d-id-link", (e) => {
            e.preventDefault();
            const d2dId = $(e.currentTarget).data("id");
            console.log("page.action_type.get_value() :", page.action_type.get_value());
            
            frappe.new_doc("D2D Freeze", { door_to_door_id: d2dId, action_type: page.action_type.get_value()});
        });
    
        const pagination_controls = $(`
            <div class="pagination-controls text-center mt-4">
                <button class="btn btn-secondary" id="prev_page">Previous</button>
                <button class="btn btn-secondary" id="next_page">Next</button>
            </div>
        `).appendTo(resultContainer);
        
        $("#prev_page").on("click", function () {
            if (page.current_page > 1) {
                page.current_page--; // Decrease the current page
                searchDoorToDoor(getFilterValues(filterFields), page.current_page); // Call search with updated page
            }
        });
        
        $("#next_page").on("click", function () {
            page.current_page++; // Increase the current page
            searchDoorToDoor(getFilterValues(filterFields), page.current_page); // Call search with updated page
        });
        
    }
    function searchDoorToDoor(filters, currentPage) {
        clearResults();
    
        // Calculate the `start` based on currentPage and page.limit
        const start = (currentPage - 1) * page.limit;    
        frappe.call({
            method: "door_to_door.door_to_door.page.d2d_freeze_connection.d2d_freeze_connection.get_d2d_connections",
            args: {
                filters: filters,
                start: start, // Pass the correct offset
                limit: page.limit, // Limit number of records per page
            },
            freeze: true,
            callback: (r) => {
                if (r.message) {
                    displayResults(r.message, currentPage);
                } else {
                    displayNoResultsMessage();
                }
            },
            error: () => {
                frappe.msgprint(__("An error occurred while searching. Please try again."));
            },
        });
    }
    

    function displayNoResultsMessage() {
        $('<div class="result-container"><div>No Door To Door data found.</div></div>')
            .css({ textAlign: "center", padding: "20px", color: "#000", backgroundColor: "#EEF2FF", borderRadius: "5px" })
            .appendTo(page.body);
    }
};