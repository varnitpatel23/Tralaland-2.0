import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Dashboard.css";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { useFirebase } from "../context/FirebaseContext";

function Dashboard() {
  const navigate = useNavigate();
  const { db, auth } = useFirebase();
  const [drafts, setDrafts] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      // 1. Handle case where auth is not ready or user is not logged in
      if (!auth?.currentUser) {
        // If we are sure there's no user, stop loading so the UI (or redirect) can happen
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const user = auth.currentUser;

        // 2. Fetch Drafts
        const draftsRef = collection(db, "users", user.uid, "drafts");
        const draftsSnapshot = await getDocs(
          query(draftsRef, orderBy("updatedAt", "desc"))
        );
        const draftsList = draftsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setDrafts(draftsList);

        // 3. Fetch History
        const historyRef = collection(db, "users", user.uid, "history");
        const historySnapshot = await getDocs(
          query(historyRef, orderBy("completedAt", "desc"))
        );
        const historyList = historySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setHistory(historyList);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        // 4. ALWAYS turn off loading, even if there was an error
        setLoading(false);
      }
    };

    // Only run fetch if auth exists. The auth listener in App.jsx handles the initial "null" state.
    if (auth) {
      fetchData();
    }
  }, [db, auth, auth?.currentUser]); // Dependency added on auth.currentUser

  const resumeDraft = (draft) => {
    navigate("/chat", {
      state: {
        restoredContext: draft.context,
        restoredMessages: draft.messages,
        restoredUI: draft.currentUI,
      },
    });
  };

  // Better Loading UI
  if (loading)
    return (
      <div
        className="dashboard-container"
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <h2>Loading your trips...</h2>
      </div>
    );

  return (
    <div className="dashboard-container">
      {/* Hero Section with CTA */}
      <div className="dashboard-hero">
        <div className="hero-content">
          <h1>Welcome back! 🌍</h1>
          <p>Ready for your next adventure?</p>
        </div>
        <button
          onClick={() => navigate("/chat")}
          className="plan-trip-btn-large"
        >
          + Plan New Trip
        </button>
      </div>

      {/* Drafted Trips Section */}
      {drafts.length > 0 && (
        <section>
          <h2>Drafted Trips (Continue Planning)</h2>
          <div className="card-grid">
            {drafts.map((d) => (
              <div key={d.id} className="trip-card">
                <div className="card-status draft">Draft</div>
                <img
                  src={
                    d.img ||
                    `https://via.placeholder.com/300?text=${
                      d.destination || "New Trip"
                    }`
                  }
                  alt={d.destination}
                  className="card-image-bg"
                  onError={(e) =>
                    (e.target.src = "https://via.placeholder.com/300")
                  }
                />
                <div className="card-body">
                  <h3>{d.destination || "New Trip"}</h3>
                  <p>Status: {d.step}</p>
                  <button onClick={() => resumeDraft(d)} className="resume-btn">
                    Resume Chat
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Travel History Section */}
      <section id="history">
        <h2>Travel History</h2>
        {history.length > 0 ? (
          <div className="card-grid">
            {history.map((h) => (
              <div key={h.id} className="trip-card history">
                <div className="card-status completed">Completed</div>
                <img
                  src={h.img}
                  alt={h.destination}
                  className="card-image-bg"
                  onError={(e) =>
                    (e.target.src = "https://via.placeholder.com/300")
                  }
                />
                <div className="card-body">
                  <h3>{h.destination}</h3>
                  <p>{h.date}</p>
                  <span className="trip-price">Total: ₹{h.totalPrice}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No completed trips yet. Start a new journey!</p>
          </div>
        )}
      </section>

      {/* Interested Places */}
      <section>
        <h2>Interested Places</h2>
        <div className="places-scroller">
          {["Kyoto", "Paris", "Bali", "New York"].map((place) => (
            <div key={place} className="place-pill">
              <img
                src={`https://source.unsplash.com/featured/?${place}`}
                alt={place}
              />
              <div className="place-overlay">{place}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
export default Dashboard;
