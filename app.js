import { ref, onValue, push, set, update, increment, onDisconnect } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { db, SITE_CONFIG } from "./firebase-config.js";

const DEFAULT_COUPONS = [
  { id: "c1", store: "Noon UAE", code: "NOONGLOW15", discount: "15% OFF", title: "Extra 15% Off CeraVe, Eucerin & Cetaphil Skincare on Noon Dubai", link: "https://www.noon.com/uae-en/" },
  { id: "c2", store: "Sephora ME", code: "ZOREVIA25", discount: "25% OFF", title: "25% Discount on Luxury Serums & Dior Skincare UAE", link: "https://www.sephora.ae/" },
  { id: "c3", store: "Amazon.ae", code: "UAESKIN20", discount: "AED 40 OFF", title: "Save AED 40 on Korean Skincare & Beauty of Joseon Sets", link: "https://www.amazon.ae/" },
  { id: "c4", store: "Namshi", code: "NAMSHI18", discount: "18% OFF", title: "Flat 18% Off La Roche-Posay & Vichy Sunscreens Across UAE", link: "https://www.namshi.com/uae-en/" },
  { id: "c5", store: "Faces UAE", code: "FACES15", discount: "15% OFF", title: "15% Off Estée Lauder & Clinique Hydration Kits in Dubai", link: "https://www.faces.com/ae-en" }
];

