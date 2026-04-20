frappe.pages['d2d-online-payment-c'].on_page_load = function(wrapper) {
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Online Payment Collection Report',
        single_column: true
    });
    
    page.start = 0;
    page.clear_actions();
    page.clear_menu();
    page.clear_custom_actions();
    
    const nocPage = $('<div class="layout-main-section page-layout-main-section"></div>').appendTo(page.body);
    $('<h4 class="form-section-heading">Search Criteria</h4>').appendTo(nocPage);
    
    const ulb_filter = [
        {
            fieldname: "ulb",
            label: __("ULB"),
            fieldtype: "Link",
            options: "ULB",
            reqd: true,
        },
        {
            fieldname: "from_date",
            label: __("From Date"),
            fieldtype: "Date",
            reqd: true,
        },
        {
            fieldname: "to_date",
            label: __("To Date"),
            fieldtype: "Date",
            reqd: true,
        }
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
        const ulb = page.ulb.get_value();
        if (!ulb) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select ULB first.')
            });
            return;
        }
        filters.from_date = page.from_date.get_value();
        filters.to_date = page.to_date.get_value();
        filters['ulb'] = ulb;

        search_Door_to_Door(filters, page);
    });

    $('#clear_btn').on('click', function() {
        page.body.find('.result-container').remove();
        ulb_filter.forEach(filter => {
            page[filter.fieldname].set_value('');
        });
    });
}

