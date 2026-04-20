frappe.pages['day_closure'].on_page_show = function(wrapper) {
    $(wrapper).empty();
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Day Closure',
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
        {
            fieldname: "ulb",
            label: __("ULB"),
            fieldtype: "Link",
            reqd: true,
            options:"ULB",
            placeholder: 'Select'
        },
        {
            fieldname: "day_closure_date",
            label: __("Day Closure Date"),
            fieldtype: "Date",
            reqd: true,
            placeholder: 'Select'
        },     
        {
            fieldname: "user_id",
            label: __("User Name"),
            fieldtype: "Link",
            options:"User",
        },
    ];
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
                    page['user_id'].set_value(name);
                    page["user_id"].$input.prop("disabled", true);
                }
            }
        }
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

    // Create buttons
    const button_group = $(
        '<div class="form-group row">' +
            '<div class="col-sm-12 text-right">' +
                '<button class="btn btn-primary" id="search_btn"  style="width: 170px; height: 35px; font-size: 14px;">Get Transaction</button>' +
            '</div>' +
        '</div>'
    ).appendTo(nocPage);

   

    $('#search_btn').on('click', function() {
        const filters = {};
        const day_closure_date = page.day_closure_date.get_value();
        if (!day_closure_date) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select Day Closure Date first.')
            });
            return;
        }
        filters.user_id = page.user_id.get_value();

        filters.day_closure_date = page.day_closure_date.get_value();
        search_Door_to_Door(filters, page);
        
    });
}

