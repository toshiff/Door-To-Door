frappe.pages['d2d_mis_consumer_arr'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Consumer List',
		single_column: true
	});
	const filters = [
        { fieldname: "from_date",  label: __("From Date"),fieldtype: "Date",reqd: true,placeholder: 'Date'},
		{ fieldname: "to_date",  label: __("To Date"), fieldtype: "Date",  reqd: true,placeholder: 'Date' },
		{ fieldname: "zone", label: __("Zone"), fieldtype: "Link", options: "Zone", reqd: false ,placeholder: 'Zone'},
	    { fieldname: "ward", label: __("Ward"), fieldtype: "Link", options: "Ward", reqd: false,placeholder: 'Ward' },
    ];
	frappe.require('/assets/door_to_door/js/d2d_report_builder.js', function (){
		const button_wrapper = frappe.d2d_commonPage.filters_load(page,filters)
		$(document).on('click', '.search-btn', function () {
			const filters_data = frappe.d2d_commonPage.get_filter_values(page, filters);
			let method = "door_to_door.door_to_door.page.d2d_mis_consumer_arr.d2d_mis_consumer_arr.get_consumer_record"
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
					let table_title = "Consumer List with Arrear";
					const table_wrapper = frappe.d2d_commonPage.render_table(page, table_title);
		
					const table = $('.total-section').html($(frappe.render_template('consumer_list', { table_data: data }))).appendTo(table_wrapper);
					frappe.d2d_commonPage.downloadFunctionality(table_title);
				}
			});
		});
		
	});
}
function handleRowClick(event) {
    row1 = event.currentTarget;
    const d2d_id = row1.getAttribute('data-d2d_id');
	let data = frappe.d2d_commonPage.get_data();
	const results = getAllDataByD2DId(d2d_id, data.data);
	
	let dialog = new frappe.ui.Dialog({
        title: 'Total',
        fields: [
            {
                fieldtype: 'HTML',
                fieldname: 'html_field'
            }
        ]
    });
    dialog.$wrapper.find('.modal-dialog').css({
        "max-width": "85%",
        "height": "50vh",
    });
    dialog.$wrapper.find('.modal-header').hide();
    dialog.fields_dict.html_field.$wrapper.html(frappe.render_template("preview",{data:results}));
    dialog.show();
    dialog.$wrapper.on('click', '.close-btn', function() {
        dialog.hide();
    });
}
function getAllDataByD2DId(d2d_id, data) {
	const result = data.find(item => item.d2d_id === d2d_id);
	if (result) {
        delete result._index; // Remove the _index column
    }
    return result
}