function display_no_results_message(page) {
    const nocPage = page.body.find('.layout-main-section.page-layout-main-section');
    const result_container = $('<div class="result-container"></div>').appendTo(nocPage);
    $('<div>No Door to Door data found based on the selected filter.</div>').css({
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



function search_Door_to_Door(filters, page) {
    page.body.find('.result-container').remove();
    frappe.call({
		method: 'door_to_door.door_to_door.page.d2d_online_payment_c.d2d_online_payment_c.get_d2d_payment_collection_details',
		args: { filters: JSON.stringify(filters) },
		callback: function(r) {
			if (r.message ) {
				const results = r.message;
				display_results(results, page);
			} else {
				console.warn("No results found or results undefined.");
				display_no_results_message(page);
			}
		}
	});
	
}
function display_results(results, page) {
    if (!Array.isArray(results) || results.length === 0) {
        display_no_results_message(page);
        return;
    }

    const nocPage = page.body.find('.layout-main-section.page-layout-main-section');
    const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);
    const headerWrapper = $('<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;"></div>').appendTo(result_container);
    const tableTitle = $('<h3 style="margin: 0; font-family: Poppins, sans-serif; font-size: 16px; color: var(--primary);"><u>Consumer List</u></h3>').appendTo(headerWrapper);
    const downloadButtonsWrapper = $('<div style="display: flex; justify-content: flex-end;"></div>').appendTo(headerWrapper);
    const downloadPdfButton = $(
        `<button class="btn btn-sm btn-primary" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;">
            <img src="/assets/door_to_door/images/pdf_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
            Download
        </button>`
    ).appendTo(downloadButtonsWrapper);

    const downloadExcelButton = $(
        `<button class="btn btn-sm btn-primary" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;">
            <img src="/assets/door_to_door/images/execl_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
            Download
        </button>`
    ).appendTo(downloadButtonsWrapper);

    // Columns Definition
    const columns = [
        { name: 'User Name' },
        { name: 'Receipt Number' },
        { name: 'Receipt Date' },
        { name: 'Total Amount' },
        { name: 'Door to Door ID' },
        { name: 'Consumer Name' },
        { name: 'Ward' },
        { name: 'Zone' },
        { name: 'Colony' },
        { name: 'Mobile Number' },
        { name: 'Current Fee' },
        { name: 'Arrear Fees' },
        { name: 'Arrear Total' },
        { name: 'Current Total' },
    ];

    // Table Wrapper
    const tableDiv = $('<div></div>').appendTo(result_container);
    tableDiv.html(`
        <div class="datatable-container" style="max-height: 400px; overflow-y: auto; margin: 0; border-radius: 10px; border: 1px solid #ddd; width: 100%;">
            <table class="table" style="width: 100%; border: none; border-radius: 10px; margin: 0;">
                <thead>
                    <tr style="background-color: #EEF2FF; color: black;">
                        ${columns.map(col => `<th style="padding: 8px; text-align: center;">${col.name}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${results.map(result => `
                        <tr>
                            <td style="padding: 8px; text-align: center;">${result.full_name || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.name || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.posting_date || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.total_fees_amount || '0.0'}</td>
                            <td style="padding: 8px; text-align: center;">${result.d2did || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.applicant_name_in_english || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.ward_name || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.zone_name || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.colony || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.mobile_number || 'N/A'}</td>
                            <td style="padding: 8px; text-align: center;">${result.total_balance_fees || '0.0'}</td>
                            <td style="padding: 8px; text-align: center;">${result.total_arrear_fees || '0.0'}</td>
                            <td style="padding: 8px; text-align: center;">${result.total_arrear_balance || '0.0'}</td>
                            <td style="padding: 8px; text-align: center;">${result.total_arrear_balance + result.total_balance_fees || '0.0'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `);
	downloadPdfButton.on('click', function() {
		const headers = [];
		result_container.find('table thead th').each(function() {
			headers.push($(this).text());
		});
	
		const tableData = [];
		result_container.find('table tbody tr').each(function() {
			const rowData = [];
			$(this).find('td').each(function() {
				rowData.push($(this).text());
			});
			tableData.push(rowData);
		});
	
		const fromDate = page.from_date.get_value(); 
		const toDate = page.to_date.get_value();
		const ulb = results.length > 0 ? results[0].combined_ulb : 'Unknown ULB'; 
		const title = "Door To Door Online Payment Collection Report";
		downloadPDF(headers, tableData, 'pdf', fromDate, toDate, title, ulb);
	});
	
	downloadExcelButton.on('click', function() {
		const headers = [];
		result_container.find('table thead th').each(function() {
			headers.push($(this).text().trim());
		});
	
		const tableData = [];
		result_container.find('table tbody tr').each(function() {
			const rowData = [];
			$(this).find('td').each(function() {
				rowData.push($(this).text().trim());
			});
			tableData.push(rowData);
		});

		const wsData = [headers, ...tableData];
		const wb = XLSX.utils.book_new();
		const ws = XLSX.utils.aoa_to_sheet(wsData);
		XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
		XLSX.writeFile(wb, 'Door To Door Online Payment Collection Report.xlsx');
	});
	
	

    function downloadPDF(headers, tableData, format, fromDate, toDate, title, ulb) {
        if (format === 'pdf') {
            const htmlContent = `
                <div style="text-align: center;">
                    <img src="/assets/door_to_door/images/logo.png" style="max-width: 80px; height: auto; display: block; margin: 0 auto;" />
                </div>
                <div style="font-size: 11px; font-weight: bold; color: var(--primary); text-align: center; margin-top: 10px;">
                    ${ulb}
                </div>
                <div style="font-size: 11px; font-weight: bold; color: var(--primary); text-align: center; margin-top: 10px;">
                    ${title}
                </div>
                <div style="text-align: center; font-size: 10px; margin-bottom: 10px;">
                    From Date: ${fromDate}   To Date: ${toDate}
                </div>
                <table style="width: 100%; border: 1px solid #ddd; border-collapse: collapse; table-layout: auto;">
                    <thead>
                        <tr style="background-color: #EEF2FF; color: black; font-size: 8px;">
                            ${headers.map(header => `<th style="padding: 8px; text-align: center; border: 1px solid #ddd; word-break: break-word; font-size: 8px;">${header}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${tableData.map(row => `
                            <tr style="background-color: white; font-size: 8px;">
                                ${row.map(cell => `<td style="padding: 8px; text-align: center; border: 1px solid #ddd; word-break: break-word; font-size: 8px;">${cell || 'N/A'}</td>`).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
    
            const currentDate = new Date();
            const currentFormattedDate = currentDate.toLocaleDateString('en-GB').replace(/\//g, '-');
    
            const printSettings = {
                orientation: 'Portrait',
                report_name: `${title}(${currentFormattedDate}).pdf`,
                page_size: 'A4', // Ensure it's A4
                margin: { top: 20, left: 20, right: 20, bottom: 20 } // Add margins to avoid overflow
            };
            frappe.render_pdf(htmlContent, printSettings);
        }
    }
    
}
