// Helper to get an element by its ID
const byId = (id) => document.getElementById(id);
// Send JSON requests to backend API routes and handle errors
async function api(url, options = {}) {
    const response = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
}
// Show the admin dashboard and load orders after login
function showDashboard() {
    byId("loginPanel").hidden = true;
    byId("dashboard").hidden = false;
    loadOrders();
}
// Check if an admin session is already active when page opens
async function checkLogin() {
    try {
        const result = await api("/api/admin/me");
        if (result.loggedIn) showDashboard();
    } catch (_) {}
}
// Handle admin login form submission
byId("loginForm").onsubmit = async(event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
        await api("/api/admin/login", {
            method: "POST",
            body: JSON.stringify(form),
        });
        showDashboard();
    } catch (error) {
        byId("loginMessage").textContent = error.message;
    }
};
// Log out and reload the admin page
byId("logoutButton").onclick = async() => {
    await api("/api/admin/logout", { method: "POST" });
    location.reload();
};
// Switch between Customer Orders and Manage Menu tabs
document.querySelectorAll("[data-tab]").forEach((button) => {
    button.onclick = () => {
        document
            .querySelectorAll("[data-tab]")
            .forEach((b) => b.classList.toggle("active", b === button));
        byId("ordersTab").hidden = button.dataset.tab !== "orders";
        byId("menuTab").hidden = button.dataset.tab !== "menu";
        if (button.dataset.tab === "menu") loadAdminMenu();
    };
});
// Load orders from the backend and attach status change handlers
async function loadOrders() {
    try {
        const orders = await api("/api/admin/orders");
        const statuses = [
            "New",
            "Preparing",
            "Out for delivery",
            "Completed",
            "Cancelled",
        ];
        byId("ordersList").innerHTML = orders.length ?
            orders
            .map(
                (order) => `
<article class="admin-card">
<div class="admin-card-head">
<div>
<h3>${esc(order.customerName)} <small>· ${new Date(order.createdAt).toLocaleString()}</small></h3>
<p>${esc(order.phone)} · ${esc(order.address)}</p>
</div>
<strong>${rs(order.total)}</strong>
</div>
<p>${order.items.map((item) => `${esc(item.name)} × ${item.quantity}`).join(" · ")}</p>
<div class="status-row">
<span>Order: ${order._id}</span>
<select data-status="${order._id}">
${statuses.map((s) => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}
</select>
</div>
</article>
`,
)
.join("")
: "<p>No orders yet.</p>";
document.querySelectorAll("[data-status]").forEach((select) => {
select.onchange = async () => {
try {
await api(`/api/admin/orders/${select.dataset.status}`, {
method: "PATCH",
body: JSON.stringify({ status: select.value }),
});
} catch (error) {
alert(error.message);
}
};
});
} catch (error) {
byId("ordersList").textContent = error.message;
}
}
// Load all menu items for editing or deleting
async function loadAdminMenu() {
try {
const items = await api("/api/admin/menu");
byId("menuAdminList").innerHTML = items.length
? items
.map(
(item) => `
<article class="admin-card admin-menu-card">
<div>
<h3>${esc(item.name)} — ${rs(item.price)}</h3>
<p>${esc(item.category)} · ${item.available ? "Available" : "Hidden"}</p>
</div>
<div class="admin-actions">
<button data-edit="${item._id}">Edit</button>
<button data-delete="${item._id}">Delete</button>
</div>
</article>
`,
)
.join("")
: "<p>No menu items.</p>";
document.querySelectorAll("[data-edit]").forEach((button) => {
button.onclick = () =>
editMenu(items.find((i) => i._id === button.dataset.edit));
});
document.querySelectorAll("[data-delete]").forEach((button) => {
button.onclick = async () => {
if (!confirm("Delete this menu item?")) return;
try {
await api(`/api/admin/menu/${button.dataset.delete}`, {
method: "DELETE",
});
loadAdminMenu();
} catch (error) {
alert(error.message);
}
};
});
} catch (error) {
byId("menuAdminList").textContent = error.message;
}
}
// Fill the menu form with an existing dish's details for editing
function editMenu(item) {
const form = byId("menuForm");
const fields = {
id: item._id,
name: item.name,
description: item.description,
price: item.price,
category: item.category,
image: item.image,
};
Object.entries(fields).forEach(([key, value]) => {
form.elements[key].value = value || "";
});
byId("menuFormTitle").textContent = "Edit Food Item";
byId("cancelEdit").hidden = false;
}
// Cancel edit mode and clear the form
byId("cancelEdit").onclick = resetMenuForm;
// Reset menu form back to "Add Food Item" mode
function resetMenuForm() {
byId("menuForm").reset();
byId("menuForm").elements.id.value = "";
byId("menuFormTitle").textContent = "Add Food Item";
byId("cancelEdit").hidden = true;
}
// Create a new menu item or update an existing one
byId("menuForm").onsubmit = async (event) => {
event.preventDefault();
const form = Object.fromEntries(new FormData(event.currentTarget).entries());
const id = form.id;
delete form.id;
form.price = Number(form.price);
try {
await api(id ? `/api/admin/menu/${id}` : "/api/admin/menu", {
method: id ? "PUT" : "POST",
body: JSON.stringify(form),
});
resetMenuForm();
loadAdminMenu();
} catch (error) {
alert(error.message);
}
};
// Escape special HTML characters to prevent XSS
function esc(s) {
return String(s ?? "").replace(
/[&<>"']/g,
(c) =>
({
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;",
})[c],
);
}
// Format numbers into Pakistani Rupee strings
function rs(n) {
return `Rs ${Number(n).toLocaleString("en-PK")}`;
}
checkLogin();