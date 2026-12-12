const inventory = [
    { sku: "ELEC-1001", name: "Wireless Mouse", category: "Electronics", location: "Main Warehouse", quantity: 145, reorder: 30, cost: 850 },
    { sku: "ELEC-1002", name: "USB-C Hub", category: "Electronics", location: "Store A", quantity: 18, reorder: 25, cost: 3200 },
    { sku: "FURN-2001", name: "Office Chair", category: "Furniture", location: "Main Warehouse", quantity: 8, reorder: 10, cost: 12500 },
    { sku: "FOOD-3001", name: "Premium Tea 250g", category: "Food", location: "Store B", quantity: 96, reorder: 40, cost: 420 },
    { sku: "CLTH-4001", name: "Cotton T-Shirt", category: "Clothing", location: "Store A", quantity: 0, reorder: 20, cost: 780 },
    { sku: "STAT-5001", name: "A4 Copy Paper", category: "Stationery", location: "Main Warehouse", quantity: 240, reorder: 50, cost: 650 }
];

let movements = [
    { date: "12 Dec 2026, 09:42", type: "Stock In", product: "Wireless Mouse", quantity: "+50", reference: "PO-2026-101", user: "A. Mwangi" },
    { date: "12 Dec 2026, 08:15", type: "Stock Out", product: "Office Chair", quantity: "-3", reference: "SO-2026-087", user: "J. Otieno" },
    { date: "11 Dec 2026, 16:20", type: "Adjustment", product: "Cotton T-Shirt", quantity: "-12", reference: "ADJ-2026-044", user: "Administrator" },
    { date: "11 Dec 2026, 14:05", type: "Stock In", product: "A4 Copy Paper", quantity: "+100", reference: "PO-2026-099", user: "A. Mwangi" }
];

const currency = new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0
});

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function stockStatus(item) {
    if (item.quantity === 0) {
        return { key: "out", label: "Out of Stock", className: "status-out" };
    }
    if (item.quantity <= item.reorder) {
        return { key: "low", label: "Low Stock", className: "status-low" };
    }
    return { key: "good", label: "In Stock", className: "status-good" };
}

function renderInventory() {
    const tableBody = document.getElementById("inventory-table-body");
    if (!tableBody) return;

    const search = document.getElementById("inventory-search").value.trim().toLowerCase();
    const category = document.getElementById("inventory-category-filter").value;
    const stockStatusFilter = document.getElementById("inventory-stock-filter").value;
    const location = document.getElementById("inventory-location-filter").value;

    const filtered = inventory.filter(item => {
        const status = stockStatus(item).key;
        return (!search || item.name.toLowerCase().includes(search) || item.sku.toLowerCase().includes(search))
            && (!category || item.category === category)
            && (!stockStatusFilter || status === stockStatusFilter)
            && (!location || item.location === location);
    });

    tableBody.innerHTML = filtered.length ? filtered.map(item => {
        const status = stockStatus(item);
        return `<tr>
            <td>${escapeHtml(item.sku)}</td>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td>${escapeHtml(item.category)}</td>
            <td>${escapeHtml(item.location)}</td>
            <td><strong>${item.quantity}</strong></td>
            <td>${item.reorder}</td>
            <td>${currency.format(item.cost)}</td>
            <td><strong>${currency.format(item.quantity * item.cost)}</strong></td>
            <td><span class="stock-status ${status.className}">${status.label}</span></td>
            <td><button type="button" class="action-link" data-adjust-sku="${escapeHtml(item.sku)}">Adjust</button></td>
        </tr>`;
    }).join("") : `<tr class="empty-row"><td colspan="10">No inventory items match the selected filters</td></tr>`;

    const totalUnits = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const totalValue = inventory.reduce((sum, item) => sum + item.quantity * item.cost, 0);
    document.getElementById("inventory-total-units").textContent = totalUnits.toLocaleString();
    document.getElementById("inventory-total-value").textContent = currency.format(totalValue);
    document.getElementById("inventory-low-stock").textContent =
        inventory.filter(item => item.quantity > 0 && item.quantity <= item.reorder).length;
    document.getElementById("inventory-out-stock").textContent =
        inventory.filter(item => item.quantity === 0).length;
}