function search_Door_to_Door(filters, page) {
    page.body.find('.result-container').remove();

    frappe.call({
        method: 'door_to_door.door_to_door.page.day_closure.day_closure.get_d2d_connections',
        args: { filters: JSON.stringify(filters) },
        callback: function(r) {
            var resultData = r.message.data;
            var allEmpty = true; // Flag to check if all arrays are empty
        
            // Loop through each payment type to check if any record is present
            for (var key in resultData) {
                if (resultData[key].length > 0) {
                    allEmpty = false; // If any array has records, set the flag to false
                    break; // Exit the loop once we find any record
                }
            }
        
            // Check if all arrays are empty
            if (!allEmpty) {
                const results = r.message.data;
                const totals = r.message.totals;
        
                // New section with 4 fields below the search button
                page.body.find('.new-section').remove();
                const nocPage = page.body.find('.layout-main-section.page-layout-main-section');
                const new_section = $('<div class="new-section" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);
                $('<h4 class="form-section-heading" style="color: var(--primary); text-decoration: underline;">Total Collection</h4>').appendTo(new_section);
        
                const new_filter_group = $('<div class="row"></div>').appendTo(new_section);
                const new_fields = [
                    {label:  __("Cash Total"), fieldname: 'cash_total', fieldtype: 'Currency', read_only: 1},
                    {label:  __("Cheque Total"), fieldname: 'cheque_total', fieldtype: 'Currency', read_only: 1},
                    {label:  __("POS Collection"), fieldname: 'pos_collection', fieldtype: 'Currency', read_only: 1},
                    {label:  __("UPI"), fieldname: 'upi', fieldtype: 'Currency', read_only: 1}
                ];
        
                new_fields.forEach(filter => {
                    const field_wrapper = $('<div class="col-md-3"></div>').appendTo(new_filter_group);
                    const field = frappe.ui.form.make_control({
                        df: filter,
                        parent: field_wrapper,
                        render_input: true
                    });
                    field.refresh();
                    page[filter.fieldname] = field;
                });
        
                // Ensure totals are set correctly in the fields
                page.cash_total.set_value(totals['cash'] || 0);
                page.cheque_total.set_value(totals['cheque'] || 0);
                page.pos_collection.set_value(totals['pos'] || 0);
                page.upi.set_value(totals['upi'] || 0);
        
                // Refresh fields to ensure the UI updates
                page.cash_total.refresh();
                page.cheque_total.refresh();
                page.pos_collection.refresh();
                page.upi.refresh();
        
                // Display results in the tables
                display_results(results, totals, page);
        
            } else {
                page.body.find('.new-section').remove();
                // If all result data arrays are empty, display the no results message
                display_no_results_message(page);
            }
        }
        
    });
}

function display_results(results, totals, page) {
     // Remove any existing result containers
     const existingResultContainer = page.body.find('.result-container');
     existingResultContainer.remove(); // Clear existing results
     
     $('.no-results-message').remove();
     
    const nocPage = page.body.find('.layout-main-section.page-layout-main-section');
    const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);

    const tableHeader = 
        '<thead style="background-color: #EEF2FF;">' +
            '<tr>' +
                '<th style="border: 0.2px;">Transaction ID</th>' +
                '<th style="border: 0.2px;">Connection ID</th>' +
                '<th style="border: 0.2px;">Owner Name</th>' +
                '<th style="border: 0.2px;">Mobile No</th>' +
                '<th style="border: 0.2px;">Currenct Amount</th>' +                
                '<th style="border: 0.2px;">Arrear Amount</th>' +
                '<th style="border: 0.2px;">Total Amount</th>' +
                '<th style="border: 0.2px;">Transaction Date</th>' +
                '<th style="border: 0.2px;">View</th>' +
            '</tr>' +
        '</thead>' +
        '<tbody></tbody>';

    function createTable(title, tableId, totalLabel, referenceLabel, totalValue) {
        // Only create and show table if totalValue is greater than 0
        if (totalValue <= 0) return null;

        const table = $(
            '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">' +
                '<h4 style="color: var(--primary); text-decoration: underline; margin: 0; font-size: 16px;">' + title + '</h4>' +
                '<div>' +
                    '<button class="btn btn-secondary" ' +
                        'style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: \'Poppins\', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;" ' +  
                        'onclick="downloadFile(\'' + tableId + '\', \'excel\')">' + 
                        '<img src="/assets/door_to_door/images/execl_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />' +
                        'Download' +
                    '</button>' +
                    '<button class="btn btn-secondary" ' +
                        'style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: \'Poppins\', sans-serif;display: inline-flex; align-items: center;" ' +
                        'onclick="downloadFile(\'' + tableId + '\', \'pdf\')">' +
                        '<img src="/assets/door_to_door/images/pdf_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />' +
                        'Download' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<table class="table table-bordered" id="' + tableId + '">' +
                tableHeader +
            '</table>' +
            '<div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">' +
                '<div style="display: flex; flex-direction: row; gap: 10px;">' +  // Flex row for inline fields
                    '<div style="display: flex; flex-direction: column; width: 50%;">' + 
                        '<label style="font-weight: bold;">' + totalLabel + ' </label>' +
                        '<input type="text" readonly style="width: 100%; margin-top: 5px; border: 1px solid gray; border-radius: 10px;  padding: 5px;" value="' + totalValue + '" />' + // Set total value dynamically
                    '</div>' +
                    // Only add the second field if referenceLabel is provided
                    (referenceLabel ? 
                        '<div style="display: flex; flex-direction: column; width: 50%;">' +
                            '<label style="font-weight: bold;">' + referenceLabel + ' </label>' +
                            '<input type="text" readonly style="width: 100%; margin-top: 5px; border: 1px solid gray; border-radius: 10px; padding: 5px;" value="' + totalValue + '" />' + // Set total value dynamically
                        '</div>' : ''
                    ) +
                '</div>' +
                "<button class='btn btn-primary' style='width: 85px; height: 30px; font-size: 10px;' onclick='confirmAndDayClosed(\"" + page.ulb.get_value() + "\")''>Confirm</button>" +
            '</div>'
        ).appendTo(result_container);

        // Apply outer borders and rounded corners to the table
    $('#' + tableId).css({
        'border-top': '2px solid #ddd',
        'border-left': '2px solid #ddd',
        'border-right': '2px solid #ddd',
        'border-bottom': '2px solid #ddd',
        'border-radius': '15px', // Outer rounded corners
        'border-collapse': 'separate',
        'overflow': 'hidden',
    });

        return table;
    }
    
    // Create tables only if total > 0
    const cashCollectionTable = createTable("Cash Transaction", "cash_collection_table", "Cash Total", "Bank Reference Number", totals['cash'] || 0);
    const chequeCollectionTable = createTable("Cheque Transaction", "cheque_collection_table", "Cheque Total", "Reference Number", totals['cheque'] || 0);
    const posCollectionTable = createTable("POS Transaction", "pos_collection_table", "POS Total", null, totals['pos'] || 0);
    const upiCollectionTable = createTable("UPI Transaction", "upi_collection_table", "UPI Total", null, totals['upi'] || 0);

    // Append tables to result container only if they were created
    if (cashCollectionTable) {
        appendRowsToTable('cash', cashCollectionTable, results['cash'] || []);
    }
    if (chequeCollectionTable) {
        appendRowsToTable('cheque', chequeCollectionTable, results['cheque'] || []);
    }
    if (posCollectionTable) {
        appendRowsToTable('pos', posCollectionTable, results['pos'] || []);
    }
    if (upiCollectionTable) {
        appendRowsToTable('upi', upiCollectionTable, results['upi'] || []);
    }

    function appendRowsToTable(paymentMethod, table, data) {
        data.forEach(result => {
            const row = $(
                '<tr style="border-radius: 15px; overflow: hidden;">' +
                    '<td style="border: 0.2px;">' + (result.transaction_id || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.d2d_id || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.applicant_name_in_english || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.mobile_number1 || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.amount || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.arrear_fees || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.total_payment || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' + (result.posting_date || "N/A") + '</td>' +
                    '<td style="border: 0.2px;">' +
                        '<img src="/assets/door_to_door/images/search-02.png" class="view-details-icon" data-id="' + result.name + '" style="cursor:pointer; width:20px; height:20px;" />' +
                    '</td>' +
                '</tr>'
            );
            row.find('.view-details-icon').on('click', function() {
                openDetailDialog(result, result.payment_method);
            });
            table.find('tbody').append(row);
        });
    }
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


function openDetailDialog(result, payment_mode) {
    frappe.ui.form.on('Connection', {
        refresh: function(frm) {
            // Load the relevant data from the result
            frm.set_value('transaction_id', result.transaction_id);
            frm.set_value('posting_date', result.posting_date);
            frm.set_value('amount', result.amount);
            frm.set_value('payment_method', result.payment_mode);
            frm.set_value('applicant_name', result.applicant_name_in_english);
        }
    });

    let dialogTitle = `${(result.payment_mode).charAt(0).toUpperCase() + (result.payment_mode).slice(1)} Details`;

    let fields = [
        {
            label:  __("ULB Name"),
            fieldname: 'ulb',
            fieldtype: 'Data',
            default: result.uld_name1 || '-',
            read_only: true
        },
        {
            label:  __("Receipt Number"),
            fieldname: 'receipt_number',
            fieldtype: 'Data',
            default: result.transaction_id || '-',
            read_only: true
        },
        {
            label:  __("Receipt Date"),
            fieldname: 'receipt_date',
            fieldtype: 'Data',
            default: result.posting_date || '-',
            read_only: true
        },
        {
            label:  __("Current Total"),
            fieldname: 'current_total',
            fieldtype: 'Currency',
            default: result.amount || '-',
            read_only: true
        },
        {
            "fieldname": "column_break_jjzl",
            "fieldtype": "Column Break"
           },
        {
            label:  __("Connection ID"),
            fieldname: 'connection_id',
            fieldtype: 'Data',
            default: result.d2d_id || '-',
            read_only: true
        },
        {
            label:  __("Consumer Name"),
            fieldname: 'consumer_name',
            fieldtype: 'Data',
            default: result.applicant_name_in_english || '-',
            read_only: true
        },
        {
            label:  __("Word"),
            fieldname: 'word',
            fieldtype: 'Data',
            default: result.ward1 || '-',
            read_only: true
        },
        {
            label:  __("Advance Amount"),
            fieldname: 'advance_amount',
            fieldtype: 'Currency',
            default: result.advance || '0.00',
            read_only: true
        },
        {
            "fieldname": "column_break_jjzl",
            "fieldtype": "Column Break"
           },
        {
            label:  __("Zone"),
            fieldname: 'zone',
            fieldtype: 'Data',
            default: result.zone1 || '-',
            read_only: true
        },
        {
            label:  __("Colony"),
            fieldname: 'colony',
            fieldtype: 'Data',
            default: result.colony1 || '-',
            read_only: true
        },
        {
            label:  __("Year"),
            fieldname: 'year',
            fieldtype: 'Data',
            default: result.year || '-',
            read_only: true
        },
        {
            label:  __("Arrears Fees Amount"),
            fieldname: 'arrears_fees_amount',
            fieldtype: 'Currency',
            default: result.arrear_fees || '-',
            read_only: true
        },
        {
            label:  __("Arrears Penalty"),
            fieldname: 'arrears_penalty',
            fieldtype: 'Currency',
            default: result.arrear_fees || '-',
            read_only: true
        },
        {
            label:  __("Remark"),
            fieldname: 'remark',
            fieldtype: 'Data',
            default:  result.remark || '-',
            read_only: true
        },
        {
            "fieldname": "column_break_jjzl",
            "fieldtype": "Column Break"
           },
        {
            label:  __("Mobile Number"),
            fieldname: 'mobile_number',
            fieldtype: 'Data',
            default: result.mobile_number1 || '-',
            read_only: true
        },
        {
            label:  __("Current Fee Amount"),
            fieldname: 'current_fee_amount',
            fieldtype: 'Currency',
            default: result.amount || '-',
            read_only: true
        },
        {
            label:  __("Current Penalty"),
            fieldname: 'current_penalty',
            fieldtype: 'Data',
            default:  '-',
            read_only: true
        },
         {
            label:  __("Arrears Total"),
            fieldname: 'arrears_total',
            fieldtype: 'Data',
            default:  result.arrear_fees || '-',
            read_only: true
        },
        {
            label:  __("All Total"),
            fieldname: 'cash_all_total',
            fieldtype: 'Currency',
            default: result.total_payment || '-',
            read_only: true
        },
   
    ];

    // Conditionally add fields based on the paymentMode
    if ((result.payment_mode).toLowerCase() === 'cheque') {
        fields.push({
            label:  __("Cheque Number"),
            fieldname: 'cheque_number',
            fieldtype: 'Data',
            default: result.cnumber || '-',
            read_only: true
        });

        fields.push({
            label:  __("Bank Name"),
            fieldname: 'bank_name',
            fieldtype: 'Data',
            default: result.bank_name || '-',
            read_only: true
        });

        fields.push({
            label:  __("Cheque Date"),
            fieldname: 'cheque_date',
            fieldtype: 'Data',
            default: result.cdate || '-',
            read_only: true
        });
    }

    // if ((result.payment_mode).toLowerCase() === 'cash') {
    //     fields.push({
    //         label:  __("All Total',
    //         fieldname: 'cash_all_total',
    //         fieldtype: 'Currency',
    //         default: result.total_payment || '-',
    //         read_only: true
    //     });
   
    // }

    if ((result.payment_mode).toLowerCase() === 'upi') {
        fields.push({
            label:  __("UPI ID"),
            fieldname: 'upi_id',
            fieldtype: 'Data',
            default: result.upi_id || '-',
            read_only: true
        });
    }

    // if ((result.payment_mode).toLowerCase() === 'pos') {
    //     fields.push({
    //         label:  __("Credit Card Number',
    //         fieldname: 'credit_card_number',
    //         fieldtype: 'Data',
    //         default: result.card_number || '-',
    //         read_only: true
    //     });

    //     fields.push({
    //         label:  __("Card Expiry Date',
    //         fieldname: 'expiry_date',
    //         fieldtype: 'Date',
    //         default: result.expiry_date || '-',
    //         read_only: true
    //     });
    // }

    // Create the dialog with the dynamically populated fields
    const dialog = new frappe.ui.Dialog({
        title: dialogTitle,
        fields: fields
    });

    dialog.show();
    dialog.get_close_btn().toggle(false); // Hide the close button (X icon)
    dialog.$wrapper.find('.modal-header').append(`
        <button 
     class="btn btn-link custom-close-button" 
     data-dismiss="modal" 
     style="color: var(--primary); 
            background-color: transparent; 
            border: 1px solid var(--primary); 
            width: 57px; 
            height: 27px;
            text-align: center; 
            border-radius: 4px;">
     Close
 </button>
 
     `);
}

function downloadFile(tableId, format) {
    const table = document.getElementById(tableId);
    const rows = table.rows;
    let tableData = [];

    // Extract the table data as an array of objects
    for (let i = 1; i < rows.length; i++) { // Start from 1 to skip the header row
        let rowData = {};
        const cells = rows[i].cells;

        rowData.transaction_id = cells[0].innerText;
        rowData.d2d_id = cells[1].innerText;
        rowData.applicant_name_in_english = cells[2].innerText;
        rowData.mobile_number1 = cells[3].innerText;
        rowData.amount = cells[4].innerText;
        rowData.arrear_fees = cells[5].innerText;
        rowData.amount = cells[6].innerText;
        rowData.posting_date = cells[7].innerText;

        tableData.push(rowData);
    }

    if (format === 'excel') {
        const tableDataExcel = tableData.map(row => 
            `${row.transaction_id}\t${row.d2d_id}\t${row.applicant_name_in_english}\t${row.mobile_number1}\t${row.amount}\t${row.arrear_fees}\t${row.amount}\t${row.posting_date}`).join('\n');

        const blob = new Blob([tableDataExcel], { type: 'application/vnd.ms-excel' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = tableId + '.xls';
        link.click();
    } else if (format === 'pdf') {
        generatePDF(tableData, tableId);
    }
}

function generatePDF(data, title) {
    // Ensure that data is an array before proceeding
    if (!Array.isArray(data)) {
        console.error('Expected an array for data, but got:', data);
        return; // Exit the function if data is not an array
    }

    const content = generatePDFContent(data, title);

    const printSettings = {
        orientation: 'Portrait',  // You can set 'Landscape' if you prefer
        report_name: `${title}.pdf`, // The PDF name will be based on the title
    };

    // Render the PDF
    frappe.render_pdf(content, printSettings);
}

function generatePDFContent(data, title) {
    // Check if the passed data is an array, log an error if not
    if (!Array.isArray(data)) {
        console.error('Expected an array but got:', data);
        return ''; // Return empty content if data is not an array
    }

    // Generate the PDF content as an HTML string
    const content = `
        <h2>${title}</h2>
        <table border="1" cellpadding="5" cellspacing="0" style="width: 100%; border-collapse: collapse;">
            <thead>
                <tr>
                   <th>Transaction ID</th>
                        <th>Connection ID</th>
                        <th>Owner Name</th>
                        <th>Mobile No</th>
                        <th>Currenct Amount</th>           
                        <th>Arrear Amount</th>
                        <th>Total Amount</th>
                        <th>Transaction Date</th>
                </tr>
            </thead>
            <tbody>
                ${data.map(row => `
                    <tr>
                        <td>${row.transaction_id}</td>
                        <td>${row.d2d_id}</td>
                        <td>${row.applicant_name_in_english}</td>
                        <td>${row.mobile_number1}</td>
                        <td>${row.amount}</td>
                        <td>${row.arrear_fees}</td>
                        <td>${row.amount}</td>
                        <td>${row.posting_date}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    return content;
}

function confirmAndDayClosed(ulbName) {
    frappe.call({
        method: "door_to_door.utils.common.day_closed_by_user",
        args: {
            ulb: ulbName,
        },
        callback: function(r) {
            if (r.message) {
                console.log("r.message :", r.message);
                frappe.msgprint({
                    title: __('Warning'),
                    indicator: 'orange',
                    message: __('Day-end operations are completed..')
                });
                setTimeout(() => {
                    window.location.href = "/app/d2d";
                }, 2000);
            }
        },
        error: function(err) {
            console.error("Error while checking day status:", err);
        }
    });
}

