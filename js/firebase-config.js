import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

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
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getDatabase(app);

export { app, analytics, auth, db };
