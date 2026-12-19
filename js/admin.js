import { auth, db } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  ref,
  onValue,
  update,
  remove,
  push,
  set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  fetchLiveShopifyProducts,
  fetchAllDailyShopifyDeals
} from "./aggregator.js";

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const ordersTableBody = document.getElementById("ordersTableBody");
const liveUsersTableBody = document.getElementById("liveUsersTableBody");

let allOrders = [];
let statusFilter = "all";

// Auth State Observer
onAuthStateChanged(auth, (user) => {
  if (user) {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    document.getElementById("adminUserLabel").textContent = `Logged in as: ${user.email}`;
    loadLiveVisitors();
    loadOrders();
  } else {
    dashboardSection.classList.add("hidden");
    loginSection.classList.remove("hidden");
  }
});

// Admin Login
document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const errEl = document.getElementById("loginError");
  errEl.textContent = "";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    errEl.textContent = "Access Denied: Invalid Admin Gmail or Password.";
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => signOut(auth));

// ==========================================
// 1. LIVE ONLINE VISITORS MONITOR
// ==========================================
function loadLiveVisitors() {
  onValue(ref(db, "live_users"), (snapshot) => {
    const data = snapshot.val();
    const visitors = data ? Object.values(data) : [];
    const count = visitors.length;

    document.getElementById("liveUsersCount").textContent = count;
    document.getElementById("statLiveUsers").textContent = count;

    if (count === 0) {
      liveUsersTableBody.innerHTML = `<tr><td colspan="5">No active visitors on the site right now.</td></tr>`;
      return;
    }

    liveUsersTableBody.innerHTML = visitors
      .map(
        (v) => `
        <tr>
          <td><code>${v.sessionId}</code></td>
          <td>${v.device || "Web"}</td>
          <td>${v.timezone || "UAE / Global"}</td>
          <td>${v.onlineAt ? new Date(v.onlineAt).toLocaleTimeString() : "Just now"}</td>
          <td><span class="badge delivered">ONLINE NOW</span></td>
        </tr>
      `
      )
      .join("");
  });
}

// ==========================================
// 2. ORDERS (PENDING & DELIVERED)
// ==========================================
function loadOrders() {
  onValue(ref(db, "orders"), (snapshot) => {
    const data = snapshot.val();
    allOrders = data
      ? Object.entries(data).map(([firebaseKey, val]) => ({ firebaseKey, ...val })).reverse()
      : [];
    updateStats();
    renderOrdersTable();
  });
}

function updateStats() {
  const total = allOrders.length;
  const pending = allOrders.filter((o) => o.status === "pending").length;
  const delivered = allOrders.filter((o) => o.status === "delivered").length;
  const revenue = allOrders.reduce((sum, o) => sum + (Number(o.amountAED) || 0), 0);

  document.getElementById("statTotal").textContent = total;
  document.getElementById("statPending").textContent = pending;
  document.getElementById("statDelivered").textContent = delivered;
  document.getElementById("statRevenue").textContent = `AED ${revenue}`;
}

function renderOrdersTable() {
  const list =
    statusFilter === "all"
      ? allOrders
      : allOrders.filter((o) => o.status === statusFilter);

  if (list.length === 0) {
    ordersTableBody.innerHTML = `<tr><td colspan="7">No orders found in this category.</td></tr>`;
    return;
  }

  ordersTableBody.innerHTML = list
    .map(
      (o) => `
      <tr>
        <td><strong>${o.orderCode || "N/A"}</strong><br><small>${new Date(o.createdAt).toLocaleString()}</small></td>
        <td>
          <strong>${o.customerName}</strong><br>
          <small>${o.customerPhone} | ${o.customerEmail}</small><br>
          <small>${o.customerAddress}</small>
        </td>
        <td>${o.productName}<br><span class="code-pill">${o.couponCode}</span> (${o.sourceStore})</td>
        <td><strong>AED ${o.amountAED}</strong></td>
        <td><small>${o.paymentMethod}</small><br><small style="color:#34d399;">Ref: ${o.paymentRef || "N/A"}</small></td>
        <td><span class="badge ${o.status}">${o.status.toUpperCase()}</span></td>
        <td class="action-cell">
          ${
            o.status === "pending"
              ? `<button class="btn-sm deliver" onclick="setOrderStatus('${o.firebaseKey}', 'delivered')">Mark Delivered</button>`
              : `<button class="btn-sm pending" onclick="setOrderStatus('${o.firebaseKey}', 'pending')">Set Pending</button>`
          }
          <button class="btn-sm del" onclick="deleteOrder('${o.firebaseKey}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");
}

window.setOrderStatus = async function (key, newStatus) {
  await update(ref(db, `orders/${key}`), { status: newStatus });
};

window.deleteOrder = async function (key) {
  if (confirm("Delete this order record permanently?")) {
    await remove(ref(db, `orders/${key}`));
  }
};

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    statusFilter = btn.dataset.status;
    renderOrdersTable();
  });
});

// ==========================================
// 3. DAILY SYNC & UNLIMITED SHOPIFY IMPORTER
// ==========================================
document.getElementById("syncAllDailyBtn").addEventListener("click", async () => {
  const statusEl = document.getElementById("shopifyStatus");
  statusEl.textContent = "Syncing daily deals from all Shopify stores...";
  const items = await fetchAllDailyShopifyDeals();
  for (const item of items) {
    await set(push(ref(db, "products")), item);
  }
  statusEl.textContent = `✅ Synced ${items.length} fresh daily products to Firebase!`;
});

document.getElementById("shopifyImportForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const domain = document.getElementById("shopifyDomainInput").value.trim();
  const statusEl = document.getElementById("shopifyStatus");
  const btn = document.getElementById("importShopifyBtn");

  btn.disabled = true;
  statusEl.textContent = `Fetching unlimited products from ${domain}...`;

  const products = await fetchLiveShopifyProducts(domain, 50);
  for (const item of products) {
    await set(push(ref(db, "products")), item);
  }

  statusEl.textContent = `✅ Imported ${products.length} products from ${domain}!`;
  btn.disabled = false;
  document.getElementById("shopifyImportForm").reset();
});

// Manual Product / Coupon Adder (Unlimited)
document.getElementById("manualProductForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const orig = Number(document.getElementById("pOrig").value);
  const sale = Number(document.getElementById("pSale").value);
  const pct = Math.max(5, Math.round(((orig - sale) / orig) * 100));

  const newProduct = {
    title: document.getElementById("pTitle").value.trim(),
    brand: document.getElementById("pBrand").value.trim(),
    source: document.getElementById("pSource").value,
    originalPrice: orig,
    salePrice: sale,
    discount: `${pct}% OFF`,
    couponCode: document.getElementById("pCode").value.trim().toUpperCase(),
    image: document.getElementById("pImage").value.trim(),
    expiry: "Verified UAE Deal"
  };

  await set(push(ref(db, "products")), newProduct);
  alert("New product published to live UAE website!");
  e.target.reset();
});

// SEO Blog Publisher
document.getElementById("blogForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const blogPost = {
    tag: document.getElementById("bTag").value.trim(),
    title: document.getElementById("bTitle").value.trim(),
    content: document.getElementById("bContent").value.trim(),
    createdAt: new Date().toISOString()
  };
  await set(push(ref(db, "blogs")), blogPost);
  alert("SEO Blog published!");
  e.target.reset();
});
