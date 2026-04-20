
frappe.pages["accountant_collection_report"].on_page_load = function (wrapper) {
	
	$(wrapper).empty();
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "Accountant Collection Report",
		single_column: true,
	});

	const main_container = $('<div class="main-container"></div>').appendTo(page.body);

	const search_criteria_container = $('<div class="search-criteria section-container"></div>').appendTo(main_container);
	$(`<h4 class="form-section-heading"><b>Search Criteria</b></h4>`).appendTo(search_criteria_container);
	$(search_criteria_container).addClass("page-layout-main-section");

	const filters = [
		{
			fieldname: "full_name",
			label: __("User Name"),
			fieldtype: "Data",
			reqd: true,
			read_only: true
		},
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
	frappe.require('/assets/door_to_door/js/common_filter.js', function() {
        frappe.d2d_commonFilters.set_default_ulb_based_on_user_permission(page);
    });

    frappe.call({
        method: "frappe.client.get",
        args: {
            doctype: "User",
            name: frappe.session.user
        },
        callback: function (response) {
            if (response.message && response.message.roles) {
                const roles = response.message.roles;
                // Check if "D2D Accountant" role exists in the roles array
                const hasSystemManagerRole = roles.some(roleObj => roleObj.role === "D2D Accountant");
                if (hasSystemManagerRole) {
                    console.log("User has the System Manager role.");
                } else {
                    const name = response.message.name;
                    page['full_name'].set_value(name);
                    // page["full_name"].$input.prop("disabled", true);
                }
            }
        }
    });
    
	const filter_group = $('<div class="form-row" style="margin-bottom: 20px; display: flex; justify-content: space-between;"></div>').appendTo(search_criteria_container);

	filters.forEach((filter) => {
		const field_wrapper = $('<div class="form-group" style="flex: 1; margin-right: 10px;"></div>').appendTo(filter_group);
		const field = frappe.ui.form.make_control({
			df: filter,
			parent: field_wrapper,
			render_input: true,
		});
		field.refresh();
		page[filter.fieldname] = field;
	});

	filter_group.children('.form-group:last-child').css('margin-right', '0');

	const button_wrapper = $('<div class="form-group col-md-12" style="text-align: right;"></div>').appendTo(filter_group);

	$('<button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>')
		.appendTo(button_wrapper)
		.on('click', function () {
			const from_date = page.from_date.get_value();
			const to_date = page.to_date.get_value();
			const ulb = page.ulb.get_value();
            const full_name = page.full_name.get_value();

			if (!from_date || !to_date) {
				frappe.msgprint(__('Please fill all the required fields'));
				return;
			}

			if (from_date > to_date) {
				frappe.msgprint('From Date cannot be greater than To Date');
				return;
			}

			frappe.call({
				method: 'door_to_door.door_to_door.page.accountant_collection_report.accountant_collection_report.get_collection_transactions',
				args: {
					from_date: from_date,
					to_date: to_date,
					ulb: ulb,
                    full_name:full_name
				},
				freeze: true,
				freeze_message: "Searching Result...",
				callback: function (r) {
					if (r.message && r.message.length > 0) {
						display_total_table(r.message);
						populate_transaction_tables(r.message);
						console.log(r.message);
						
					} else {
						frappe.msgprint(__('No transactions found for the selected criteria.'));
					}
				}
			});
		});

	// Total Collection Section (Moved to Search Criteria)
	const total_collection_container = $('<div class="total-collection section-container"></div>').appendTo(search_criteria_container);

	function display_total_table(data) {
		total_collection_container.empty();

		// console.log(data);


		const totalAmounts = data.reduce((acc, transaction) => {
			const total_collection = transaction.amount;
            console.log(transaction);
            
			// console.log(`Transaction: ${JSON.stringify(transaction)}`);


			if (transaction.tax_code === "CS") {
				acc.total_cash += total_collection;
			} else if (transaction.tax_code === "CQ") {
				acc.total_cheque += total_collection;
			} else if (transaction.tax_code === "PS") {
				acc.total_pos += total_collection;
			} else if (transaction.tax_code === "ON") {
				acc.total_upi += total_collection;
			}
			return acc;
		}, { total_cash: 0, total_cheque: 0, total_pos: 0, total_upi: 0 });

		const totalFields = $(`
			<div style="margin-bottom: 30px;">
				<h4 style="color:#164897; margin-bottom: 20px;" class="form-section-heading"><u>Total Collection</u></h4>
				<div class="form-row">
					<div class="form-group col-md-3">
						<label>Cash Total</label>
						<input type="text" class="form-control" readonly value="${totalAmounts.total_cash.toFixed(2) || 0}">
					</div>
					<div class="form-group col-md-3">
						<label>Cheque Total</label>
						<input type="text" class="form-control" readonly value="${totalAmounts.total_cheque.toFixed(2) || 0}">
					</div>
					<div class="form-group col-md-3">
						<label>POS Total</label>
						<input type="text" class="form-control" readonly value="${totalAmounts.total_pos.toFixed(2) || 0}">
					</div>
					<div class="form-group col-md-3">
						<label>UPI Total</label>
						<input type="text" class="form-control" readonly value="${totalAmounts.total_upi.toFixed(2) || 0}">
					</div>
				</div>
			</div>
		`).appendTo(total_collection_container);
	}

	// Cash, Cheque, POS, UPI Transactions Sections (Moved to Search Criteria)
	function populate_transaction_tables(data) {
		// Remove any existing transaction tables
		$(search_criteria_container).find('.transaction-table').remove();

		function createTable(type, transactions) {
			const table_container = $('<div class="transaction-table" style="margin-bottom: 50px;"></div>').appendTo(search_criteria_container);
			
			// Header Section
			const headerWrapper = $('<div class="transaction-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;"></div>').appendTo(table_container);
			
			$('<h4 style="color:#164897; margin-bottom: 20px;" class="form-section-heading"><u>' + type + ' Transactions</u></h4>').appendTo(headerWrapper);
		
			const downloadButtonsWrapper = $('<div></div>').appendTo(headerWrapper);
			
			const downloadPdfButton = $(
				`<button class="btn btn-sm btn-primary" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;" data-collection-type="${type}">
					<img src="/assets/door_to_door/images/pdf_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
					Download
				</button>`
			).appendTo(downloadButtonsWrapper);
	
			const downloadExcelButton = $(
				`<button class="btn btn-sm btn-primary" style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;" data-collection-type="${type}">
					<img src="/assets/door_to_door/images/execl_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
					Download
				</button>`
			).appendTo(downloadButtonsWrapper);
	
		
			// Table container for the body
			const tableDiv = $('<div class="datatable-container" style="max-height: 400px;"></div>').appendTo(table_container);
			// Table Columns
			const columns = [
				{ id: 'combined_ulb', name: 'ULB' },
				{ id: 'receipt_no', name: 'Receipt Number' },
				{ id: 'posting_date', name: 'Receipt Date' },
				{ id: 'd2did', name: 'Connection Id' },
				{ id: 'applicant_name_in_english', name: 'Consumer Name' },
				{ id: 'amount', name: 'All Total', format: val => val.toFixed(2) },
				{ id: 'action', name: 'View', format: () => '<img src="/assets/door_to_door/images/search-02.png" class="view-button" style="cursor:pointer; width:20px; height:20px;" />'}
			];
		
			// Format creation for better readability
			transactions = transactions.map(transaction => ({
				...transaction,
				creation: frappe.format(transaction.creation, { fieldtype: 'Date' }) || ''
			}));
			tableDiv.html(`
				<div class="datatable-container" style="max-height: 400px; overflow-y: auto; margin: 0; border-radius: 10px; border: 1px solid #ddd;">
				  <table class="table" style="width: 100%; border: none; border-radius: 10px; margin: 0;">
					<thead>
					  <tr style="background-color: #EEF2FF; color: black;">
						${columns.map(col => `<th style="padding: 8px; text-align: center;">${col.name}</th>`).join('')}
					  </tr>
					</thead>
					<tbody>
					  ${transactions.map(item => `
						<tr style="background-color: white;">
						  ${columns.map(col => `<td style="padding: 8px;text-align: center;">${col.format ? col.format(item[col.id]) : item[col.id]}</td>`).join('')}
						</tr>
					  `).join('')}
					</tbody>
				  </table>
				</div>
			  `);
			  
			  tableDiv.on('click', '.view-button', function(event) {
				// Find the row index by the position of the clicked button within the table
				const rowIndex = $(this).closest('tr').index();
				
				// Ensure that the rowIndex is valid and corresponds to an item in 'transactions'
				const rowData = transactions[rowIndex];
				console.log('Row Index:', rowIndex);
				console.log('Row Data:', rowData);
			  
				// Define the fields for the dialog based on the rowData
				const dialogFields = [
				  { label:  __("ULB Name"), fieldname: 'uld_name1', fieldtype: 'Data', read_only: 1, default: (rowData.combined_ulb || '') },
				  { label:  __("Connection ID"), fieldname: 'd2d_id', fieldtype: 'Data', read_only: 1, default: (rowData.d2did || '') },
				  { label:  __("Colony"), fieldname: 'colony1', fieldtype: 'Data', read_only: 1, default: (rowData.colony || '') },
				  { label:  __("Current Penalty"), fieldname: 'penalty', fieldtype: 'Currency', read_only: 1, default: (rowData.penalty || 0) || '' },
				  { label:  __("Arrear Totals"), fieldname: 'arrear_fees_view', fieldtype: 'Currency', read_only: 1, default: (rowData.arrear_fees_view || 0) || '' },
				  { fieldname: "column_break_izbh", fieldtype: "Column Break" },
				  { label:  __("Receipt Number"), fieldname: 'name', fieldtype: 'Data', read_only: 1, default: (rowData.receipt_no || '') },
				  { label:  __("Consumer Name"), fieldname: 'consumer_name1', fieldtype: 'Data', read_only: 1, default: (rowData.applicant_name_in_english || '') },
				  { label:  __("Year"), fieldname: 'year', fieldtype: 'Data', read_only: 1, default: (rowData.year || '') },
				  { label:  __("Current Total"), fieldname: 'total_payment', fieldtype: 'Currency', read_only: 1, default: (rowData.amount || 0) || '' },
				  { label:  __("Advance Amount"), fieldname: 'advance', fieldtype: 'Currency', read_only: 1, default: (rowData.advance || 0) || '' },
				  { fieldname: "column_break_izbh", fieldtype: "Column Break" },
				  { label:  __("Receipt Date"), fieldname: 'name', fieldtype: 'Data', read_only: 1, default: (rowData.posting_date || '') },
				  { label:  __("Ward"), fieldname: 'ward1', fieldtype: 'Data', read_only: 1, default: (rowData.ward_name || '') },
				  { label:  __("Mobile Number"), fieldname: 'mobile_number1', fieldtype: 'Data', read_only: 1, default: (rowData.mobile_number || '') },
				  { label:  __("Arrears Fees Amount"), fieldname: 'arrear_fees', fieldtype: 'Currency', read_only: 1, default: (rowData.arrear_fees || 0) || '' },
				  { fieldname: "column_break_izbh", fieldtype: "Column Break" },
				  { label:  __("All Total"), fieldname: 'amount', fieldtype: 'Currency', read_only: 1, default: (rowData.amount || 0) },
				  { label:  __("Zone"), fieldname: 'zone1', fieldtype: 'Data', read_only: 1, default: (rowData.zone_name || '') },
				  { label:  __("Current Fees Amount"), fieldname: 'fees_amount_view', fieldtype: 'Currency', read_only: 1, default: frappe.format(rowData.fees_amount_view, { fieldtype: 'Currency' }) || 0 },
				  { label:  __("Arrears Penalty"), fieldname: 'penalty2', fieldtype: 'Currency', read_only: 1, default: (rowData.penalty2 || 0) },
				];
			  
				try {
				  // Create and show the dialog
				  const dialog = new frappe.ui.Dialog({
					title: `Total`,
					fields: dialogFields,
					primary_action_label:  __("Close"),
					primary_action: function() {
					  dialog.hide();
					}
				  });
			  
				  console.log(dialog); 
				  dialog.show();
				} catch (e) {
				  console.error('Error showing dialog:', e);
				}
			  });
			  
			
		downloadExcelButton.on('click', function () {
			const collectionType = $(this).data('collection-type');
			download_excel(transactions, collectionType);
		});
	
		downloadPdfButton.on('click', async function () {
			// Capture the collection type (Cash, Cheque, POS, etc.) from the button's data attribute
			const collectionType = $(this).data('collection-type');

			const from_date = page.from_date.get_value();
			const to_date = page.to_date.get_value();
			const full_name = page.full_name.get_value();
			const ulb_id = page.ulb.get_value();
			frappe.call({
				method: "frappe.client.get",
				args: {
					doctype: "ULB",
					name: ulb_id
				},
				callback: function (response) {
					const ulb_name = response.message ? response.message.ulb_name : "NA";
					generateReport(ulb_name, full_name, from_date, to_date, transactions, collectionType);
				},
			});
		});
		
	}
		const cashTransactions = data.filter(transaction => transaction.tax_code === "CS");
		const chequeTransactions = data.filter(transaction => transaction.tax_code === "CQ");
		const posTransactions = data.filter(transaction => transaction.tax_code === "PS");
		const upiTransactions = data.filter(transaction => transaction.tax_code === "ON");

		if (cashTransactions.length > 0) createTable('Cash', cashTransactions);
		if (chequeTransactions.length > 0) createTable('Cheque', chequeTransactions);
		if (posTransactions.length > 0) createTable('POS', posTransactions);
		if (upiTransactions.length > 0) createTable('UPI', upiTransactions);
	}
	
	// Download PDF AND EXCEL PART
	function download_excel(transactions, collectionType) {
		let filtered_transactions = transactions.filter(transaction => {
			if (collectionType === 'Cash' && transaction.tax_code === "CS") return true;
			if (collectionType === 'Cheque' && transaction.tax_code === "CQ") return true;
			if (collectionType === 'POS' && transaction.tax_code === "PS") return true;
			if (collectionType === 'UPI' && transaction.tax_code === "ON") return true;
			return false;
		});
	
		let workbook = `<?xml version="1.0" encoding="UTF-8"?>
		<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
				  xmlns:o="urn:schemas-microsoft-com:office:office"
				  xmlns:x="urn:schemas-microsoft-com:office:excel"
				  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
		  <Worksheet ss:Name="${collectionType} Transactions">
			<Table>
			  <Row>
				<Cell><Data ss:Type="String">ULB</Data></Cell>
				<Cell><Data ss:Type="String">Receipt Number</Data></Cell>
				<Cell><Data ss:Type="String">Receipt Date</Data></Cell>
				<Cell><Data ss:Type="String">All Total</Data></Cell>
				<Cell><Data ss:Type="String">Connection ID</Data></Cell>
				<Cell><Data ss:Type="String">Consumer Name</Data></Cell>
				<Cell><Data ss:Type="String">Ward</Data></Cell>
				<Cell><Data ss:Type="String">Colony</Data></Cell>
				<Cell><Data ss:Type="String">Zone</Data></Cell>
				<Cell><Data ss:Type="String">Current Penalty</Data></Cell>
				<Cell><Data ss:Type="String">Year</Data></Cell>
				<Cell><Data ss:Type="String">Mobile Number</Data></Cell>
				<Cell><Data ss:Type="String">Arrear Totals</Data></Cell>
				<Cell><Data ss:Type="String">Current Total</Data></Cell>
				<Cell><Data ss:Type="String">Advance Amount</Data></Cell>
				<Cell><Data ss:Type="String">Arrears Fees Amount</Data></Cell>
				<Cell><Data ss:Type="String">Current Fees Amount</Data></Cell>
				<Cell><Data ss:Type="String">Arrears Penalty</Data></Cell>
			  </Row>`;
	
		filtered_transactions.forEach(transaction => {
			workbook += `
			  <Row>
				<Cell><Data ss:Type="String">${transaction.combined_ulb || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.receipt_no || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.posting_date || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.fees_amount_view || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.d2did || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.applicant_name_in_english || ''}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.ward_name || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.colony || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.zone_name || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.penalty || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.year || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="String">${transaction.mobile_number || 'N/A'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.arrear_fees_view || '0.0'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.amount || '0.0'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.advance || '0.0'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.arrear_fees || '0.0'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.fees_amount || '0.0'}</Data></Cell>
				<Cell><Data ss:Type="Number">${transaction.penalty2 || '0.0'}</Data></Cell>
			  </Row>`;
		});
	
		workbook += `
			</Table>
		  </Worksheet>
		</Workbook>`;
	
		const blob = new Blob([workbook], { type: 'application/vnd.ms-excel' });
	
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = `${collectionType}_Collection_Report.xls`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	}
	function generateReport(ulb_name, full_name, from_date, to_date, transactions, collectionType) {
		const rowsPerPage = 20;
		let pages = chunkTransactions(transactions, rowsPerPage);
	
		let htmlContent = '';
		const totalPages = pages.length;
		let globalPageNumber = 1;
	
		let globalSno = 1;
		pages.forEach((pageTransactions, index) => {
			htmlContent += generateHeader(ulb_name, full_name, from_date, to_date);
			htmlContent += generateTable(pageTransactions, globalSno);
			globalSno += pageTransactions.length;
			htmlContent += generateFooter(globalPageNumber, totalPages);
			globalPageNumber++;
			if (index < pages.length - 1) {
				htmlContent += `<div class="page-break"></div>`;
			}
		});
	
		const currentDate = new Date();
		const currentFormattedDate = currentDate.toLocaleDateString('en-GB').replace(/\//g, '-');
	
		const printSettings = {
			orientation: 'Portrait',
			report_name: `${collectionType}_Collection_Report(${currentFormattedDate}).pdf`,
			footer: {
				left: '',
				center: 'Page {{page}} of {{topage}}',
				right: ''
			},
		};
	
		frappe.render_pdf(htmlContent, printSettings);
	}
	


function chunkTransactions(transactions, rowsPerPage) {
    let result = [];
    for (let i = 0; i < transactions.length; i += rowsPerPage) {
        result.push(transactions.slice(i, i + rowsPerPage));
    }
    return result;
}

function generateHeader(ulb_name, full_name, from_date, to_date, type) {
    let html_header = `
        <style>
            @media print {
                body {
                    font-family: Arial, sans-serif;
                    margin: 0;
                    padding: 0;
                   font-size: 10px;
                    position: relative;
                }
                #header {
                    padding: 10px;
                    text-align: center;
                    background-color: rgb(255, 255, 255);
                    font-size: 10px;
                    font-weight: bold;
                    margin-bottom: 20px;
                }
                .header-container {
                    text-align: center;
                    margin-bottom: 10px;
                }
                .inline-logo {
                    width: 80px;
                    height: auto;
                }
                .ulb-name {
                    font-size: 10px;
                    font-weight: bold;
                    margin-top: 10px;
                    text-align: center;
                }
                .content {
                    margin-top: 12mm;
                }

                .table {
                    width: 100%;
                    margin-bottom: 20px;
                    border-spacing: 0;
                    page-break-inside: auto;
					font-size: 10px;
					border-collapse:collapse;
                }
                .table th, .table td {
                    text-align: center;
                    padding: 8px;
                    font-size: 10px;
                    border: 1px solid rgb(10, 10, 10);
                    page-break-inside: avoid;
                }

                .table th {
                    background-color: #EEF2FF;
                    font-weight: bold;
                }

                .separator {
                    margin: 0 200px;
                }

                .clearfix::after {
                    content: "";
                    display: table;
                    clear: both;
                }

                .footer {
                    position: fixed;
                    width: 100%;
                    text-align: center;
                    font-size: 10px;
                }

                .page-break {
                    page-break-before: always;
                }
            }
        </style>
        <div id="header">
            <div class="header-container"></div>
            <img src="/files/logo.png" alt="Logo" class="inline-logo">
            <div class="ulb-name">${ulb_name}</div>
            <p style="font-weight: bold; font-size: 10px; margin: 10px 0;">Door To Door Collection Report</p>
            <div class="clearfix">
                <div class="info-section" style="font-size: 10px;">
                    <div>
                        <span style="display: inline-block; margin-right: 20px;"><b>Cashier Name:</b> ${full_name}</span>
                        <span style="display: inline-block; margin-right: 20px;"><b>Collection From Date:</b> ${frappe.format(from_date, { fieldtype: 'Date' })}</span>
                        <span style="display: inline-block; margin-right: 20px;"><b>Collection To Date:</b> ${frappe.format(to_date, { fieldtype: 'Date' })}</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    return html_header;
}

function generateTable(transactions, globalSno) {
    let table = `
        <div class="content">
            <table class="table">
                <thead>
                    <tr>
                        <th>S.No</th>
                        <th>Receipt Number</th>
                        <th>Receipt Date</th>
                        <th>Connection ID</th>
                        <th>Consumer Name</th>
                        <th>Ward</th>
                        <th>Colony</th>
                        <th>Zone</th>
                        <th>Mobile Number</th>
                        <th>All Total</th>
                        <th>Arrear Totals</th>
                        <th>Current Total</th>
                        <th>Advance Amount</th>
                        <th>Current Fees Amount</th>
                    </tr>
                </thead>
                <tbody>${generateTableRows(transactions, globalSno)}</tbody>
            </table>
        </div>
    `;
    return table;
}

function generateTableRows(transactions, globalSno) {
    let rows = '';
    transactions.forEach(result => {
        rows += `
            <tr>
                <td>${globalSno}</td>
                <td>${result.receipt_no || 'N/A'}</td>
                <td>${result.posting_date || 'N/A'}</td>
                <td>${result.d2did}</td>
                <td>${result.applicant_name_in_english || 'N/A'}</td>
                <td>${result.ward_name || 'N/A'}</td>
                <td>${result.colony || 'N/A'}</td>
                <td>${result.zone_name || 'N/A'}</td>
                <td>${result.mobile_number || 'N/A'}</td>
                <td>${result.fees_amount_view || '0.0'}</td>
                <td>${result.arrear_fees_view || '0.0'}</td>
                <td>${result.amount || '0.0'}</td>
                <td>${result.advance || '0.0'}</td>
                <td>${result.fees_amount || '0.0'}</td>
            </tr>
        `;
        globalSno++;
    });
    return rows;
}
function generateFooter(pageNum, totalPages) {
    return `
        <div class="footer">
            <p>Page ${pageNum} of ${totalPages}</p>
        </div>
    `;
}
}