function renderMovements() {
    const movementList = document.getElementById("stock-movement-list");
    if (!movementList) return;

    const filter = document.getElementById("movement-filter").value;
    const filtered = movements.filter(movement => !filter || movement.type === filter);
    movementList.innerHTML = filtered.length ? filtered.map(movement => {
        const typeClass = movement.type === "Stock In"
            ? "movement-in"
            : movement.type === "Stock Out"
                ? "movement-out"
                : "movement-adjustment";
        return `<div class="movement-row">
            <span>${escapeHtml(movement.date)}</span>
            <span class="movement-type ${typeClass}">${escapeHtml(movement.type)}</span>
            <span><strong>${escapeHtml(movement.product)}</strong></span>
            <span>${escapeHtml(movement.quantity)} units</span>
            <span>${escapeHtml(movement.reference)} &middot; ${escapeHtml(movement.user)}</span>
        </div>`;
    }).join("") : `<div class="empty-row" style="padding:24px;text-align:center;color:#94a3b8">No stock movements found</div>`;
}

function openAdjustment(sku) {
    const modal = document.getElementById("stock-adjustment-modal");
    if (!modal) return;
    modal.hidden = false;
    if (sku) document.getElementById("adjust-product").value = sku;
    document.getElementById("adjust-quantity").focus();
}

function closeAdjustment() {
    const modal = document.getElementById("stock-adjustment-modal");
    const form = document.getElementById("stock-adjustment-form");
    if (modal) modal.hidden = true;
    if (form) form.reset();
}

function populateProducts() {
    const select = document.getElementById("adjust-product");
    if (!select) return;
    select.innerHTML = inventory.map(item =>
        `<option value="${escapeHtml(item.sku)}">${escapeHtml(item.name)} (${escapeHtml(item.sku)})</option>`
    ).join("");
}

function initializeInventoryPage() {
    ["inventory-search", "inventory-category-filter", "inventory-stock-filter", "inventory-location-filter"]
        .forEach(id => {
            const element = document.getElementById(id);
            if (element) element.addEventListener("input", renderInventory);
        });

    const movementFilter = document.getElementById("movement-filter");
    if (movementFilter) movementFilter.addEventListener("change", renderMovements);

    const adjustmentButton = document.getElementById("stock-adjustment-btn");
    if (adjustmentButton) adjustmentButton.addEventListener("click", () => openAdjustment());

    ["close-stock-modal", "cancel-stock-adjustment"].forEach(id => {
        const button = document.getElementById(id);
        if (button) button.addEventListener("click", closeAdjustment);
    });

    const modal = document.getElementById("stock-adjustment-modal");
    if (modal) {
        modal.addEventListener("click", event => {
            if (event.target.id === "stock-adjustment-modal") closeAdjustment();
        });
    }

    const tableBody = document.getElementById("inventory-table-body");
    if (tableBody) {
        tableBody.addEventListener("click", event => {
            const button = event.target.closest("[data-adjust-sku]");
            if (button) openAdjustment(button.dataset.adjustSku);
        });
    }

    const adjustmentForm = document.getElementById("stock-adjustment-form");
    if (adjustmentForm) {
        adjustmentForm.addEventListener("submit", event => {
            event.preventDefault();
            const sku = document.getElementById("adjust-product").value;
            const type = document.getElementById("adjust-type").value;
            const quantity = Number(document.getElementById("adjust-quantity").value);
            const location = document.getElementById("adjust-location").value;
            const reference = document.getElementById("adjust-reference").value.trim()
                || "ADJ-" + Date.now().toString().slice(-6);
            const item = inventory.find(product => product.sku === sku);
            if (!item || quantity < 0) return;

            let change = quantity;
            if (type === "Stock Out") change = -quantity;
            if (type === "Adjustment") change = quantity - item.quantity;
            item.quantity = type === "Adjustment"
                ? quantity
                : Math.max(0, item.quantity + change);
            if (location) item.location = location;

            movements.unshift({
                date: new Date().toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }),
                type,
                product: item.name,
                quantity: change >= 0 ? `+${change}` : `${change}`,
                reference,
                user: "Administrator"
            });

            closeAdjustment();
            renderInventory();
            renderMovements();
        });
    }

    const exportButton = document.getElementById("export-inventory-btn");
    if (exportButton) {
        exportButton.addEventListener("click", () => {
            const headers = ["SKU", "Product", "Category", "Location", "On Hand", "Reorder Level", "Unit Cost", "Stock Value"];
            const rows = inventory.map(item => [
                item.sku,
                item.name,
                item.category,
                item.location,
                item.quantity,
                item.reorder,
                item.cost,
                item.quantity * item.cost
            ]);
            const csv = [headers, ...rows]
                .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(","))
                .join("\n");
            const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "stockpro-inventory.csv";
            link.click();
            URL.revokeObjectURL(url);
        });
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeAdjustment();
    });

    populateProducts();
    renderInventory();
    renderMovements();
}

