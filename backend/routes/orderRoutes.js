// Import Express, MenuItem, and Order models
const express = require("express");
const MenuItem = require("../models/MenuItem");
const Order = require("../models/Order");
const router = express.Router();

// Validate order details, save to MongoDB, and return WhatsApp checkout URL
router.post("/", async(req, res) => {
    try {
        const { customerName, phone, address, notes, items } = req.body;
        if (!customerName || !customerName.trim() || !phone || !phone.trim() || !address || !address.trim() || !Array.isArray(items) || !items.length) {
            return res.status(400).json({ message: "Please complete your name, phone, address and cart." });
        }

        // Check each cart item against the database and calculate safe quantities
        const orderItems = [];
        for (const row of items) {
            const product = await MenuItem.findById(row.productId);
            const quantity = Math.max(1, Math.min(50, Number.parseInt(row.quantity, 10) || 1));
            if (!product || !product.available) {
                return res.status(400).json({ message: "One of the selected foods is unavailable. Refresh the menu." });
            }
            orderItems.push({ productId: product._id, name: product.name, price: product.price, quantity });
        }

        // Calculate total bill and save the new order in MongoDB
        const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const order = await Order.create({
            customerName: customerName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            notes: (notes || "").trim(),
            items: orderItems,
            total,
            status: "New"
        });

        // Format order items and customer info into a WhatsApp message
        const lines = orderItems.map(item => `• ${item.name} x${item.quantity} — Rs ${item.price * item.quantity}`).join("\n");
        const message = [
            "Assalam-o-Alaikum KPK Bites! I want to place an order:",
            `Order ID: ${order._id}`,
            `Name: ${order.customerName}`,
            `Phone: ${order.phone}`,
            `Address: ${order.address}`,
            "Order:",
            lines,
            `Total: Rs ${total}`,
            order.notes ? `Notes: ${order.notes}` : ""
        ].filter(Boolean).join("\n");

        const whatsappNumber = (process.env.WHATSAPP_NUMBER || "923316880149").replace(/\D/g, "");
        res.status(201).json({
            message: "Order saved successfully.",
            orderId: order._id,
            whatsappUrl: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not save order. Check that MongoDB is running." });
    }
});

module.exports = router;