// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// --- DÁN ĐOẠN MÃ BẠN VỪA COPY Ở BƯỚC 1 VÀO ĐÂY ---
const firebaseConfig = {
  apiKey: "AIzaSyB_tRQla7uNlAmTPMt4thfyFbVI3ZhuXZI",
  authDomain: "dental-booking-app-8934f.firebaseapp.com",
  projectId: "dental-booking-app-8934f",
  storageBucket: "dental-booking-app-8934f.firebasestorage.app",
  messagingSenderId: "200817212131",
  appId: "1:200817212131:web:fe91cf41855ccbf21f63d6",
  measurementId: "G-D2JM4TQ9R2"
};
// ----------------------------------------------------

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);