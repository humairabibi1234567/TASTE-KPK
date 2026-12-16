// Import Express and the MenuItem model
const express = require("express");
const MenuItem = require("../models/MenuItem");
const router = express.Router();

// Get available menu items sorted by newest first
router.get("/", async (req, res) => {
try {
const items = await MenuItem.find({ available: true }).sort({ createdAt: -1 });
res.json(items);
} catch (error) {
res.status(500).json({ message: "Could not load menu." });
}
});

module.exports = router;