const DEFAULT_PRODUCTS = [
  { id: "p1", name: "La Roche-Posay Anthelios UVmune 400 SPF 50+", store: "Noon UAE", category: "Sunscreen", oldPrice: 145, price: 98, code: "NOONGLOW15", image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80" },
  { id: "p2", name: "The Ordinary Niacinamide 10% + Zinc 1% Serum", store: "Sephora ME", category: "Serums", oldPrice: 68, price: 49, code: "ZOREVIA25", image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80" },
  { id: "p3", name: "CeraVe Hydrating Facial Cleanser 473ml", store: "Amazon.ae", category: "Cleansers", oldPrice: 95, price: 69, code: "UAESKIN20", image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80" },
  { id: "p4", name: "Beauty of Joseon Relief Sun Rice + Probiotics", store: "Namshi", category: "Sunscreen", oldPrice: 89, price: 62, code: "NAMSHI18", image: "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=600&q=80" },
  { id: "p5", name: "COSRX Advanced Snail 96 Mucin Power Essence", store: "Faces UAE", category: "Moisturizers", oldPrice: 110, price: 78, code: "FACES15", image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80" },
  { id: "p6", name: "Vichy Minéral 89 Hyaluronic Acid Booster", store: "Noon UAE", category: "Serums", oldPrice: 165, price: 119, code: "NOONGLOW15", image: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80" }
];

let couponsList = [...DEFAULT_COUPONS];
let productsList = [...DEFAULT_PRODUCTS];
let cart = [];
let activeStore = "ALL";
let activeCategory = "ALL";
let searchQuery = "";
let appliedDiscountPercent = 0;

// Live Website Traffic & Presence Tracker
function initTrafficTracker() {
  try {
    const todayKey = new Date().toISOString().split("T")[0];
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const deviceType = isMobile ? "Mobile" : "Desktop";
    const referrer = document.referrer ? new URL(document.referrer).hostname : "Direct / Google Search";
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown";

    update(ref(db, "traffic/stats"), {
      totalViews: increment(1),
      [`daily_${todayKey}`]: increment(1),
      [isMobile ? "mobileViews" : "desktopViews"]: increment(1)
    });

    const sessionId = "vis_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
    const liveRef = ref(db, `traffic/liveUsers/${sessionId}`);
    const connectedRef = ref(db, ".info/connected");

    onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        onDisconnect(liveRef).remove();
        set(liveRef, {
          device: deviceType,
          timezone,
          joinedAt: new Date().toISOString()
        });
      }
    });

    push(ref(db, "traffic/logs"), {
      device: deviceType,
      source: referrer,
      timezone,
      visitedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("Traffic sync notice:", err);
  }
}

function showToast(msg) {
  const toast = document.getElementById("toastNotification");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

window.copyCouponCode = function (code, redirectUrl = "") {
  navigator.clipboard.writeText(code);
  showToast(`Code "${code}" copied! Ready for UAE checkout.`);
  if (redirectUrl) {
    setTimeout(() => window.open(redirectUrl, "_blank"), 700);
  }
};

function renderCoupons() {
  const container = document.getElementById("couponsContainer");
  const filtered = couponsList.filter((c) => {
    const matchStore = activeStore === "ALL" || c.store.toLowerCase() === activeStore.toLowerCase();
    const matchSearch = !searchQuery || c.title.toLowerCase().includes(searchQuery) || c.store.toLowerCase().includes(searchQuery) || c.code.toLowerCase().includes(searchQuery);
    return matchStore && matchSearch;
  });

  container.innerHTML = filtered.map((c) => `
    <div class="coupon-card">
      <div>
        <div class="coupon-top">
          <span class="discount-badge">${c.discount}</span>
          <span class="store-badge">${c.store} • Verified</span>
        </div>
        <h3>${c.title}</h3>
      </div>
      <div class="coupon-action-row">
        <code>${c.code}</code>
        <button class="copy-btn" onclick="copyCouponCode('${c.code}', '${c.link || ""}')">Copy Code</button>
      </div>
    </div>
  `).join("");
}

function renderProducts() {
  const container = document.getElementById("productsContainer");
  const filtered = productsList.filter((p) => {
    const matchStore = activeStore === "ALL" || p.store.toLowerCase() === activeStore.toLowerCase();
    const matchCat = activeCategory === "ALL" || p.category.toLowerCase() === activeCategory.toLowerCase();
    const matchSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery) || p.store.toLowerCase().includes(searchQuery);
    return matchStore && matchCat && matchSearch;
  });

  container.innerHTML = filtered.map((p) => {
    const savePct = Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100);
    return `
      <div class="product-card">
        <div class="product-img-wrap">
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
          <span class="source-tag">${p.store}</span>
          <span class="save-tag">-${savePct}%</span>
        </div>
        <div class="product-body">
          <div>
            <span class="product-cat">${p.category}</span>
            <h3>${p.name}</h3>
            <div class="price-row">
              <span class="new-price">AED ${p.price}</span>
              <span class="old-price">AED ${p.oldPrice}</span>
            </div>
          </div>
          <div class="product-actions">
            <button class="btn-outline" onclick="copyCouponCode('${p.code}')">Code: ${p.code}</button>
            <button class="btn-solid" onclick="addToBag('${p.id}')">Order Now</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

window.addToBag = function (productId) {
  const item = productsList.find((p) => p.id === productId);
  if (!item) return;
  const existing = cart.find((c) => c.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...item, qty: 1 });
  }
  updateCartUI();
  showToast(`${item.name} added to your UAE order bag!`);
};

function updateCartUI() {
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  document.getElementById("cartCount").textContent = totalItems;

  const list = document.getElementById("cartItemsList");
  if (cart.length === 0) {
    list.innerHTML = "<p>Your order bag is empty. Select any skincare deal to order.</p>";
  } else {
    list.innerHTML = cart.map((item) => `
      <div class="cart-item-row">
        <div>
          <strong>${item.name}</strong>
          <small style="display:block;color:#6b7280;">Source: ${item.store} × ${item.qty}</small>
        </div>
        <strong>AED ${item.price * item.qty}</strong>
      </div>
    `).join("");
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = Math.round((subtotal * appliedDiscountPercent) / 100);
  const finalTotal = subtotal - discount;

  document.getElementById("subtotalText").textContent = `AED ${subtotal}`;
  document.getElementById("discountText").textContent = `- AED ${discount}`;
  document.getElementById("totalText").textContent = `AED ${finalTotal}`;
}

onValue(ref(db, "coupons"), (snapshot) => {
  const data = snapshot.val();
  if (data) {
    const firebaseCoupons = Object.entries(data).map(([id, val]) => ({ id, ...val }));
    couponsList = [...firebaseCoupons, ...DEFAULT_COUPONS];
  }
  renderCoupons();
});

onValue(ref(db, "products"), (snapshot) => {
  const data = snapshot.val();
  if (data) {
    const firebaseProducts = Object.entries(data).map(([id, val]) => ({ id, ...val }));
    productsList = [...firebaseProducts, ...DEFAULT_PRODUCTS];
  }
  renderProducts();
});

document.querySelectorAll(".store-filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".store-filter").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeStore = btn.dataset.store;
    renderCoupons();
    renderProducts();
  });
});

document.querySelectorAll(".cat-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.cat;
    renderProducts();
  });
});

document.getElementById("globalSearchBtn").addEventListener("click", () => {
  searchQuery = document.getElementById("globalSearchInput").value.trim().toLowerCase();
  renderCoupons();
  renderProducts();
});

const modal = document.getElementById("checkoutModal");
document.getElementById("openCartBtn").addEventListener("click", () => {
  updateCartUI();
  modal.classList.add("open");
});
document.getElementById("closeModalBtn").addEventListener("click", () => modal.classList.remove("open"));

document.getElementById("paymentMethod").addEventListener("change", (e) => {
  const bankBox = document.getElementById("bankTransferBox");
  if (e.target.value.includes("Bank Transfer")) {
    bankBox.classList.remove("hidden");
  } else {
    bankBox.classList.add("hidden");
  }
});

document.getElementById("applyCheckoutPromoBtn").addEventListener("click", () => {
  const code = document.getElementById("checkoutPromoInput").value.trim().toUpperCase();
  if (code.startsWith("ZOREVIA") || code.includes("15") || code.includes("20") || code.includes("25")) {
    appliedDiscountPercent = 15;
    updateCartUI();
    showToast("15% UAE Promo Discount Applied!");
  } else {
    showToast("Invalid promo code. Try ZOREVIA25");
  }
});

document.getElementById("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (cart.length === 0) {
    showToast("Please add at least one product to order.");
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = Math.round((subtotal * appliedDiscountPercent) / 100);
  const totalAED = subtotal - discount;

  const orderId = "ZB-UAE-" + Math.floor(100000 + Math.random() * 900000);
  const itemsSummary = cart.map((i) => `${i.name} [${i.store}] x${i.qty} (AED ${i.price * i.qty})`).join(" | ");

  const orderPayload = {
    orderId,
    customerName: document.getElementById("custName").value.trim(),
    customerPhone: document.getElementById("custPhone").value.trim(),
    customerEmail: document.getElementById("custEmail").value.trim(),
    emirate: document.getElementById("custEmirate").value,
    address: document.getElementById("custAddress").value.trim(),
    paymentMethod: document.getElementById("paymentMethod").value,
    items: itemsSummary,
    totalAED,
    status: "Pending",
    createdAt: new Date().toISOString()
  };

  try {
    const newOrderRef = push(ref(db, "orders"));
    await set(newOrderRef, orderPayload);
  } catch (err) {
    console.error("Firebase sync notice:", err);
  }

  const messageText = `*NEW UAE ORDER - ${SITE_CONFIG.brandName}*\n` +
    `Order ID: ${orderId}\n` +
    `Customer: ${orderPayload.customerName}\n` +
    `UAE Phone: ${orderPayload.customerPhone}\n` +
    `Emirate: ${orderPayload.emirate}\n` +
    `Address: ${orderPayload.address}\n` +
    `Items: ${itemsSummary}\n` +
    `Total: AED ${totalAED}\n` +
    `Payment: ${orderPayload.paymentMethod}\n` +
    `Status: Pending`;

  const mailtoUrl = `mailto:${SITE_CONFIG.clientGmail}?subject=${encodeURIComponent("New UAE Order: " + orderId)}&body=${encodeURIComponent(messageText)}`;
  window.open(mailtoUrl, "_blank");

  const waUrl = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(messageText)}`;
  window.open(waUrl, "_blank");

  cart = [];
  updateCartUI();
  modal.classList.remove("open");
  showToast(`Order ${orderId} confirmed! Sent to WhatsApp & Gmail.`);
});

initTrafficTracker();
renderCoupons();
renderProducts();
