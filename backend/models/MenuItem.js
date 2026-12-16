// Import Mongoose to create a MongoDB schema and model
const mongoose = require("mongoose");

// Define how each food item is saved in the database
const menuItemSchema = new mongoose.Schema(
{
// Dish title shown on the menu card
name: {
type: String,
required: true,
trim: true
},

// Short details about ingredients and taste
description: {
type: String,
required: true,
trim: true
},

// Price in Pakistani Rupees (must be at least 1)
price: {
type: Number,
required: true,
min: 1
},

// Food category such as BBQ, Karahi, or Rice
category: {
type: String,
default: "Other",
trim: true
},

// Image URL path (for example: /images/chapli-kebab.jpg)
image: {
type: String,
default: ""
},

// Shows a "Popular" badge when set to true
popular: {
type: Boolean,
default: false
},

// Controls whether customers can currently order this item
available: {
type: Boolean,
default: true
}
},
{
// Automatically add createdAt and updatedAt timestamps
timestamps: true
}
);

// Create and export the MenuItem model
module.exports = mongoose.model("MenuItem", menuItemSchema);