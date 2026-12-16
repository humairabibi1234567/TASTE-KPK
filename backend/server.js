// Load environment variables from the .env file inside the backend folder
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

// Import required packages and local modules
const express = require("express");
const session = require("express-session");
const mongoose = require("mongoose");
const path = require("path");
const MenuItem = require("./models/MenuItem");

// Import route files for menu, orders, and admin panel
const menuRoutes = require("./routes/menuRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kpk_bites";

// Paths for frontend files and video media folder
const publicFolder = path.join(__dirname, "..", "public");
const mediaFolder = path.join(__dirname, "..", "media");

// Allow Express to read JSON and form data from requests
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Setup login session for the admin panel
app.use(session({
    secret: process.env.SESSION_SECRET || "local-kpk-bites-session-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 1000 * 60 * 60 * 8 }
}));

// Serve HTML, CSS, JS, images, and hero video files
app.use(express.static(publicFolder));
app.use("/media", express.static(mediaFolder));

// Send cleaned WhatsApp number to frontend if requested
app.get("/api/config", (req, res) => {
    res.json({ whatsappNumber: (process.env.WHATSAPP_NUMBER || "923316880149").replace(/\D/g, "") });
});

// Connect API routes and admin page
app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.get("/admin", (req, res) => res.sendFile(path.join(publicFolder, "admin.html")));

// Default dishes inserted only when database menu is empty
const defaultMenu = [
    { name: "Chapli Kebab", description: "Spicy minced beef patty, traditional KPK style, served with naan and onions.", price: 350, category: "BBQ", image: "/images/chapli-kebab.jpg", popular: true },
    { name: "Kabuli Pulao", description: "Fragrant basmati rice, tender beef, raisins and classic KPK flavor.", price: 600, category: "Rice", image: "/images/kabuli-pulao.jpg", popular: false },
    { name: "Shinwari Karahi", description: "Tender chicken cooked with tomato, garlic, ginger and traditional spices.", price: 600, category: "Karahi", image: "/images/shinwari-karahi.jpg", popular: false },
    { name: "Malai Boti", description: "Creamy grilled chicken, marinated in mild spices and yogurt.", price: 400, category: "BBQ", image: "/images/malai-boti.jpg", popular: false }
];

// Add starter menu items if no dishes exist in MongoDB yet
async function seedMenu() {
    const count = await MenuItem.countDocuments();
    if (!count) await MenuItem.insertMany(defaultMenu);
    console.log("Menu ready.");
}

// Connect to MongoDB first, then start the local server
mongoose.connect(MONGODB_URI)
    .then(async() => {
        console.log("MongoDB connected:", MONGODB_URI);
        await seedMenu();
        app.listen(PORT, () => console.log(`KPK Bites running at http://localhost:${PORT}`));
    })
    .catch(error => {
        console.error("MongoDB connection failed:", error.message);
        console.error("Start MongoDB and check MONGODB_URI in .env.");
        process.exit(1);
    });