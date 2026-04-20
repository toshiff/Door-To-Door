
frappe.pages['cheque-payment-appro'].on_page_show = function(wrapper) {
    $(wrapper).empty();
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Cheque Payment Approval',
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
        {fieldname: 'cheque_collection_date', label: __("Cheque Collection Date"), placeholder: 'Select', 
            fieldtype: 'Date', reqd: true,default: frappe.datetime.now_date()},
        {
            fieldname: "user_id",
            label: __("User Name"),
            fieldtype: "Link",
            options:"User",
        },
        {fieldname: 'cheque_number', label: __("Cheque Number"), fieldtype: 'Data',placeholder: 'Enter'},
        {fieldname: 'door_to_door_id', label: __("Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter'},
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
    // Create buttons
    const button_group = $(`
        <div class="form-group row">
            <div class="col-sm-12 text-right">
                <button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>               
                <button class="btn btn-primary" id="search_btn" style="width: 224px; height: 35px; font-size: 14px;">
                    Get Pending Cheques
                </button>
            </div>
        </div>
    `).appendTo(nocPage);

    $('#search_btn').on('click', function() {
        const filters = {};
        const cheque_collection_date = page.cheque_collection_date.get_value();
        if (!cheque_collection_date) {
            frappe.msgprint({
                title: __('Warning'),
                indicator: 'orange',
                message: __('Please select Cheque Collection Date First.')
            });
            return;
        }

        filters['cheque_collection_date'] = page.cheque_collection_date.get_value();
        filters['user_id'] = page.user_id.get_value();
        filters['cheque_number'] = page.cheque_number.get_value();
        filters['door_to_door_id'] = page.door_to_door_id.get_value();
        search_Door_to_Door(filters, page);
    });

    $('#clear_btn').on('click', function() {
        page.body.find('.result-container').remove();
            page.cheque_collection_date.set_value('');
            page.cheque_number.set_value('');
            page.door_to_door_id.set_value('');
            });
        }
function search_Door_to_Door(filters, page) {
    // Remove any existing result containers
    page.body.find('.result-container').remove();

    // Make a call to the backend method with the collected filters
    frappe.call({
        method: 'door_to_door.door_to_door.page.cheque_payment_appro.cheque_payment_appro.get_d2d_recipt_cheque_data',
        args: { filters: JSON.stringify(filters) }, // Pass the filters object as a JSON string
        callback: function(r) {
            if (r.message && r.message.data && r.message.data.length > 0) {
                const results = r.message.data; // Access the data property from the response
                display_results(results, page); // Display the results
            } else {
                
                if (!page.body.find('.result-container').length) {
                    display_no_results_message(page); // Pass the page object to the function
                }
            }
        }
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

function display_results(results, page, tableId) {
    // Remove any existing result containers
    const existingResultContainer = page.body.find('.result-container');
    existingResultContainer.remove(); // Clear existing results
    $('.no-results-message').remove();
    if (results.length === 0) {
        display_no_results_message(page);
        return;
    }
    // Create result container if results exist
    const nocPage = page.body.find('.layout-main-section.page-layout-main-section');
    const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(nocPage);

    // Add a button above the table aligned to the right
    const buttonAboveTableContainer = $(`
        <div style="text-align: right; margin-bottom: 20px;">
            <button class="btn btn-secondary" 
                style="background-color: transparent; color: var(--primary); border: 1px solid var(--primary); width: 85px; height: 30px; font-size: 10px; font-family: 'Poppins', sans-serif; display: inline-flex; align-items: center; margin-right: 10px;" 
                onclick="downloadFile('${tableId}', 'excel')">
                <img src="/assets/door_to_door/images/execl_icon.svg" style="width: 16px; height: 15.37px; margin-right: 5px;" />
                Download
            </button>
        </div>
    `).appendTo(result_container);

    // Add "Collection" title above the table
    const collectionTitle = $('<h3 class="collection-title" style="text-align: left; margin-bottom: 20px; font-size: 16px;">ChequeDetails Found</h3>').appendTo(result_container);

    // Create the table
    const table = $(`
        <style>
           .table {
            border-collapse: separate; /* Separate borders between cells */
            border-spacing: 0; /* Remove spacing between cells */
            border-radius: 9px; /* Rounded corners for the table */
            overflow: hidden; /* Ensure the rounded corners are visible */
            border: 1px solid #D9D9D9; /* Apply the border color */
            width: 100%;
        }

        .table thead {
            background-color: #eef2ff;
        }

        .table tbody tr:hover {
            background-color: #f5f5f5;
        }

        .table th, .table td {
            text-align: center; /* Center align all table headers and cells */
            vertical-align: middle; /* Center align vertically */
        }

        .table th:first-child, .table td:first-child {
            border-top-left-radius: 9px; /* Round top-left corner */
            border-bottom-left-radius: 9px; /* Round bottom-left corner */
        }

        .table th:last-child, .table td:last-child {
            border-top-right-radius: 9px; /* Round top-right corner */
            border-bottom-right-radius: 9px; /* Round bottom-right corner */
        }

        .confirm-button {
            color: white;
            background-color: var(--primary-color);
            border: 1px solid var(--primary-color);
            padding: 8px 16px;
            margin-right: 8px;
            cursor: pointer;
            border-radius: 4px;
            width: 120px;
            height: 35.38px;
        }

        .bounce-button {
            color: red;
            background-color: transparent;
            border: 1px solid red;
            padding: 8px 16px;
            cursor: pointer;
            border-radius: 4px;
            width: 120px;
            height: 35.38px;
        }
        </style>
        <table id="${tableId}" class="table table-bordered ">
            <thead>
                <tr>
                    <th style="border: 0.2px"><input type="checkbox" class="select-all-checkbox"></th>
                    <th style="border: 0.2px">Trans. ID</th>
                    <th style="border: 0.2px">Connection ID</th>
                    <th style="border: 0.2px">Owner Name</th>
                    <th style="border: 0.2px">Bank Name</th>
                    <th style="border: 0.2px">Cheque Date</th>
                    <th style="border: 0.2px">Cheque No.</th>
                    <th style="border: 0.2px">Cheque Status</th>
                     <th style="border: 0.2px">Cheque Clear Date <span style="color: red;">*</span></th>
            <th style="border: 0.2px">Token No./Rejection Remark <span style="color: red;">*</span></th>
                    <th style="border: 0.2px"></th> 
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    `).appendTo(result_container);

    // Add rows to the table
    results.forEach(result => {
        const row = $(`
           <tr style="border: 0.2px">
                <td style="border: 0.2px">
                    <input type="checkbox" class="row-checkbox" data-id="${result.name}">
                </td>
                <td style="border: 0.2px">${result.name || ""}</td>
                <td style="border: 0.2px">${result.d2d_id || ""}</td>
                <td style="border: 0.2px">${result.consumer_name1 || "-"}</td>
                <td style="border: 0.2px">${result.bank_name || "-"}</td>
                <td style="border: 0.2px">${result.cdate || "-"}</td>
                <td style="border: 0.2px">${result.cnumber || "-"}</td>
                <td style="border: 0.2px">${result.cheque_status || "Pending"}</td>
                <td style="border: 0.2px">
                    <input type="date" class="form-control cheque-clear-date" value="${''}" data-id="${result.name}">
                </td>
                <td style="border: 0.2px">
                    <input type="text" class="form-control rejection-remark" value="${ ''}" data-id="${result.name}">
                </td>
                <td style="border: 0.2px">
                    <img src="/assets/door_to_door/images/search-02.png" class="view-details-icon" data-id="${result.name}" style="cursor:pointer; width:20px; height:20px;" />
                </td>
            </tr>
        `).appendTo(table.find('tbody'));

        // Add click event for the image
        row.find('.view-details-icon').on('click', function() {
            openDetailDialog(result);
        });
    });

    // Checkbox to select all rows
    $('.select-all-checkbox').on('change', function() {
        const checked = $(this).is(':checked');
        $('.row-checkbox').prop('checked', checked);
    });

    // Action buttons at the bottom
    const buttonContainer = $(`
        <div style="margin-top: 20px; text-align: right;">
            <button class="confirm-button">Confirm</button>
            <button class="bounce-button">Bounce</button>
        </div>
    `).appendTo(result_container);

    buttonContainer.find('.confirm-button').on('click', function() {
        handleAction('Confirmed');
    });

    buttonContainer.find('.bounce-button').on('click', function() {
        handleAction('Bounced');
    });
}

function handleAction(status) {
    const selectedIds = [];
    const selectedRowsData = []; // Array to store the selected row data
    let isValid = true; // Flag to check if all mandatory fields are filled

    $('.row-checkbox:checked').each(function() {
        const id = $(this).data('id'); // Get the row id (result.name)
        selectedIds.push(id);

        // Collect the data from the parent row
        const rowData = $(this).closest('tr').find('td').map(function() {
            return $(this).text().trim(); // Get text from each cell in the row
        }).get();

        // Use the `id` to fetch the `cheque-clear-date` and `rejection-remark` for the row
        const chequeClearDate = $(`input[data-id="${id}"].cheque-clear-date`).val(); // Fetch date from the current row
        const rejectionRemark = $(`input[data-id="${id}"].rejection-remark`).val(); // Fetch remark from the current row
        
        // Check if both mandatory fields are filled
        if (!chequeClearDate || !rejectionRemark) {
            isValid = false; // Set flag to false if any mandatory field is empty
            return false; // Stop the loop on the first invalid row
        }

        // Add the row data along with its ID and the values of mandatory fields
        selectedRowsData.push({ id: id, data: rowData, chequeClearDate: chequeClearDate, rejectionRemark: rejectionRemark });
    });

    if (!isValid) {
        frappe.msgprint(__('Cheque Clear Date and Token No./Rejection Remark are mandatory for all selected rows.'));
        return; // Exit the function if validation fails
    }

    if (selectedIds.length === 0) {
        frappe.msgprint(__('Please select at least one cheque.'));
        return;
    }

    // Collect the cash desk IDs from the selected rows
    const cashDeskIds = selectedRowsData.map(row => row.data[1]); // Adjust the index if needed

    // Now pass the additional data (chequeClearDate and rejectionRemark) to your server
    frappe.call({
        method: 'door_to_door.door_to_door.page.cheque_payment_appro.cheque_payment_appro.update_cheque_status',
        args: {
            status: status,
            cash_desk_id: cashDeskIds, // Send the array directly
            cheque_clear_dates: selectedRowsData.map(row => row.chequeClearDate), // Send the cheque clear dates
            rejection_remarks: selectedRowsData.map(row => row.rejectionRemark) // Send the rejection remarks
        },
        callback: function(response) {
            if (response.message === 'success') {
                window.location.href = '/app/d2d';
            } else {
                frappe.msgprint(__('Failed to update cheque status.'));
            }
        }
    });
}


function openDetailDialog(result) {
    const chequeClearDate = $(`input[data-id="${result.name}"].cheque-clear-date`).val(); // Fetch date from table
    const rejectionRemark = $(`input[data-id="${result.name}"].rejection-remark`).val(); // Fetch remark from table

    const dialog = new frappe.ui.Dialog({
        title: 'Cheque Details',
        fields: [
            {
                label:  __("Connection ID"),
                fieldname: 'door_to_door_id',
                fieldtype: 'Data',
                default: result.d2d_id || '-',
                read_only: true
            },
            {
                label:  __("Cheque Number"),
                fieldname: 'cheque_number',
                fieldtype: 'Data',
                default: result.cnumber || '-',
                read_only: true
            },
            {
                label:  __("Day Closure Status"),
                fieldname: 'day_closure_status',
                fieldtype: 'Data',
                read_only: true
            },
            {
                label:  __("Transaction ID"),
                fieldname: 'transaction_ID',
                fieldtype: 'Data',
                default: result.name || '-',
                read_only: true
            },
            {
                label:  __("Token No./Rejection Remark"),
                fieldname: 'remark',
                fieldtype: 'Data',
                default: rejectionRemark || '-', // Set default from table
                read_only: true
            },
            {
                "fieldname": "column_break_2",
                "fieldtype": "Column Break"
            },
            {
                label:  __("Owner Name"),
                fieldname: 'owner_name',
                fieldtype: 'Data',
                default: result.consumer_name1 || '-',
                read_only: true
            },
            {
                label:  __("Cheque Date"),
                fieldname: 'cheque_date',
                fieldtype: 'Data',
                default: result.cdate || '-',
                read_only: true
            },
            // New fields
            {
                label:  __("Day Closure Date"),
                fieldname: 'day_closure_date',
                fieldtype: 'Data',
                read_only: true
            },
            {
                label:  __("Transaction Date"),
                fieldname: 'transaction_date',
                fieldtype: 'Data',
                default: result.creation_date || '-',
                read_only: true
            },
            {
                "fieldname": "column_break_3",
                "fieldtype": "Column Break"
            },
            {
                label:  __("Mobile No."),
                fieldname: 'mobile_no',
                fieldtype: 'Data',
                read_only: true,
                default: result.mobile_number1 || '-',
            },
            {
                label:  __("Bank Name"),
                fieldname: 'bank_name',
                fieldtype: 'Data',
                default: result.bank_name || '-',
                read_only: true
            },
            {
                label:  __("Day Closure By"),
                fieldname: 'day_closure_by',
                fieldtype: 'Data',
                read_only: true
            },
            {
                label:  __("Transaction Time"),
                fieldname: 'transaction_time',
                fieldtype: 'Data',
                default: result.creation_time || '-',
                read_only: true
            },
            {
                "fieldname": "column_break_3",
                "fieldtype": "Column Break"
            },
            {
                label:  __("Amount"),
                fieldname: 'amount',
                fieldtype: 'Currency',
                default: result.fees_amount || '-',
                read_only: true
            },
            {
                label:  __("Cheque Status"),
                fieldname: 'cheque_status',
                fieldtype: 'Data',
                default:  'Pending',
                read_only: true
            },
            {
                label:  __("Collection By"),
                fieldname: 'collection_by',
                fieldtype: 'Data',
                default: result.current_user || '-',
                read_only: true
            },
            {
                label:  __("Cheque Clear Date"),
                fieldname: 'cheque_clear_date',
                fieldtype: 'Date',
                default: chequeClearDate || '-', // Set default from table
                read_only: true
            },
        ]
    });

    // Open the dialog
    dialog.show();

    // Hide the default close button (X icon)
    dialog.get_close_btn().toggle(false);

    // After the dialog is shown, add a custom "Close" button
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
    if (!table) {
        console.error(`Table with ID "${tableId}" not found.`);
        return;
    }

    const rows = table.rows;
    let tableData = [];

    // Define header row
    const headers = [
        "Transaction ID",
        "Market ID",
        "Owner Name",
        "Bank Name",
        "Cheque Date",
        "Cheque No.",
        "Cheque Status",
        "Cheque Clear Date",
        "Rejection Remark"
    ];
    tableData.push(headers.join('\t')); // Add headers to the first row

    // Extract the table data as an array of objects
    for (let i = 1; i < rows.length; i++) { // Skip the header row
        const cells = rows[i].cells;
        const rowData = [
            cells[1].innerText, // Transaction ID
            cells[2].innerText, // Market ID
            cells[3].innerText, // Owner Name
            cells[4].innerText, // Bank Name
            cells[5].innerText, // Cheque Date
            cells[6].innerText, // Cheque No.
            cells[7].innerText, // Cheque Status
            cells[8].querySelector('input')?.value || '', // Cheque Clear Date
            cells[9].querySelector('input')?.value || ''  // Rejection Remark
        ];
        tableData.push(rowData.join('\t'));
    }

    if (format === 'excel') {
        const tableDataExcel = tableData.join('\n');

        const blob = new Blob([tableDataExcel], { type: 'application/vnd.ms-excel' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `Cheque Payment Approval.xls`; // Set file name
        link.click();
    }
}
