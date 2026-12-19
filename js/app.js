import { db } from "./firebase-config.js";
import {
  ref,
  push,
  set,
  onValue,
  onDisconnect,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  PARTNER_STORES,
  MULTI_STORE_DEALS,
  fetchAllDailyShopifyDeals
} from "./aggregator.js";

const CLIENT_WHATSAPP = "923495848006";
const CLIENT_GMAIL = "Beautyzorevia@gmail.com";

let shopifyDailyDeals = [];
let firebaseDeals = [];
let activeStore = "all";
let searchQuery = "";
let visibleLimit = 12;

const dealsGrid = document.getElementById("dealsGrid");
const dealCount = document.getElementById("dealCount");
const storeFilters = document.getElementById("storeFilters");
const orderModal = document.getElementById("orderModal");
const loadMoreBtn = document.getElementById("loadMoreBtn");

// ==========================================
// 1. REAL-TIME LIVE VISITOR PRESENCE TRACKER
// ==========================================
function initLiveVisitorTracking() {
  const connectedRef = ref(db, ".info/connected");
  const sessionId =
    sessionStorage.getItem("zv_visitor_id") ||
    "vis_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  sessionStorage.setItem("zv_visitor_id", sessionId);

  const visitorRef = ref(db, `live_users/${sessionId}`);

  onValue(connectedRef, (snap) => {
    if (snap.val() === true) {
      // Remove user automatically when they close tab or disconnect
      onDisconnect(visitorRef).remove();

      const isMobile = /Mobi|Android|iPhone/i.test(navigator.userAgent);
      set(visitorRef, {
        sessionId,
        device: isMobile ? "Mobile" : "Desktop",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Dubai",
        page: window.location.hash || "Home",
        onlineAt: new Date().toISOString(),
        timestamp: serverTimestamp()
      });
    }
  });
}

// ==========================================
// 2. TOAST & COUPON COPY
// ==========================================
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3500);
}

window.copyCoupon = function (code) {
  navigator.clipboard.writeText(code);
  showToast(`Coupon "${code}" copied! Apply at checkout.`);
};

// ==========================================
// 3. STORE FILTERS & UNLIMITED DEALS RENDER
// ==========================================
function renderStoreFilters() {
  storeFilters.innerHTML = PARTNER_STORES.map(
    (s) =>
      `<button class="filter-btn ${activeStore === s.id ? "active" : ""}" data-store="${s.id}">${s.name}</button>`
  ).join("");

  storeFilters.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStore = btn.dataset.store;
      visibleLimit = 12;
      renderStoreFilters();
      renderDeals();
    });
  });
}

function getAllCombinedDeals() {
  return [...firebaseDeals, ...shopifyDailyDeals, ...MULTI_STORE_DEALS];
}

function renderDeals() {
  const combined = getAllCombinedDeals();
  const filtered = combined.filter((item) => {
    const matchesStore =
      activeStore === "all" ||
      (item.source || "").toLowerCase().includes(activeStore.toLowerCase());
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.brand || "").toLowerCase().includes(q) ||
      (item.couponCode || "").toLowerCase().includes(q) ||
      (item.source || "").toLowerCase().includes(q);
    return matchesStore && matchesSearch;
  });

  dealCount.textContent = `${filtered.length} Verified Daily UAE Deals`;

  if (filtered.length === 0) {
    dealsGrid.innerHTML = `<p class="empty-msg">No coupons matched your filter. Try another store or keyword.</p>`;
    loadMoreBtn.classList.add("hidden");
    return;
  }

  const sliceToShow = filtered.slice(0, visibleLimit);
  if (filtered.length > visibleLimit) {
    loadMoreBtn.classList.remove("hidden");
    loadMoreBtn.textContent = `Load More Deals (${filtered.length - visibleLimit} remaining)`;
  } else {
    loadMoreBtn.classList.add("hidden");
  }

  dealsGrid.innerHTML = sliceToShow
    .map(
      (deal) => `
      <article class="deal-card">
        <div class="deal-img-wrap">
          <span class="discount-badge">${deal.discount}</span>
          <span class="source-badge">${deal.source}</span>
          <img src="${deal.image}" alt="${deal.title}" loading="lazy" />
        </div>
        <div class="deal-body">
          <span class="deal-brand">${deal.brand} • ${deal.expiry || "Daily UAE Deal"}</span>
          <h3>${deal.title}</h3>
          <div class="price-row">
            <span class="sale-price">AED ${deal.salePrice}</span>
            <span class="orig-price">AED ${deal.originalPrice}</span>
          </div>
          <div class="coupon-box">
            <span>Code: <strong>${deal.couponCode}</strong></span>
            <button type="button" onclick="copyCoupon('${deal.couponCode}')" class="btn-mini-copy">Copy</button>
          </div>
          <button type="button" class="btn-order" data-id="${deal.id}">
            Order Deal Now
          </button>
        </div>
      </article>
    `
    )
    .join("");

  dealsGrid.querySelectorAll(".btn-order").forEach((btn) => {
    btn.addEventListener("click", () => {
      const selected = combined.find((d) => d.id === btn.dataset.id);
      if (selected) openOrderModal(selected);
    });
  });
}

loadMoreBtn.addEventListener("click", () => {
  visibleLimit += 12;
  renderDeals();
});

function openOrderModal(deal) {
  document.getElementById("orderProductId").value = deal.id;
  document.getElementById("orderProductName").value = deal.title;
  document.getElementById("orderCouponUsed").value = deal.couponCode;
  document.getElementById("orderAmount").value = deal.salePrice;
  document.getElementById("orderSource").value = deal.source;

  document.getElementById("modalProductTitle").textContent = deal.title;
  document.getElementById("modalPriceInfo").innerHTML =
    `Deal Price: <strong>AED ${deal.salePrice}</strong> (Was AED ${deal.originalPrice}) • Coupon: <code>${deal.couponCode}</code>`;

  orderModal.classList.remove("hidden");
}

