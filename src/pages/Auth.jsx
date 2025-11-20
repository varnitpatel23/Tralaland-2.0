import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // For redirecting after login
import "./Auth.css";

// --- 1. IMPORT FIREBASE ---
import { auth, db } from "../firebase-config";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { setDoc, doc, getDoc } from "firebase/firestore";

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState(""); // For showing errors
  const navigate = useNavigate(); // Hook for navigation

  const toggleForm = () => {
    setIsLogin(!isLogin);
    setError(""); // Clear errors when toggling
  };

  // --- 2. EMAIL/PASSWORD AUTH ---
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors
    const email = e.target.email.value;
    const password = e.target.password.value;

    if (isLogin) {
      // --- LOGIN LOGIC ---
      try {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
        console.log("Logged in:", userCredential.user.uid);
        navigate("/"); // Navigate to homepage on success
      } catch (err) {
        console.error("Login Error:", err.code);
        if (err.code === "auth/invalid-credential") {
          setError("Invalid email or password. Please try again.");
        } else {
          setError("Failed to log in. Please try again later.");
        }
      }
    } else {
      // --- SIGNUP LOGIC ---

      // 1. Collect all data
      const phone = e.target.phone.value;
      const state = e.target.state.value;
      const city = e.target.city.value;
      const gender = e.target.gender.value;

      const additionalData = { phone, state, city, gender, email };

      try {
        // 2. Create the user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        const user = userCredential.user;
        console.log("Signed up:", user.uid);

        // 3. Save the 'additionalData' to Firestore
        // We create a document in the "users" collection with the user's UID as the ID
        const userDocRef = doc(db, "users", user.uid);
        await setDoc(userDocRef, additionalData);

        console.log("User data saved to Firestore");
        navigate("/"); // Navigate to homepage on success
      } catch (err) {
        console.error("Signup Error:", err.code);
        if (err.code === "auth/email-already-in-use") {
          setError("This email is already in use. Please log in.");
        } else if (err.code === "auth/weak-password") {
          setError("Password is too weak. Must be at least 6 characters.");
        } else {
          setError("Failed to sign up. Please try again.");
        }
      }
    }
  };

  // --- 3. GOOGLE OAUTH ---
  const handleGoogleAuth = async () => {
    setError("");
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if this is a NEW user
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // This is a new user, save their basic info
        await setDoc(userDocRef, {
          email: user.email,
          displayName: user.displayName,
          createdAt: new Date(), // Good to track when they joined
        });
        console.log("New Google user data saved to Firestore");
      }

      console.log("Google Auth Success:", user.uid);
      navigate("/"); // Navigate to homepage on success
    } catch (err) {
      console.error("Google Auth Error:", err.code);
      setError("Failed to sign in with Google. Please try again.");
    }
  };

  // (Indian states list is unchanged)
  const indianStates = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Andaman and Nicobar",
    "Chandigarh",
    "Dadra and Nagar Haveli",
    "Daman and Diu",
    "Lakshadwee",
    "Puducherry",
    "Delhi",
  ];

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>{isLogin ? "Login" : "Sign Up"}</h2>

        <form className="auth-form" onSubmit={handleEmailAuth}>
          <input
            type="email"
            name="email"
            placeholder="Email Address"
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password (min 6 chars)"
            required
          />

          {!isLogin && (
            <>
              <input
                type="tel"
                name="phone"
                placeholder="Phone Number"
                pattern="[0-9]{10}"
                title="Please enter a 10-digit phone number"
                required
              />
              <input type="text" name="city" placeholder="City" required />
              <select name="state" required>
                <option value="">Select State</option>
                {indianStates.sort().map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
              <select name="gender" required>
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </>
          )}

          {/* --- 4. DISPLAY ERROR MESSAGES --- */}
          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-btn">
            {isLogin ? "Login" : "Create Account"}
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <button className="google-btn" onClick={handleGoogleAuth}>
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg"
            alt="Google logo"
          />
          Continue with Google
        </button>

        <p className="auth-toggle">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <span onClick={toggleForm}>{isLogin ? " Sign Up" : " Login"}</span>
        </p>
      </div>
    </div>
  );
}

export default Auth;
