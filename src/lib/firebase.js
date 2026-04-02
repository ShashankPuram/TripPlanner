// src/lib/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD8K7Fulkan5MqbBiiN5T6mOSVjLS8S8HE",
  authDomain: "house-955aa.firebaseapp.com",
  projectId: "house-955aa",
  storageBucket: "house-955aa.firebasestorage.app",
  messagingSenderId: "896703445027",
  appId: "1:896703445027:web:5aba05c6db9bdb33799996",
  measurementId: "G-5CHBC3YG76",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;