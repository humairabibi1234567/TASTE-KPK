// Import Express, models, and admin auth middleware
const express = require("express");
const MenuItem = require("../models/MenuItem");
const Order = require("../models/Order");
const requireAdmin = require("../middleware/auth");
const router = express.Router();

// Verify admin login credentials and start session
router.post("/login", (req, res) => {
const username = process.env.ADMIN_USERNAME || "admin";
const password = process.env.ADMIN_PASSWORD || "change-me";
if (req.body.username === username && req.body.password === password) {
req.session.isAdmin = true;
return res.json({ message: "Logged in." });
}
res.status(401).json({ message: "Incorrect username or password." });
});

// Destroy session on admin logout
router.post("/logout", (req, res) => {
req.session.destroy(() => res.json({ message: "Logged out." }));
});

// Return current admin login status
router.get("/me", (req, res) => {
res.json({ loggedIn: Boolean(req.session && req.session.isAdmin) });
});

// Fetch recent orders for the admin panel
router.get("/orders", requireAdmin, async (req, res) => {
try {
const orders = await Order.find().sort({ createdAt: -1 }).limit(200);
res.json(orders);
} catch (error) {
res.status(500).json({ message: "Could not load orders." });
}
});

// Update order status after checking allowed values
router.patch("/orders/:id", requireAdmin, async (req, res) => {
try {
const allowedStatuses = ["New", "Preparing", "Out for delivery", "Completed", "Cancelled"];
if (!allowedStatuses.includes(req.body.status)) {
return res.status(400).json({ message: "Invalid status." });
}
const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
if (!order) return res.status(404).json({ message: "Order not found." });
res.json(order);
} catch (error) {
res.status(500).json({ message: "Could not update order." });
}
});

// Fetch all menu items for admin management
router.get("/menu", requireAdmin, async (req, res) => {
try {
const items = await MenuItem.find().sort({ createdAt: -1 });
res.json(items);
} catch (error) {
res.status(500).json({ message: "Could not load menu items." });
}
});

// Add a new dish to the menu
router.post("/menu", requireAdmin, async (req, res) => {
try {
const { name, description, price, category, image } = req.body;
const numericPrice = Number(price);
if (!name || !name.trim() || !description || !description.trim() || !Number.isFinite(numericPrice) || numericPrice < 1) {
return res.status(400).json({ message: "Enter a name, description and valid price." });
}
const item = await MenuItem.create({
name: name.trim(),
description: description.trim(),
price: numericPrice,
category: category || "Other",
image: image || "",
available: true
});
res.status(201).json(item);
} catch (error) {
res.status(500).json({ message: "Could not add menu item." });
}
});

// Update an existing menu item
router.put("/menu/:id", requireAdmin, async (req, res) => {
try {
const item = await MenuItem.findByIdAndUpdate(
req.params.id,
{
name: req.body.name,
description: req.body.description,
price: Number(req.body.price),
category: req.body.category,
image: req.body.image,
available: req.body.available !== false
},
{ new: true, runValidators: true }
);
if (!item) return res.status(404).json({ message: "Menu item not found." });
res.json(item);
} catch (error) {
res.status(500).json({ message: "Could not update menu item." });
}
});

// Delete a menu item by ID
router.delete("/menu/:id", requireAdmin, async (req, res) => {
try {
const item = await MenuItem.findByIdAndDelete(req.params.id);
if (!item) return res.status(404).json({ message: "Menu item not found." });
res.json({ message: "Menu item deleted." });
} catch (error) {
res.status(500).json({ message: "Could not delete menu item." });
}
});

module.exports = router;