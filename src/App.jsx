import { Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { auth } from "./firebase-config";
import { onAuthStateChanged } from "firebase/auth";
import Homepage from "./pages/Homepage";
import Auth from "./pages/Auth";
import Navbar from "./components/Navbar";
import Chat from "./pages/Chat";
import Dashboard from "./pages/Dashboard"; // Must be imported

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <>
      <Navbar currentUser={user} />
      <Routes>
        {/* Post-Login Routing Logic */}
        {/* If user exists, redirect from Home/Login to Dashboard */}
        <Route
          path="/"
          element={!user ? <Homepage /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/login"
          element={!user ? <Auth /> : <Navigate to="/dashboard" />}
        />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={user ? <Dashboard /> : <Navigate to="/login" />}
        />
        <Route
          path="/chat"
          element={user ? <Chat /> : <Navigate to="/login" />}
        />
      </Routes>
    </>
  );
}
export default App;
