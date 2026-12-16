// Cart array and menu data
const cart = [];
let menuItems = [];
let whatsappNumber = "234567553221";

// Short helper functions for getting elements and formatting Rs
const byId = (id) => document.getElementById(id);
const formatRs = (amount) => `Rs ${Number(amount).toLocaleString("en-PK")}`;

// Escape text so HTML tags or quotes cannot break the page
function safeText(text) {
    return String(text == null ? "" : text).replace(
        /[&<>"']/g,
        (char) =>
        ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        })[char],
    );
}

// 1. Load menu items and WhatsApp number from backend
async function loadMenu() {
    try {
        const menuRes = await fetch("/api/menu");
        if (!menuRes.ok) throw new Error("Menu could not load.");
        menuItems = await menuRes.json();

        const configRes = await fetch("/api/config");
        if (configRes.ok) {
            const config = await configRes.json();
            if (config.whatsappNumber) whatsappNumber = config.whatsappNumber;
        }

        showMenu();
    } catch (err) {
        byId("menuGrid").innerHTML =
            `<p class="loading">${safeText(err.message)} Check server and MongoDB.</p>`;
    }
}

// Display all food items as cards
function showMenu() {
    byId("menuGrid").innerHTML = menuItems
        .map(
            (item) => `
<article class="food-card menu-card">
<div class="food-image" style="background-image:url('${safeText(item.image)}')">
${item.popular ? '<span class="popular-tag">Popular</span>' : ""}
</div>
<div class="food-info">
<small class="category">${safeText(item.category || "Special")}</small>
<h3>${safeText(item.name)}</h3>
<p>${safeText(item.description)}</p>
<strong>${formatRs(item.price)}</strong>
<button class="add-button" data-add="${item._id}">🛒 Add to Cart</button>
</div>
</article>
`,
        )
        .join("");

    // Connect Add to Cart buttons
    document.querySelectorAll("[data-add]").forEach((btn) => {
        btn.onclick = () => addToCart(btn.dataset.add);
    });
}

// 2. Cart functions (add, change quantity, remove, update display)
function addToCart(id) {
    const dish = menuItems.find((item) => item._id === id);
    if (!dish) return;

    const found = cart.find((item) => item.productId === id);
    if (found) {
        found.quantity += 1;
    } else {
        cart.push({
            productId: id,
            name: dish.name,
            price: dish.price,
            quantity: 1,
        });
    }

    updateCart();
    openCart();
}

function changeQty(index, change) {
    if (!cart[index]) return;
    cart[index].quantity += change;
    if (cart[index].quantity <= 0) cart.splice(index, 1);
    updateCart();
}

function updateCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
    );

    byId("cartCount").textContent = totalCount;
    byId("cartTotal").textContent = formatRs(totalPrice);
    byId("checkoutTotal").textContent = formatRs(totalPrice);

    if (!cart.length) {
        byId("cartItems").innerHTML =
            '<p class="empty-cart">Your cart is empty.</p>';
        return;
    }

    byId("cartItems").innerHTML = cart
        .map(
            (item, idx) => `
<div class="cart-row">
<div>
<strong>${safeText(item.name)}</strong><br>
<small>${formatRs(item.price)} each</small>
<div class="quantity-controls">
<button data-minus="${idx}">−</button>
<span>${item.quantity}</span>
<button data-plus="${idx}">+</button>
</div>
</div>
<div>
<strong>${formatRs(item.price * item.quantity)}</strong><br>
<button class="remove-button" data-remove="${idx}">Remove</button>
</div>
</div>
`,
        )
        .join("");

    document.querySelectorAll("[data-minus]").forEach((btn) => {
        btn.onclick = () => changeQty(Number(btn.dataset.minus), -1);
    });
    document.querySelectorAll("[data-plus]").forEach((btn) => {
        btn.onclick = () => changeQty(Number(btn.dataset.plus), 1);
    });
    document.querySelectorAll("[data-remove]").forEach((btn) => {
        btn.onclick = () => {
            cart.splice(Number(btn.dataset.remove), 1);
            updateCart();
        };
    });
}

// 3. Cart drawer and checkout modal controls
function openCart() {
    byId("cartPanel").classList.add("open");
    byId("cartOverlay").classList.add("show");
}

function closeCart() {
    byId("cartPanel").classList.remove("open");
    byId("cartOverlay").classList.remove("show");
}

byId("cartButton").onclick = openCart;
byId("closeCart").onclick = closeCart;
byId("cartOverlay").onclick = closeCart;

byId("checkoutButton").onclick = () => {
    if (!cart.length) {
        alert("Please add food to your cart first.");
        return;
    }
    closeCart();
    byId("checkoutModal").classList.add("show");
};

byId("closeCheckout").onclick = () =>
    byId("checkoutModal").classList.remove("show");
byId("checkoutModal").onclick = (e) => {
    if (e.target === byId("checkoutModal"))
        byId("checkoutModal").classList.remove("show");
};

// 4. Save order to MongoDB and open WhatsApp
byId("checkoutForm").onsubmit = async(e) => {
    e.preventDefault();
    if (!cart.length) return;

    const submitBtn = byId("placeOrderButton");
    const statusMsg = byId("formMessage");
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving order...";
    statusMsg.textContent = "";

    const formData = Object.fromEntries(new FormData(e.currentTarget).entries());
    formData.items = cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
    }));

    try {
        const res = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Order could not be saved.");

        statusMsg.textContent = `Order ${data.orderId} saved. Opening WhatsApp...`;
        cart.length = 0;
        updateCart();

        // Reset checkout form safely before opening WhatsApp
        byId("checkoutForm").reset();
        window.location.href = data.whatsappUrl;
    } catch (err) {
        statusMsg.textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = "Save Order & Continue to WhatsApp";
    }
};

// 5. Mobile menu toggle
const menuBtn = byId("menuToggle");
const navMenu = byId("navLinks");
menuBtn.onclick = () => navMenu.classList.toggle("show");
navMenu.querySelectorAll("a").forEach((link) => {
    link.onclick = () => navMenu.classList.remove("show");
});

// Start loading menu when page opens
loadMenu();