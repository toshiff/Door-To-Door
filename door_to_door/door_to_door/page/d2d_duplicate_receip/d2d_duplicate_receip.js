frappe.pages['d2d-duplicate-receip'].on_page_load = function(wrapper) {
  var page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Download Duplicate Receipt',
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
    { fieldname: 'select_cityulb_name', label: __("ULB"), fieldtype: 'Link', options: 'ULB', reqd: true ,placeholder: 'Autofill as per ULB'}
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
 
  // Additional Filters
  $('<hr><h4 class="form-section-heading"></h4>').appendTo(nocPage);
  const filters = [
    { fieldname: 'door_to_door_id', label: __("Door to Door ID"), fieldtype: 'Data',placeholder: 'Enter',length: 20},
    // { fieldname: 'connection_type', label: __("Receipt Number"), fieldtype: 'Data' },
    { fieldname: 'receipt_number', label: __("Receipt Number"), fieldtype: 'Data' ,placeholder: 'Enter',length: 20},
    { fieldname: 'mobile_number', label: __("Mobile Number"), fieldtype: 'Data',placeholder: 'Enter',length: 15}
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
 
  // Buttons
  const button_group = $(`
    <div class="form-group row">
     <div class="col-sm-12 text-right">
              <button class="btn btn-outline-danger border border-danger clear-btn btn-md px-5 mr-2" id="clear_btn">Clear</button>
          <button class="btn btn-primary search-btn btn-md px-5" id="search_btn">Search</button>
            </div>
    </div>
  `).appendTo(nocPage);
 
 
  let currentPage = 1;
  const resultsPerPage = 5; // Set the number of records per page
  let totalResults = 0;
  let allResults = []; // Global array to store all results
 
  // Search button click event
  $('#search_btn').on('click', function() {
    
    get_all_cash_desk_entries();
  });
 
  // Clear button click event
  $('#clear_btn').on('click', function() {
    page.body.find('.result-container').remove();
  $(".additional-details-container").remove();
  page.body.find('.no-results-message').remove();
 
    filters.forEach(filter => {
      page[filter.fieldname].set_value('');
    });
    page.body.find('.download-buttons').remove();
  });
 
  function display_results(results) {
  const result_container = $('<div class="result-container" style="background-color: white; padding: 20px;"></div>').appendTo(page.body);
    if (!results.length) {
      display_no_results_message();
      return;
    }
    const table = $(`
      <style>
        .table thead { background-color: #eef2ff; }
        .table tbody tr:hover { background-color: #f5f5f5; }
      </style>
      <h5 style='font-weight: bold;'>Consumer Found </h5>
      <table class="table table-bordered">
        <thead>
          <tr>
            <th>Door To Door ID</th>
            <th>Old ID</th>
            <th>Name</th>
            <th>Address</th>
            <th>Ward</th>
            <th>Zone</th>
            <th>Colony</th>
            <th>View All</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    `).appendTo(result_container);
    results.forEach(result => {
      const row = $(`
        <tr>
          <td><a href="#" class="d2d-id-link">${result.d2d_id || ""}</a></td>
          <td>${result.old_property_id1 || ""}</td>
          <td>${result.consumer_name1 || ""}</td>
          <td>${result.address1 || ""}</td>
          <td>${result.ward || ""}</td>
          <td>${result.zone || ""}</td>
          <td>${result.colony1 || ""}</td>
          <td> <img src="/assets/door_to_door/images/search-02.png" class="open-dialog-btn" data-id="${result.name}" style="cursor:pointer; width:20px; height:20px;" /></td>
        </tr>
      `).appendTo(table.find("tbody"));
      row.find(".d2d-id-link").on("click", function(e) {
        e.preventDefault();
        const clicked_id = $(this).text();
        fetch_additional_details(clicked_id, result.receipt_number, page);
      });
  
      row.find(".open-dialog-btn").on("click", function() {
        open_d2d_dialog(result);
      });
    });
    createPaginationControls(result_container); // Create pagination controls after displaying results
  
  }
  
  function display_no_results_message() {
    if ($('.no-results-message').length === 0) {
        $('<div class="no-results-message" style="text-align: center; margin: 20px;">No results found.</div>').appendTo(page.body);
    }
  }
  
  function createPaginationControls(container) {
    $('.pagination-controls').remove(); // Clear existing controls
    page.body.find('.download-buttons').remove(); // Remove previous download buttons if any
    page.body.find('.no-results-message').remove(); // Remove no result message
    $(".additional-details-container").remove();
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
            get_all_cash_desk_entries();
        }
    });
    $('#next_btn').on('click', function() {
        if (totalResults > currentPage * resultsPerPage) {
            currentPage++;
            get_all_cash_desk_entries();
        }
    });
  }
 
  // Fetch and display all cash desk entries
