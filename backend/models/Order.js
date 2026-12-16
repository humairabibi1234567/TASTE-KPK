// Import Mongoose to create the customer order schema
const mongoose = require("mongoose");

// Structure of each order placed from the checkout modal
const orderSchema = new mongoose.Schema(
{
// Customer's full name
customerName: {
type: String,
required: true,
trim: true
},

// Customer's phone or WhatsApp number
phone: {
type: String,
required: true,
trim: true
},

// Delivery location or address
address: {
type: String,
required: true,
trim: true
},

// Optional instructions from the customer
notes: {
type: String,
default: "",
trim: true
},

// List of menu items included in this order
items: [
{
productId: {
type: mongoose.Schema.Types.ObjectId,
ref: "MenuItem"
},
name: String,
price: Number,
quantity: Number
}
],

// Final order amount in Pakistani Rupees
total: {
type: Number,
required: true,
min: 1
},

// Current progress of the order in the admin panel
status: {
type: String,
enum: ["New", "Preparing", "Out for delivery", "Completed", "Cancelled"],
default: "New"
}
},
{
// Automatically save order creation and update times
timestamps: true
}
);

// Create and export the Order model
module.exports = mongoose.model("Order", orderSchema);