function initializeShare() {
    const shareButton = document.getElementById("share-btn");
    if (!shareButton) return;

    shareButton.addEventListener("click", async () => {
        const shareData = {
            title: "StockPro Enterprise",
            text: "Open the StockPro Enterprise inventory dashboard",
            url: window.location.href
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(window.location.href);
                shareButton.textContent = "Copied";
                window.setTimeout(() => { shareButton.textContent = "Share"; }, 1800);
            } else {
                window.prompt("Copy this website link:", window.location.href);
            }
        } catch (error) {
            if (error.name !== "AbortError") {
                window.prompt("Copy this website link:", window.location.href);
            }
        }
    });
}

function initializeNavigation() {
    const menuItems = document.querySelectorAll("#sidebar nav a[data-page]");
    const inventoryPage = document.getElementById("inventory-page");
    const placeholderPage = document.getElementById("placeholder-page");
    if (!menuItems.length) return;

    const pageDetails = {
        dashboard: ["Dashboard", "Monitor your business operations and inventory", "Dashboard Overview"],
        products: ["Product Management", "Register, monitor and manage business products", "Product Directory"],
        inventory: ["Inventory Management", "Monitor stock levels, movements and warehouse operations", "Inventory"],
        suppliers: ["Supplier Management", "Manage suppliers and vendor relationships", "Suppliers"],
        sales: ["Sales & Orders", "Track customer orders and sales transactions", "Sales & Orders"],
        analytics: ["Analytics", "Analyze inventory and business performance", "Business Analytics"],
        settings: ["Settings", "Configure your StockPro Enterprise account", "System Settings"]
    };

    menuItems.forEach(item => {
        item.addEventListener("click", event => {
            event.preventDefault();
            const page = item.dataset.page;
            const details = pageDetails[page] || [page, "Manage this section of StockPro", page];

            menuItems.forEach(link => link.classList.remove("active"));
            item.classList.add("active");

            if (page === "inventory" && inventoryPage) {
                inventoryPage.hidden = false;
                if (placeholderPage) placeholderPage.hidden = true;
            } else if (inventoryPage && placeholderPage) {
                inventoryPage.hidden = true;
                placeholderPage.hidden = false;
                document.getElementById("placeholder-title").textContent = details[0];
                document.getElementById("placeholder-description").textContent = details[1];
                document.getElementById("placeholder-panel-title").textContent = details[2];
            }

            history.replaceState(null, "", `#${page}`);
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    });

    const initialPage = window.location.hash.replace("#", "");
    const initialLink = Array.from(menuItems).find(link => link.dataset.page === initialPage);
    if (initialLink) initialLink.click();
}

function initializeLogin() {
    const form = document.getElementById("login-form");
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("login-message");
        if (!email || !password) {
            message.textContent = "Please enter your email and password.";
            message.style.color = "#dc2626";
            return;
        }
        message.textContent = "Sign-in successful. Opening dashboard...";
        message.style.color = "#16a765";
        window.setTimeout(() => {
            window.location.href = "index.html";
        }, 500);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    const currentDate = document.getElementById("current-date");
    if (currentDate) {
        currentDate.textContent = new Intl.DateTimeFormat("en-KE", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        }).format(new Date());
    }
    initializeInventoryPage();
    initializeNavigation();
    initializeShare();
    initializeLogin();

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
});
