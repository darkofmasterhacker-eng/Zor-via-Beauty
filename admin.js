import { ref, onValue, push, set, update, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { db, SITE_CONFIG } from "./firebase-config.js";

let allOrders = [];
let orderStatusFilter = "ALL";

const loginGate = document.getElementById("adminLoginGate");
const dashboard = document.getElementById("adminDashboard");

document.getElementById("adminLoginBtn").addEventListener("click", () => {
  const pass = document.getElementById("adminPassInput").value;
  if (pass === SITE_CONFIG.adminPassword) {
    sessionStorage.setItem("zorevia_admin", "true");
    loginGate.classList.add("hidden");
    dashboard.classList.remove("hidden");
  } else {
    document.getElementById("loginError").textContent = "Invalid Admin Password!";
  }
});

if (sessionStorage.getItem("zorevia_admin") === "true") {
  loginGate.classList.add("hidden");
  dashboard.classList.remove("hidden");
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("zorevia_admin");
  location.reload();
});

// Live Online Visitors Count
onValue(ref(db, "traffic/liveUsers"), (snapshot) => {
  const data = snapshot.val();
  const count = data ? Object.keys(data).length : 0;
  document.getElementById("trafficLiveCount").textContent = count;
});

// Total & Today's Traffic Stats
onValue(ref(db, "traffic/stats"), (snapshot) => {
  const stats = snapshot.val() || {};
  const todayKey = `daily_${new Date().toISOString().split("T")[0]}`;
  document.getElementById("trafficTotalCount").textContent = stats.totalViews || 0;
  document.getElementById("trafficTodayCount").textContent = stats[todayKey] || 0;
  document.getElementById("trafficDeviceRatio").textContent = `${stats.mobileViews || 0} / ${stats.desktopViews || 0}`;
});

// Recent Visitor Logs
onValue(ref(db, "traffic/logs"), (snapshot) => {
  const data = snapshot.val();
  const tbody = document.getElementById("trafficLogsBody");
  if (!data) {
    tbody.innerHTML = `<tr><td colspan="4">Waiting for live visitors...</td></tr>`;
    return;
  }
  const logs = Object.values(data).reverse().slice(0, 10);
  tbody.innerHTML = logs.map((log) => `
    <tr>
      <td>${new Date(log.visitedAt).toLocaleString()}</td>
      <td><strong>${log.device}</strong></td>
      <td>${log.timezone}</td>
      <td>${log.source}</td>
    </tr>
  `).join("");
});

// Listen to Orders
onValue(ref(db, "orders"), (snapshot) => {
  const data = snapshot.val();
  allOrders = data ? Object.entries(data).map(([key, val]) => ({ key, ...val })).reverse() : [];
  renderOrdersTable();
});

function renderOrdersTable() {
  const total = allOrders.length;
  const pending = allOrders.filter((o) => o.status === "Pending").length;
  const delivered = allOrders.filter((o) => o.status === "Delivered").length;
  const revenue = allOrders
    .filter((o) => o.status === "Delivered")
    .reduce((sum, o) => sum + Number(o.totalAED || 0), 0);

  document.getElementById("statTotalOrders").textContent = total;
  document.getElementById("statPendingOrders").textContent = pending;
  document.getElementById("statDeliveredOrders").textContent = delivered;
  document.getElementById("statRevenue").textContent = `AED ${revenue}`;

  const filtered = allOrders.filter((o) => orderStatusFilter === "ALL" || o.status === orderStatusFilter);
  const tbody = document.getElementById("adminOrdersBody");

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7">No orders found in this category.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((o) => `
    <tr>
      <td><strong>${o.orderId}</strong></td>
      <td>
        <strong>${o.customerName}</strong><br/>
        <small>${o.customerPhone} • ${o.emirate}</small><br/>
        <small>${o.address}</small>
      </td>
      <td>${o.items}</td>
      <td><strong>AED ${o.totalAED}</strong></td>
      <td>${o.paymentMethod}</td>
      <td><span class="status-pill ${o.status}">${o.status}</span></td>
      <td>
        <button class="btn-solid" onclick="toggleOrderStatus('${o.key}', '${o.status}')">
          Mark ${o.status === "Pending" ? "Delivered" : "Pending"}
        </button>
      </td>
    </tr>
  `).join("");
}

window.toggleOrderStatus = async function (firebaseKey, currentStatus) {
  const nextStatus = currentStatus === "Pending" ? "Delivered" : "Pending";
  await update(ref(db, `orders/${firebaseKey}`), { status: nextStatus });
};

document.querySelectorAll(".order-filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".order-filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    orderStatusFilter = btn.dataset.status;
    renderOrdersTable();
  });
});

document.getElementById("addCouponForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    store: document.getElementById("cpStore").value.trim(),
    code: document.getElementById("cpCode").value.trim().toUpperCase(),
    discount: document.getElementById("cpDiscount").value.trim(),
    title: document.getElementById("cpTitle").value.trim(),
    link: document.getElementById("cpLink").value.trim()
  };
  await set(push(ref(db, "coupons")), payload);
  e.target.reset();
});

onValue(ref(db, "coupons"), (snapshot) => {
  const data = snapshot.val();
  const container = document.getElementById("adminCouponsList");
  if (!data) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = Object.entries(data).map(([key, c]) => `
    <div class="mini-list-item">
      <span><strong>${c.code}</strong> (${c.store} - ${c.discount})</span>
      <button class="danger-btn" onclick="deleteNode('coupons/${key}')">Delete</button>
    </div>
  `).join("");
});

document.getElementById("addProductForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById("prName").value.trim(),
    store: document.getElementById("prStore").value,
    category: document.getElementById("prCategory").value,
    oldPrice: Number(document.getElementById("prOldPrice").value),
    price: Number(document.getElementById("prPrice").value),
    code: document.getElementById("prCode").value.trim().toUpperCase(),
    image: document.getElementById("prImage").value.trim()
  };
  await set(push(ref(db, "products")), payload);
  e.target.reset();
});

onValue(ref(db, "products"), (snapshot) => {
  const data = snapshot.val();
  const container = document.getElementById("adminProductsList");
  if (!data) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = Object.entries(data).map(([key, p]) => `
    <div class="mini-list-item">
      <span><strong>${p.name}</strong> (${p.store} - AED ${p.price})</span>
      <button class="danger-btn" onclick="deleteNode('products/${key}')">Delete</button>
    </div>
  `).join("");
});

window.deleteNode = async function (path) {
  await remove(ref(db, path));
};
