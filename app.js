import { db } from "./firebase-config.js";
import { ref, push, set, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const WHATSAPP_NUMBER = "923495848006";
const STORE_EMAIL = "Beautyzorevia@gmail.com";

const defaultProducts = [
  { id: "p1", name: "Vitamin C Glow Serum 30ml", price: 89, oldPrice: 139, badge: "36% OFF", img: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500" },
  { id: "p2", name: "Hyaluronic Acid Deep Hydration Cream", price: 115, oldPrice: 165, badge: "BESTSELLER", img: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500" },
  { id: "p3", name: "Niacinamide 10% + Zinc Pore Minimizer", price: 75, oldPrice: 110, badge: "HOT DEAL", img: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=500" },
  { id: "p4", name: "SPF 50+ Invisible UAE Sunscreen", price: 95, oldPrice: 140, badge: "DUBAI FAVORITE", img: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500" }
];

let products = [...defaultProducts];
let cart = [];
let discountAmount = 0;

function renderProducts() {
  const container = document.getElementById("products-list");
  container.innerHTML = products.map(p => `
    <div class="product-card">
      <img src="${p.img}" alt="${p.name}" loading="lazy" />
      <div class="product-info">
        <span class="badge">${p.badge || "COUPON DEAL"}</span>
        <h3>${p.name}</h3>
        <div class="price-row">
          <span class="price">${p.price} AED</span>
          <span class="old-price">${p.oldPrice || p.price + 40} AED</span>
        </div>
        <button class="btn-add" onclick="addToCart('${p.id}')">Add to Cart</button>
      </div>
    </div>
  `).join("");
}

window.copyCode = (code) => {
  navigator.clipboard.writeText(code);
  alert(`Coupon "${code}" copied! Checkout par paste karein.`);
};

window.addToCart = (id) => {
  const item = products.find(p => p.id === id);
  if (!item) return;
  cart.push(item);
  document.getElementById("cart-count").innerText = cart.length;
  alert(`${item.name} cart mein add ho gaya!`);
};

window.openCart = () => {
  updateCartUI();
  document.getElementById("checkout-modal").classList.add("open");
};

window.closeCart = () => {
  document.getElementById("checkout-modal").classList.remove("open");
};

function updateCartUI() {
  const itemsEl = document.getElementById("cart-items");
  if (cart.length === 0) {
    itemsEl.innerHTML = "<p>Aapka cart khaali hai.</p>";
    document.getElementById("cart-total").innerText = "0";
    return;
  }
  const subtotal = cart.reduce((sum, i) => sum + Number(i.price), 0);
  const total = Math.max(0, subtotal - discountAmount);
  itemsEl.innerHTML = cart.map((i, idx) => `<div>• ${i.name} — <strong>${i.price} AED</strong></div>`).join("");
  document.getElementById("cart-total").innerText = total;
}

window.applyCoupon = () => {
  const code = document.getElementById("coupon-input").value.trim().toUpperCase();
  const subtotal = cart.reduce((sum, i) => sum + Number(i.price), 0);
  if (code === "ZOREVIA20") {
    discountAmount = Math.round(subtotal * 0.2);
    alert("ZOREVIA20 applied! 20% discount mil gaya.");
  } else if (code === "DUBAI50" && subtotal >= 250) {
    discountAmount = 50;
    alert("DUBAI50 applied! 50 AED off.");
  } else if (code === "GLOW10") {
    discountAmount = Math.round(subtotal * 0.1);
    alert("GLOW10 applied! 10% off.");
  } else {
    alert("Invalid coupon code or minimum order not met.");
    return;
  }
  updateCartUI();
};

window.syncCJProducts = async () => {
  const btn = document.getElementById("sync-btn");
  btn.innerText = "Syncing...";
  try {
    const res = await fetch("/api/cj-sync");
    const data = await res.json();
    if (data.products && data.products.length > 0) {
      products = data.products;
      renderProducts();
      alert("CJ Dropshipping products successfully loaded!");
    } else {
      alert(data.message || "CJ API Key Vercel Env mein set nahi hai. Default products show ho rahe hain.");
    }
  } catch (e) {
    alert("CJ Sync endpoint offline. Default trending products show ho rahe hain.");
  }
  btn.innerText = "Refresh CJ Products";
};

document.getElementById("order-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (cart.length === 0) return alert("Pehle koi product add karein.");

  const subtotal = cart.reduce((sum, i) => sum + Number(i.price), 0);
  const total = Math.max(0, subtotal - discountAmount);
  const order = {
    customerName: document.getElementById("cust-name").value,
    phone: document.getElementById("cust-phone").value,
    email: document.getElementById("cust-email").value,
    address: document.getElementById("cust-address").value,
    paymentMethod: document.getElementById("pay-method").value,
    couponUsed: document.getElementById("coupon-input").value.toUpperCase() || "None",
    items: cart.map(i => i.name).join(", "),
    totalAED: total,
    status: "Pending",
    createdAt: new Date().toISOString()
  };

  try {
    const newOrderRef = push(ref(db, "orders"));
    await set(newOrderRef, order);

    // WhatsApp notification
    const waText = encodeURIComponent(
      `*New Order - Zorévia Beauty UAE*\n` +
      `Order ID: ${newOrderRef.key}\n` +
      `Name: ${order.customerName}\n` +
      `Phone: ${order.phone}\n` +
      `Email: ${order.email}\n` +
      `Address: ${order.address}\n` +
      `Items: ${order.items}\n` +
      `Coupon: ${order.couponUsed}\n` +
      `Payment: ${order.paymentMethod}\n` +
      `Total: ${order.totalAED} AED`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`, "_blank");

    // Gmail mailto fallback
    const mailSub = encodeURIComponent(`New Order #${newOrderRef.key} - Zorévia Beauty`);
    const mailBody = waText;
    window.location.href = `mailto:${STORE_EMAIL}?subject=${mailSub}&body=${mailBody}`;

    alert("Order placed! Admin panel, WhatsApp & Gmail par bhej diya gaya hai.");
    cart = [];
    discountAmount = 0;
    document.getElementById("cart-count").innerText = "0";
    closeCart();
  } catch (err) {
    console.error(err);
    alert("Firebase error: " + err.message);
  }
});

// Listen for admin-added products from Firebase
onValue(ref(db, "products"), (snap) => {
  const data = snap.val();
  if (data) {
    const fbProducts = Object.entries(data).map(([id, val]) => ({ id, ...val }));
    products = [...fbProducts, ...defaultProducts];
    renderProducts();
  }
});

renderProducts();
