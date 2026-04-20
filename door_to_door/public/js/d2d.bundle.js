frappe.provide('door_to_door');

door_to_door.show_confirmation_dialog = function(title, message, action_label, callback) {
    
	let dialog = new frappe.ui.Dialog({
		title: __(title),
		static: true,
		fields: [{
			fieldtype: 'HTML',
			options: __(message)
		}],
		primary_action_label: __(action_label),
		primary_action: function () {
			callback();
			dialog.hide();
		},
		secondary_action_label: __("Close"),
		secondary_action: function () {
			dialog.hide();
		}
	});
	dialog.show();
}

door_to_door.save_and_call = function(frm, method, args = {}) {
    
	return frm.save().then(function () {
		return frm.call({
			method: method,
			doc: frm.doc,
			args: args
		});
	});
}

door_to_door.show_completion_dialog = function(title, message, action_label, callback) {
	let dialog = new frappe.ui.Dialog({
		title: __(title),
		static: true,
		fields: [{
			fieldtype: 'HTML',
			options: __(message)
		}],
		primary_action_label: __(action_label),
		primary_action: function () {
			callback();
			dialog.hide();
		}
	});
	dialog.show();
}