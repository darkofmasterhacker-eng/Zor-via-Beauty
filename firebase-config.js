import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyARtc1egJH53T0A2-b_30NiYMosGK4Rjts",
  authDomain: "zorevia-beauty.firebaseapp.com",
  databaseURL: "https://zorevia-beauty-default-rtdb.firebaseio.com",
  projectId: "zorevia-beauty",
  storageBucket: "zorevia-beauty.firebasestorage.app",
  messagingSenderId: "344706954685",
  appId: "1:344706954685:web:cac66d5989dbe6dbc6ced4",
  measurementId: "G-1S45JHR6R0"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

isSupported().then((supported) => {
  if (supported) {
    getAnalytics(app);
  }
});

export const SITE_CONFIG = {
  brandName: "Zorévia Beauty",
  region: "United Arab Emirates (Dubai)",
  currency: "AED",
  whatsappNumber: "923495848006",
  displayWhatsapp: "+92 349 5848006",
  clientGmail: "Beautyzorevia@gmail.com",
  adminPassword: "Zorevia@UAE2026",
  bankDetails: {
    bankName: "TD Bank",
    accountName: "NOVA LATITUDE INC.",
    accountNumber: "00245250257"
  }
};
