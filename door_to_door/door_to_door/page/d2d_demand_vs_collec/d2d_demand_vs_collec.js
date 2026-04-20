frappe.pages['d2d_demand_vs_collec'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Demand vs Collection',
		single_column: true
	});
	// frappe.d2d_commonPage.filters = [
	const filters = [
        { fieldname: "from_date",  label: __("From Date"),fieldtype: "Date",reqd: true,placeholder: 'Date'},
		{ fieldname: "to_date",  label: __("To Date"), fieldtype: "Date",  reqd: true,placeholder: 'Date'},
		{ fieldname: "credit_type", label: __("Mode Of Payment"),fieldtype: "Select", options: "\nCash Payment\nOnline Mobile Payment\nPOS Payment\nCheque Payment", reqd: false ,placeholder: 'Select'},
        { fieldname: "zone", label: __("Zone"), fieldtype: "Link", options: "Zone", reqd: false ,placeholder: 'Zone'},
	    { fieldname: "ward", label: __("Ward"), fieldtype: "Link", options: "Ward", reqd: false,placeholder: 'Ward' },
		{ fieldname: "fiscal_year", label: __("Year"), fieldtype: "Link", options: "Fiscal Year", reqd: false,placeholder: 'Select' }
    ];
	
	const filter_names = filters.map((filter) => filter.fieldname);

	frappe.require('/assets/door_to_door/js/d2d_report_builder.js', function (){
		const button_wrapper = frappe.d2d_commonPage.filters_load(page,filters)
		
		$('.search-btn').on('click', function () {
            const filters_data = frappe.d2d_commonPage.get_filter_values(page,filters)
            let method = "door_to_door.door_to_door.page.d2d_demand_vs_collec.d2d_demand_vs_collec.get_record"

			frappe.d2d_commonPage.fetch_data(page, filters_data, method).then((data) => {

		
				const existingResultContainer = page.body.find('.total-collection');
				existingResultContainer.remove(); 
				const existingtotalResultContainer = page.body.find('.total-section');
				existingtotalResultContainer.remove(); 
				let totalSection = $(page.body).find('.total-section');
			
				if (data.data.length === 0) {
					if (totalSection.length === 0) {
						totalSection = $('<div class="total-section"></div>').appendTo(page.body);
					}
				
					totalSection.html('');
					const resultContainer = $('<div class="cash-total-section"></div>').appendTo(totalSection);
					$('<div>No Door To Door Data Found Based On The Selected Filter.</div>').css({
						'text-align': 'center',
						'font-weight': 'bold',
						'padding': '50px',
						'color': '#333',
						'background-color': '#f8f9fa',
						'border': '1px solid #ddd',
						'border-radius': '10px',
						'margin-top': '30px'
					}).appendTo(resultContainer);
				} else {
					frappe.d2d_commonPage.store_data(data);
				let table_title = "Zone/Ward wise Report"
				const table_wrapper = frappe.d2d_commonPage.render_table(page,table_title);
				
				const table =$('.total-section').html($(frappe.render_template('zone_wise_report',{table_data:data}))).appendTo(table_wrapper);
					
				}

				
				$('.zone-row').on('click', function () {
					// debugger;
					const primaryKey = $(this).data("id");
					filters_data["zone"] = primaryKey;
					
					let method = "door_to_door.door_to_door.page.d2d_demand_vs_collec.d2d_demand_vs_collec.get_zone_wise_records"
					
					const table_wrapper1 = frappe.d2d_commonPage.fetch_data(page, filters_data, method).then((data) => {
						frappe.d2d_commonPage.store_data(data);
						let table_title = 'Report for selected zone'
						// const table_wrapper = frappe.d2d_commonPag e.render_table(page,table_title);
						const table =$('.total-section').html($(frappe.render_template('detailed_table',{table_data:data}))).appendTo(table_wrapper);
					});
				});
				// console.log("Download functionality");

				frappe.d2d_commonPage.downloadFunctionality(table_title);
				
			})
			
        });
		
});
}