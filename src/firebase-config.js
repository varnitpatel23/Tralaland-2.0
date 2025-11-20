import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace this with your own config object from Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDI43Z9Qp9nK7zCXzfqZI3oetO0eCwwc8g",
  authDomain: "tralaland-92281.firebaseapp.com",
  projectId: "tralaland-92281",
  storageBucket: "tralaland-92281.firebasestorage.app",
  messagingSenderId: "373122567736",
  appId: "1:373122567736:web:5f60081e93971032aae0cd",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export our services
export const auth = getAuth(app);
export const db = getFirestore(app);