function get_all_cash_desk_entries() {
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
    filters.name = page.receipt_number.get_value();
    filters.mobile_number = page.mobile_number.get_value();
 
    if (page.door_to_door_id) {
      filters.door_to_door_id = page.door_to_door_id.get_value();
    }
  page.body.find('.result-container').remove();
 
  const start = (currentPage - 1) * resultsPerPage;
  frappe.call({
    method: 'door_to_door.door_to_door.page.d2d_duplicate_receip.d2d_duplicate_receip.get_all_cash_desk_entries',
    args: { filters: JSON.stringify(filters),
      start: start,
     },
    callback: function(r) {
      if (r && r.message && r.message.connections) {
        allResults = r.message.connections; // Store all results
        totalResults = r.message.total_count; // Total count of results
        // display_results(r.message, page, allResults);
        display_results(allResults);
      } else {
        display_no_results_message();
      }
    },
    error: function(error) {
      console.error("Error fetching cash desk entries:", error);
    }
  });
}
 
function fetch_additional_details(d2d_id, receipt_number, page) {
  frappe.call({
    method: 'door_to_door.door_to_door.page.d2d_duplicate_receip.d2d_duplicate_receip.get_additional_details',
    args: { filters: {
      "d2d_id": d2d_id,
      "receipt_number": receipt_number
    } }, // Pass the Door to Door ID to the server method
    callback: function(r) {
      if (r.message) {
        // Pass the fetched data to the display function
        display_additional_details(r.message, page, d2d_id);
      } else {
        frappe.msgprint(__('No additional details found for this Door to Door ID.'));
      }
    }
  });
}
 
function display_additional_details(details, page, d2d_id) {
  // Remove existing additional details if already displayed
  $(".additional-details-container").remove();
 
  // Create a new container for additional details
  const additional_details_container = $(`
    <div class="additional-details-container" style="margin-top: 20px; background-color: #ffffff;">
      <h5 style='font-weight: bold;'>Receipt List</h5>
      <table class="table table-bordered">
        <thead>
          <tr>
           <th id="select-header">Select</th>
            <th>Receipt No.</th>
            <th>Consumer ID</th>
            <th>Receipt Date</th>
            <th>Owner Name</th>
            <th>Owner Name (Hindi)</th>
            <th>Payment Mode</th>
            <th>Paid Amount</th>
            <th>Remark</th>
            <th>User ID</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
  `).appendTo(page.body);
 
  const table_body = additional_details_container.find("tbody");
 
  // Loop through details and create rows
  details.forEach(detail => {
    const paymentMode = detail.cash
      ? "Cash"
      : detail.cheque
      ? "Cheque"
      : detail.pos
      ? "POS"
      : detail.upi
      ? "UPI"
      : detail.amount === "0.0"
      ? "None"
      : "No Payment Method Selected";
 
    const row = $(`
      <tr>
        <td><input type="checkbox" class="consumer-checkbox" data-id="${detail.name || ""}"></td>
        <td>${detail.name || ""}</td>
        <td>${detail.d2d_id || ""}</td>
        <td>${detail.creation ? new Date(detail.creation).toLocaleDateString("en-GB") : ""}</td>
        <td>${detail.consumer_name1 || ""}</td>
        <td>${detail.consumer_name1 || ""}</td>
        <td>${paymentMode}</td>
        <td>${detail.amount || "0.0"}</td>
        <td>${detail.remark || ""}</td>
        <td>${detail.modified_by || ""}</td>
      </tr>
    `).appendTo(table_body);
  page.body.find('.download-buttons').remove(); // Remove previous download buttons if any
  });
 
// Handle selection and download button display
attach_checkbox_event(page);
 
  // Handle single-click and double-click for select header
let clickTimeout;
let allChecked = false; // Track the state of checkbox selection
 
$("#select-header").on("click", function(event) {
  // Clear previous timeout if any (prevents conflict between single and double click)
  if (clickTimeout) {
    clearTimeout(clickTimeout);
    clickTimeout = null;
  }
 
  // Set timeout to differentiate between single and double clicks
  clickTimeout = setTimeout(() => {
    // Single-click: Select all checkboxes and trigger change event
    document.querySelectorAll("input.consumer-checkbox").forEach(cb => {
      cb.checked = true;
      $(cb).trigger('change'); // Trigger change event for each checkbox
    });
    allChecked = true; // Update state
    clickTimeout = null;
  }, 200); // Adjust the delay for recognizing single click
});
 
$("#select-header").on("dblclick", function(event) {
  // Double-click: Uncheck all checkboxes and trigger change event
  if (clickTimeout) {
    clearTimeout(clickTimeout); // Cancel the single-click action
    clickTimeout = null;
  }
  document.querySelectorAll("input.consumer-checkbox").forEach(cb => {
    cb.checked = false;
    $(cb).trigger('change'); // Trigger change event for each checkbox
  });
  allChecked = false; // Update state
});
}
 
