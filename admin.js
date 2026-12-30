import { db } from "./firebase-config.js";
import { ref, onValue, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const tbody = document.getElementById("orders-tbody");

onValue(ref(db, "orders"), (snapshot) => {
  const data = snapshot.val();
  if (!data) {
    tbody.innerHTML = '<tr><td colspan="6">Abhi koi order nahi aya.</td></tr>';
    return;
  }

  tbody.innerHTML = Object.entries(data).reverse().map(([id, o]) => `
    <tr>
      <td><strong>${o.customerName}</strong><br/><small>${o.paymentMethod}</small></td>
      <td>${o.phone}<br/><small>${o.email}</small></td>
      <td>${o.address}</td>
      <td>${o.items}<br/><strong>${o.totalAED} AED</strong> (Coupon: ${o.couponUsed})</td>
      <td><span class="${o.status === 'Delivered' ? 'status-delivered' : 'status-pending'}">${o.status}</span></td>
      <td>
        <button class="copy-btn" onclick="toggleStatus('${id}', '${o.status}')">
          Mark ${o.status === 'Delivered' ? 'Pending' : 'Delivered'}
        </button>
      </td>
    </tr>
  `).join("");
});

window.toggleStatus = async (id, current) => {
  const next = current === "Delivered" ? "Pending" : "Delivered";
  await update(ref(db, `orders/${id}`), { status: next });
};
