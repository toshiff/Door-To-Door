frappe.pages['d2d-collection-repor'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Zone/Ward Wise Collection Report',
		single_column: true
	});

	page.start = 0;
    page.clear_actions();
    page.clear_menu();
    page.clear_custom_actions();
    const nocPage = $('<div class="layout-main-section page-layout-main-section"></div>').appendTo(page.body);
    $('<h4 class="form-section-heading">Search Criteria</h4>').appendTo(nocPage);
    const filter = [
		{ fieldname: "from_date",  label: __("From Date"),fieldtype: "Date",reqd: true,placeholder: 'Select Date'},
		{ fieldname: "to_date",  label: __("To Date"), fieldtype: "Date",  reqd: true ,placeholder: 'Select Date'},
        { fieldname: "zone", label: __("Zone"), fieldtype: "Link", options: "Zone", reqd: false,placeholder: 'Select'},
	    { fieldname: "ward", label: __("Ward"), fieldtype: "Link", options: "Ward", reqd: false,placeholder: 'Select'},
    ];

    const ulb_group = $('<div class="row"></div>').appendTo(nocPage);
    filter.forEach(filter => {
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
		const from_date = page.from_date.get_value();
		const to_date = page.to_date.get_value();
		const zone = page.zone.get_value();
		const ward = page.ward.get_value();
		const ulb = page.ulb.get_value();

		if (!from_date || !to_date) {
			frappe.msgprint(__('Please fill From Date and To Date'));
			return;
		}

		if (from_date > to_date) {
			frappe.msgprint('From Date cannot be greater than To Date');
			return;
		}

		frappe.call({
			method: 'door_to_door.door_to_door.page.d2d_collection_repor.d2d_collection_repor.get_ward_zone_collection',
			args: {
				from_date: from_date,
				to_date: to_date,
				zone: zone,
				ulb: ulb,
				ward:ward
			},
			freeze: true,
			freeze_message: "Searching Result...",
			callback: function (r) {
				console.log(r.message);
				if (r.message) {
					const results = r.message.records || [];
					display_results(results, page);
				} else {
					display_no_results_message(page);
				}
			}
			
		});
    });
    $('#clear_btn').on('click', function() {
        page.body.find('.result-container').remove();
        filter.forEach(filter => {
            page[filter.fieldname].set_value('');
        });
    });
}