function attach_checkbox_event(page) {
  let selectedIds = [];
  $(document).on('change', '.consumer-checkbox', function() {
    selectedIds = $('.consumer-checkbox:checked').map(function() {
      return $(this).data('id');
    }).get(); // Collect all selected IDs
 
    // Toggle download buttons based on selected checkboxes
    if (selectedIds.length > 0) {
      if ($('.download-buttons').length === 0) {
        const downloadButtons = $(`
          <div class="form-group row download-buttons">
            <div class="col-sm-12 text-right">
              <button class="btn btn-primary" id="download_english_id">Download in English</button>
              <button class="btn btn-primary" id="download_hindi_id">Download in Hindi</button>
            </div>
          
          </div><hr>
        `).appendTo(page.body);
 
 
        // Attach event listeners to download buttons
        $('#download_english_id').on('click', () => generate_receipt(selectedIds, getSelectedSection(), 'en'));
        $('#download_hindi_id').on('click', () => generate_receipt(selectedIds, getSelectedSection(), 'hi'));
      }
    } else {
      $('.download-buttons').remove(); // Remove download buttons if no checkboxes are selected
    }
  });
}
 
function getSelectedSection() {
  return $('input[name="section"]:checked').val(); // Retrieve selected section
}
 
 
// //Function for generating the receipts
// function generate_receipt(selectedIds,section, lang) {
//   if(!lang){
//     lang = null
//   }
//   let url = frappe.urllib.get_full_url("/api/method/door_to_door.door_to_door.page.d2d_duplicate_receip.d2d_duplicate_receip.download_documents");
  
//   fetch(url, {
//       method: 'POST',
//       headers: {
//           'Content-Type': 'application/json',
//           'X-Frappe-CSRF-Token': frappe.csrf_token
//       },
//       body: JSON.stringify({
//         docIds: selectedIds,
//         language:lang,
//         doctype: "Cash Desk"
//       })
//   })
//   .then(response => response.blob())
//   .then(blob => {
//       let filename = "Payment-Receipt" ;
//       let file_name = `${filename}.pdf`;
//       // let file_name = `${frm.doc.name}_Duplicate-Receipts.pdf`;
//       let link = document.createElement('a');
//       link.href = window.URL.createObjectURL(blob);
//       link.download = file_name;
//       link.click();
//   })
//   .catch(error => {
//       console.error("Error generating PDF:", error);
//   });
 
// }
 
 
function generate_receipt(selectedIds,section, lang) {
  
  if(!lang){
      lang = null
  }
  const selectedId = Array.isArray(selectedIds) ? selectedIds[0] : selectedIds;
  console.log("selectedId",selectedId);
  
  frappe.call({
      method: "door_to_door.door_to_door.page.d2d_duplicate_receip.d2d_duplicate_receip.download_documents",
      args: {
          docIds: selectedId,
          lang: lang || null,
      },
      callback: function(response) {
          if (response && response.message) {
              const content = response.message; 

              const printSettings = {
                  orientation: 'Portrait', 
                  report_name: `${selectedId}_Duplicate-Receipts.pdf`,
              };
              frappe.render_pdf(content, printSettings);
          } else {
              frappe.msgprint(__('Failed to generate receipt.'));
          }
      },
      error: function() {
          frappe.msgprint(__('There is some issue in generating receipt, please try again'));
      }
  });
}

 
function open_d2d_dialog(result) {
const dialog = new frappe.ui.Dialog({
  title: "Consumer Found",
  fields: [
    { "fieldname": "consumer_id", "fieldtype": "Data", "label": "Door To Door ID", "read_only": 1, "default": result.d2d_id },
    { "fieldname": "old_id", "fieldtype": "Data", "label": "Old ID", "read_only": 1, "default": result.old_property_id1 },
    { "fieldname": "consumer_name", "fieldtype": "Data", "label": "Name", "read_only": 1, "default": result.consumer_name1 },
    { "fieldname": "address", "fieldtype": "Data", "label": "Address", "read_only": 1, "default": result.address1 },
    { "fieldname": "ward", "fieldtype": "Data", "label": "Ward", "read_only": 1, "default": result.ward1 },
    { "fieldname": "zone", "fieldtype": "Data", "label": "Zone", "read_only": 1, "default": result.zone1 },
    { "fieldname": "colony", "fieldtype": "Data", "label": "Colony", "read_only": 1, "default": result.colony1 },
    { "fieldname": "mobile_number", "fieldtype": "Data", "label": "Mobile No", "read_only": 1, "default": result.mobile_number1 },
  ],
  primary_action: null,
  primary_action_label: null
});
 
dialog.set_secondary_action_label('Close');
dialog.set_secondary_action(() => dialog.hide());
dialog.show();
}
};
 