document.getElementById("closeModal").addEventListener("click", () => {
  orderModal.classList.add("hidden");
});

document.getElementById("paymentMethod").addEventListener("change", (e) => {
  const bankBox = document.getElementById("bankBoxWrap");
  if (e.target.value.includes("TD Bank")) {
    bankBox.style.display = "block";
  } else {
    bankBox.style.display = "none";
  }
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  visibleLimit = 12;
  renderDeals();
});

document.getElementById("searchBtn").addEventListener("click", renderDeals);

// ==========================================
// 4. ORDER SUBMISSION -> FIREBASE + GMAIL + WHATSAPP
// ==========================================
document.getElementById("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("submitOrderBtn");
  btn.disabled = true;
  btn.textContent = "Saving Order & Sending Alerts...";

  const orderData = {
    orderCode: "ZOR-" + Math.floor(100000 + Math.random() * 900000),
    productId: document.getElementById("orderProductId").value,
    productName: document.getElementById("orderProductName").value,
    couponCode: document.getElementById("orderCouponUsed").value,
    amountAED: Number(document.getElementById("orderAmount").value),
    sourceStore: document.getElementById("orderSource").value,
    customerName: document.getElementById("custName").value.trim(),
    customerPhone: document.getElementById("custPhone").value.trim(),
    customerEmail: document.getElementById("custEmail").value.trim(),
    customerAddress: document.getElementById("custAddress").value.trim(),
    paymentMethod: document.getElementById("paymentMethod").value,
    paymentRef: document.getElementById("paymentRef").value.trim() || "Not Provided",
    status: "pending",
    createdAt: new Date().toISOString()
  };

  try {
    // A. Save to Firebase Admin Panel (Orders -> Pending)
    const newOrderRef = push(ref(db, "orders"));
    await set(newOrderRef, orderData);

    // B. Send Instant Email to Beautyzorevia@gmail.com
    try {
      await fetch(`https://formsubmit.co/ajax/${CLIENT_GMAIL}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          _subject: `New Zorévia Beauty UAE Order: ${orderData.orderCode} (AED ${orderData.amountAED})`,
          _template: "table",
          _captcha: "false",
          Order_ID: orderData.orderCode,
          Status: "PENDING",
          Product: orderData.productName,
          Source_Store: orderData.sourceStore,
          Coupon_Code: orderData.couponCode,
          Total_Amount: `AED ${orderData.amountAED}`,
          Customer_Name: orderData.customerName,
          Customer_WhatsApp: orderData.customerPhone,
          Customer_Email: orderData.customerEmail,
          UAE_Delivery_Address: orderData.customerAddress,
          Payment_Method: orderData.paymentMethod,
          Bank_Transfer_Ref: orderData.paymentRef
        })
      });
    } catch (mailErr) {
      console.warn("Email relay fallback:", mailErr);
    }

    // C. Send Instant WhatsApp Message to 03495848006
    const waText =
      `*NEW ZORÉVIA BEAUTY UAE ORDER* ✨%0A` +
      `*Order ID:* ${orderData.orderCode}%0A` +
      `*Status:* PENDING%0A` +
      `*Product:* ${orderData.productName}%0A` +
      `*Store:* ${orderData.sourceStore}%0A` +
      `*Coupon:* ${orderData.couponCode}%0A` +
      `*Amount:* AED ${orderData.amountAED}%0A` +
      `*Customer:* ${orderData.customerName}%0A` +
      `*Phone:* ${orderData.customerPhone}%0A` +
      `*Address:* ${orderData.customerAddress}%0A` +
      `*Payment:* ${orderData.paymentMethod}%0A` +
      `*Bank Ref:* ${orderData.paymentRef}`;

    orderModal.classList.add("hidden");
    document.getElementById("orderForm").reset();
    showToast(`Order ${orderData.orderCode} saved! Opening WhatsApp alert...`);

    setTimeout(() => {
      window.open(`https://wa.me/${CLIENT_WHATSAPP}?text=${waText}`, "_blank");
    }, 600);
  } catch (err) {
    showToast("Error placing order: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Place Order & Notify via WhatsApp & Gmail";
  }
});

// ==========================================
// 5. UNLIMITED FIREBASE PRODUCTS & BLOGS LISTENER
// ==========================================
onValue(ref(db, "products"), (snapshot) => {
  const data = snapshot.val();
  firebaseDeals = data
    ? Object.entries(data).map(([key, val]) => ({ id: key, ...val })).reverse()
    : [];
  renderDeals();
});

onValue(ref(db, "blogs"), (snapshot) => {
  const data = snapshot.val();
  if (!data) return;
  const blogsGrid = document.getElementById("blogsGrid");
  document.querySelectorAll(".dynamic-blog").forEach((el) => el.remove());

  const customBlogs = Object.values(data)
    .reverse()
    .map(
      (b) => `
      <article class="blog-card dynamic-blog">
        <span class="blog-tag">${b.tag}</span>
        <h3>${b.title}</h3>
        <p>${b.content}</p>
        <span class="blog-meta">By Zorévia Beauty UAE • Verified Post</span>
      </article>
    `
    )
    .join("");
  blogsGrid.insertAdjacentHTML("afterbegin", customBlogs);
});

// Boot Sequence
initLiveVisitorTracking();
renderStoreFilters();
renderDeals();
fetchAllDailyShopifyDeals().then((dailyItems) => {
  shopifyDailyDeals = dailyItems;
  renderDeals();
});