function display_results(results, page) {
 
    function downloadPDF(headers, tableData, format, fromDate, toDate,tital) {
        if (format === 'pdf') {
            const htmlContent = `
                <div style="text-align: center;">
                    <img src="/assets/door_to_door/images/logo.png" style="max-width: 80px; height: auto; display: block; margin: 0 auto;" />
                </div>
                <div style="font-size: 11px; font-weight: bold; color: var(--primary); text-align: center; margin-top: 10px;">
                   ${tital}
                </div>
                <div style="text-align: center; font-size: 11px; margin-bottom: 10px;">
                    From Date: ${fromDate}  To Date: ${toDate}
                </div>
                <table style="width: 100%; border: 1px solid #ddd; border-collapse: collapse;">
                    <thead>
                        <tr style="background-color: #EEF2FF; color: black;">
                            ${headers.map(header => `<th style="padding: 8px; text-align: center; border: 1px solid #ddd; word-break: break-word; font-size: 8px;">${header}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${tableData.map(row => `
                            <tr style="background-color: white;">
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
                report_name: `${tital}(${currentFormattedDate}).pdf`,
            };
            frappe.render_pdf(htmlContent, printSettings);
        }
    }
    


    const nocPage = page.body.find('.layout-main-section.page-layout-main-section');
    page.body.find('.result-container').remove();
    const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);

    const table_container = $('<div class="transaction-table" style="margin-bottom: 50px;"></div>').appendTo(result_container);
    const headerWrapper = $('<div class="transaction-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; width: 100%;"></div>').appendTo(result_container);
    const collectionTitle = $('<div style="font-size: 16px; font-weight: bold; color: var(--primary); flex-grow: 1;"><u>Zone/Ward Wise Report</u></div>').appendTo(headerWrapper);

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

    const tableDiv = $('<div class="datatable-container" style="background-color: white; padding: 20px; margin-top: 20px; display: none;"></div>').appendTo(result_container);

    const columns = [
        { name: "Zone", id: "zone"},
        { name: "Ward", id: "ward",},
        { name: "Receipt Count", id: "record_count" },
        { name: "Collection Amount", id: "total_amount"}
    ];

    tableDiv.html(`
        <div class="datatable-container" style="max-height: 400px; overflow-y: auto; margin: 0; border-radius: 10px; border: 1px solid #ddd; width: 100%;">
            <table class="table" style="width: 100%; border: none; border-radius: 10px; margin: 0;">
                <thead>
                    <tr style="background-color: #EEF2FF; color: black;">
                        ${columns.map(col => `<th style="padding: 8px; text-align: center;">${col.name}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${results.map(item => `
                        <tr style="background-color: white; cursor: pointer;" class="clickable-row" data-zone="${item.zone}" data-ward="${item.ward}" data-record-count="${item.record_count}" data-total-amount="${item.total_amount}">
                            <td style="padding: 8px; text-align: center;">${item.zone_name || "N/A"}</td>
                            <td style="padding: 8px; text-align: center;">${item.ward_name || "N/A"}</td>
                            <td style="padding: 8px; text-align: center;">${item.record_count || "0.0"}</td>
                            <td style="padding: 8px; text-align: center;">${item.total_balance_credit || "0.0"}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `);
    tableDiv.show();


    downloadPdfButton.on('click', function() {

        const headers = columns.map(col => col.name);
        const tableData = results.map(item => [
            item.zone_name,
            item.ward_name,
            item.record_count,
            item.total_balance_credit
        ]);
    
        const fromDate = page.from_date.get_value(); 
        const toDate = page.to_date.get_value();
        tital ="Door To Door Zone/Ward Wise Collection Report "
        
        downloadPDF(headers, tableData, 'pdf', fromDate, toDate,tital);
    });
    
    downloadExcelButton.on('click', function() {
        downloadExcel(tableDiv.find('table'));
    });
    
    function downloadExcel(table) {
        const headers = [];
        const tableData = [];
    
        // Get headers
        table.find('thead th').each(function() {
            headers.push($(this).text().trim());
        });
    
        // Get rows and cells
        table.find('tbody tr').each(function() {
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
        XLSX.writeFile(wb, 'Door To Door Zone/Ward Wise Collection Report.xlsx');
    }
    
    
    const secondTableContainer = $('<div class="second-table-container" style="background-color: white; padding: 20px; margin-top: 20px; display: none;"></div>').appendTo(result_container);
    tableDiv.on('click', '.clickable-row', function () {
        const ward = $(this).data('ward');
        const from_date = page.from_date.get_value();
        const to_date = page.to_date.get_value();
        const ulb = page.ulb.get_value();
    
        frappe.call({
            method: "door_to_door.door_to_door.page.d2d_collection_repor.d2d_collection_repor.get_ward_zone_details",
            args: {
                from_date: from_date,
                to_date: to_date,
                ward: ward,
                ulb: ulb
            },
            callback: function (r) {
                if (r.message) {
                    const d2d_details = r.message.records || [];
    
                    if (secondTableContainer.prev('.title-and-buttons-wrapper').length === 0) {
                        const TitleAndButtonsWrapper = $('<div class="title-and-buttons-wrapper" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;"></div>');
                        const TableTitle = $('<h3 style="font-size: 16px; font-weight: bold; color: var(--primary); flex-grow: 1;"><u>Report For Selected Zone or Ward</u></h3>').appendTo(TitleAndButtonsWrapper);
                        const ButtonsWrapper = $('<div style="display: flex; align-items: center;"></div>').appendTo(TitleAndButtonsWrapper);
                        const PdfButton = $(
                            `<button class="btn btn-sm btn-primary download-pdf-btn" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;">
                                <img src="/assets/door_to_door/images/pdf_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
                                Download
                            </button>`
                        ).appendTo(ButtonsWrapper);
    
                        const ExcelButton = $(
                            `<button class="btn btn-sm btn-primary download-excel-btn" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;">
                                <img src="/assets/door_to_door/images/execl_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
                                Download
                            </button>`
                        ).appendTo(ButtonsWrapper);
    
                        secondTableContainer.before(TitleAndButtonsWrapper);
                    }
    
                    secondTableContainer.html(`
                        <div class="datatable-container" style="max-height: 400px; overflow-y: auto; margin: 0; border-radius: 10px; border: 1px solid #ddd; background-color: #f9f9f9; width: 100%;">
                            <table class="table" style="width: 100%; border: none; border-radius: 10px; margin: 0;">
                                <thead>
                                    <tr style="background-color: #EEF2FF; color: black;">
                                        <th style="padding: 8px; text-align: center;">ULB</th>
                                        <th style="padding: 8px; text-align: center;">Ward</th>
                                        <th style="padding: 8px; text-align: center;">Zone</th>
                                        <th style="padding: 8px; text-align: center;">Receipt Number</th>
                                        <th style="padding: 8px; text-align: center;">Receipt Date</th>
                                        <th style="padding: 8px; text-align: center;">Total Amount</th>
                                        <th style="padding: 8px; text-align: center;">Collection Type</th>
                                        <th style="padding: 8px; text-align: center;">Door to Door ID</th>
                                        <th style="padding: 8px; text-align: center;">Consumer Name</th>
                                        <th style="padding: 8px; text-align: center;">Colony</th>
                                        <th style="padding: 8px; text-align: center;">Address</th>
                                        <th style="padding: 8px; text-align: center;">Mobile Number</th>
                                        <th style="padding: 8px; text-align: center;">Year</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${d2d_details.map(item => `
                                        <tr style="background-color: white;">
                                            <td style="padding: 8px; text-align: center;">${item.ulb_name || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.ward_name || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.zone_name || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.name || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.posting_date || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.amount || "0.0"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.collection_type || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.d2did || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.owner_name || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.colony_name || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.address || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.mobile_number || "N/A"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.year_ass || "N/A"}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `);
                    secondTableContainer.show();
    
                    $(document).on('click', '.download-pdf-btn', function() {
                        const headers = [];
                        secondTableContainer.find('table thead th').each(function() {
                            headers.push($(this).text());
                        });
                        const tableData = [];
                        secondTableContainer.find('table tbody tr').each(function() {
                            const rowData = [];
                            $(this).find('td').each(function() {
                                rowData.push($(this).text());
                            });
                            tableData.push(rowData);
                        });
                        const fromDate = page.from_date.get_value(); 
                        const toDate = page.to_date.get_value();
                        const title = "Door To Door Selected Zone/Ward Collection Report";
                    
                        downloadPDF(headers, tableData, 'pdf', fromDate, toDate, title);
                    });
                    
                    
                    $(document).on('click', '.download-excel-btn', function() {
                        console.log('Excel button clicked!');
                        downloadExcel(secondTableContainer.find('table'), 'excel');
                    });
                }
            }
        });
    });
    
    const feeTableContainer = $('<div class="fee-table-container" style="background-color: white; padding: 20px; margin-top: 20px; display: none;"></div>').appendTo(result_container);
    
    tableDiv.on('click', '.clickable-row', function () {
        const ward = $(this).data('ward');
        const from_date = page.from_date.get_value();
        const to_date = page.to_date.get_value();
        const ulb = page.ulb.get_value();

        frappe.call({
            method: "door_to_door.door_to_door.page.d2d_collection_repor.d2d_collection_repor.get_ward_zone",
            args: {
                from_date: from_date,
                to_date: to_date,
                ward: ward,
                ulb: ulb
            },
            callback: function (r) {
                if (r.message) {
                    const d2d_details = r.message.records || [];
                    const TitleAndTableWrapper = $('<div style="display: flex; flex-direction: column; gap: 10px;"></div>');
                    const TableTitle = $('<h3 style="font-size: 16px; font-weight: bold; color: var(--primary); flex-grow: 1;"><u>Fee</u></h3>')
                    TitleAndTableWrapper.append(TableTitle);
                    const FeeTable = $(`
                        <div class="datatable-container" style="max-height: 400px; overflow-y: auto; margin: 0; border-radius: 10px; border: 1px solid #ddd; background-color: #f9f9f9; width: 100%;">
                            <table class="table" style="width: 100%; border: none; border-radius: 10px; margin: 0;">
                                <thead>
                                    <tr style="background-color: #EEF2FF; color: black;">
                                        <th style="padding: 8px; text-align: center;">Current Fee Amount</th>
                                        <th style="padding: 8px; text-align: center;">Arrears Fee Amount</th>
                                        <th style="padding: 8px; text-align: center;">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${d2d_details.map(item => `
                                        <tr style="background-color: white;">
                                            <td style="padding: 8px; text-align: center;">${item.total_balance_fees || "0.0"}</td>
                                            <td style="padding: 8px; text-align: center;">${item.total_arrear_balance || "0.0"}</td>
                                            <td style="padding: 8px; text-align: center;">${(item.total_balance_fees + item.total_arrear_balance ) || "0.0"}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `);

                    TitleAndTableWrapper.append(FeeTable);
                    feeTableContainer.html(TitleAndTableWrapper);
                    feeTableContainer.show();
                }
            }
        });
    });
}
