import React, { createContext, useContext, useEffect, useState } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from "firebase/auth";
import { getFirestore, setLogLevel } from "firebase/firestore";

// The canvas environment provides necessary global variables.
const firebaseConfig = JSON.parse(
  typeof __firebase_config !== "undefined" ? __firebase_config : "{}"
);
const initialAuthToken =
  typeof __initial_auth_token !== "undefined" ? __initial_auth_token : null;
const appId = typeof __app_id !== "undefined" ? __app_id : "default-app-id";

// Create Context with a default safe object to prevent destructuring errors
const FirebaseContext = createContext({
  app: null,
  auth: null,
  db: null,
  userId: null,
  appId: null,
  isAuthReady: false,
});

export const useFirebase = () => useContext(FirebaseContext);

export const FirebaseProvider = ({ children }) => {
  const [app, setApp] = useState(null);
  const [auth, setAuth] = useState(null);
  const [db, setDb] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    if (Object.keys(firebaseConfig).length > 0) {
      try {
        const firebaseApp = initializeApp(firebaseConfig);
        const firebaseAuth = getAuth(firebaseApp);
        const firestoreDb = getFirestore(firebaseApp);

        setLogLevel("debug");

        setApp(firebaseApp);
        setAuth(firebaseAuth);
        setDb(firestoreDb);

        const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
          if (user) {
            setUserId(user.uid);
            setIsAuthReady(true);
          } else if (initialAuthToken) {
            try {
              await signInWithCustomToken(firebaseAuth, initialAuthToken);
            } catch (error) {
              console.error("Token sign-in failed:", error);
              await signInAnonymously(firebaseAuth);
            }
          } else {
            await signInAnonymously(firebaseAuth);
          }
        });

        return () => unsubscribe();
      } catch (err) {
        console.error("Firebase Init Error:", err);
        // Even if error, mark auth as "ready" (failed state) so app doesn't hang
        setIsAuthReady(true);
      }
    } else {
      console.error("Firebase configuration is missing.");
      setIsAuthReady(true);
    }
  }, []);

  const value = {
    app,
    auth,
    db,
    userId,
    appId,
    isAuthReady,
  };

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
};
