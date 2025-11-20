import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./Chat.css";
import {
  getFirestore,
  doc,
  setDoc,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useFirebase } from "../context/FirebaseContext";

const API_URL = "/api/chat";

function Chat() {
  const navigate = useNavigate();
  const location = useLocation();
  const { db, auth } = useFirebase();

  // --- STATE ---
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "Namaste! Welcome to TralaLand. Which city are you planning to visit?",
    },
  ]);
  const [context, setContext] = useState({});
  const [currentUI, setCurrentUI] = useState({ type: "text_input" });
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");

  // Local state for itinerary building
  const [localItineraryCost, setLocalItineraryCost] = useState(0);
  const [itineraryItems, setItineraryItems] = useState([]);

  const bottomRef = useRef(null);

  // Refs for auto-save
  const contextRef = useRef(context);
  const uiRef = useRef(currentUI);
  const messagesRef = useRef(messages);

  const { state } = useLocation(); // Import useLocation from react-router-dom

  // Initialize state from navigation if available (Resuming Draft)
  useEffect(() => {
    if (state && state.restoredContext) {
      setContext(state.restoredContext);
      setMessages(state.restoredMessages);
      setCurrentUI(state.restoredUI);
      console.log("Restored draft session");
    }
  }, [state]);

  // Keep refs synced
  useEffect(() => {
    contextRef.current = context;
  }, [context]);
  useEffect(() => {
    uiRef.current = currentUI;
  }, [currentUI]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // --- RESTORE DRAFT ---
  useEffect(() => {
    if (location.state && location.state.restoredContext) {
      setContext(location.state.restoredContext);
      setMessages(location.state.restoredMessages);
      setCurrentUI(location.state.restoredUI);
      // Also clear history state to prevent re-restoring on refresh if desired,
      // but usually fine to keep for dev
    }
  }, [location.state]);

  // --- AUTO-SAVE DRAFT ON UNMOUNT ---
  useEffect(() => {
    return () => {
      const ctx = contextRef.current;
      const ui = uiRef.current;
      const msgs = messagesRef.current;
      const user = auth?.currentUser;

      // Only save if we have a destination and haven't completed payment
      if (user && ctx.destination && ui.type !== "summary_invoice") {
        const saveDraft = async () => {
          try {
            const draftId = ctx.draftId || Date.now().toString();
            await setDoc(doc(db, "users", user.uid, "drafts", draftId), {
              id: draftId,
              destination: ctx.destination,
              context: { ...ctx, draftId }, // Store ID in context too
              currentUI: ui,
              messages: msgs,
              updatedAt: serverTimestamp(),
              step: ui.type === "text_input" ? "Planning" : "Selecting Options",
              img: `https://source.unsplash.com/featured/?${ctx.destination},travel`,
            });
          } catch (e) {
            console.error("Error saving draft:", e);
          }
        };
        saveDraft();
      }
    };
  }, [db, auth]);

  // --- SAVE TO HISTORY ---
  const completeBooking = async () => {
    const user = auth?.currentUser;
    if (!user) return;

    try {
      await addDoc(collection(db, "users", user.uid, "history"), {
        destination: context.destination,
        date: context.startDate || "Date TBD",
        totalPrice: context.totalPrice,
        context: context,
        completedAt: serverTimestamp(),
        img: `https://source.unsplash.com/featured/?${context.destination},travel`,
      });
      alert("Payment Successful! Trip saved to history.");
      navigate("/dashboard");
    } catch (e) {
      console.error("Error saving history:", e);
      alert("Payment successful but failed to save history.");
      navigate("/dashboard");
    }
  };

  // --- SEND MESSAGE ---
  const sendMessage = async (text, payload = {}) => {
    if (!text && !payload) return;
    setLoading(true);
    setInput("");
    setMessages((prev) => [...prev, { from: "user", text }]);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          context: { ...context, ...payload },
        }),
      });
      const data = await res.json();

      if (data.context) setContext(data.context);
      if (data.frontendMessage)
        setMessages((prev) => [
          ...prev,
          { from: "bot", text: data.frontendMessage },
        ]);
      if (data.frontendUI) setCurrentUI(data.frontendUI);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { from: "bot", text: "Connection error." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(
    () => bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
    [messages, currentUI]
  );

  // --- RENDER UI ---
  const renderInteractionArea = () => {
    if (loading)
      return (
        <div className="typing-indicator">
          <span></span>
          <span></span>
          <span></span>
        </div>
      );

    switch (currentUI.type) {
      case "buttons":
        return (
          <div className="options-container">
            {currentUI.data?.options?.map((opt) => (
              <button
                key={opt}
                className="chip-btn"
                onClick={() => sendMessage(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        );

      case "location_input":
        return (
          <div className="location-options">
            <button
              className="gps-btn"
              onClick={() => {
                if (navigator.geolocation) {
                  navigator.geolocation.getCurrentPosition((pos) => {
                    sendMessage(
                      `Current Location (${pos.coords.latitude}, ${pos.coords.longitude})`
                    );
                  });
                } else {
                  alert("Geolocation not supported");
                }
              }}
            >
              📍 Use Current Location
            </button>
            <div className="chat-input-wrapper">
              <input
                type="text"
                placeholder="Or enter city manually..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage(e.target.value);
                }}
              />
            </div>
          </div>
        );

      case "date_input":
        return (
          <div className="location-options">
            <input
              type="date"
              className="sidebar-date"
              onChange={(e) => sendMessage(e.target.value)}
            />
          </div>
        );

      case "flight_cards":
      case "hotel_cards":
        return (
          <div className="cards-scroller">
            {currentUI.data?.cards?.map((item) => (
              <div key={item.id} className="travel-card">
                <div className="card-img-wrapper">
                  <img
                    src={item.img || "https://via.placeholder.com/150"}
                    alt={item.name}
                  />
                  <span className="price-tag">{item.price}</span>
                </div>
                <div className="card-details">
                  <h4>{item.name}</h4>
                  <button
                    className="select-btn"
                    onClick={() => {
                      const cost =
                        (item.priceInt || 0) *
                        (parseInt(context.peopleCount) || 1);
                      const updatePayload =
                        currentUI.type === "flight_cards"
                          ? { commuteCost: cost, selectedCommute: item.name }
                          : { stayCost: cost, selectedStay: item.name };
                      sendMessage(`I select ${item.name}`, updatePayload);
                    }}
                  >
                    Select
                  </button>
                </div>
              </div>
            ))}
          </div>
        );

      case "itinerary_list":
        return (
          <div className="itinerary-container">
            <div className="itinerary-header">
              <span>Select Attractions</span>
              <span style={{ color: "var(--color-primary)" }}>
                Total: ₹{localItineraryCost}
              </span>
            </div>
            <div className="itinerary-grid">
              {currentUI.data?.cards?.map((item) => {
                const isSelected = itineraryItems.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`mini-card ${isSelected ? "selected" : ""}`}
                  >
                    <div className="mini-info">
                      <h5>{item.name}</h5>
                      <small>{item.price}</small>
                    </div>
                    <button
                      className="add-btn"
                      disabled={isSelected}
                      style={{
                        backgroundColor: isSelected ? "#2ecc71" : "#eee",
                        color: isSelected ? "white" : "black",
                      }}
                      onClick={() => {
                        const cost =
                          (item.priceInt || 0) *
                          (parseInt(context.peopleCount) || 1);
                        setLocalItineraryCost((prev) => prev + cost);
                        setItineraryItems((prev) => [...prev, item.id]);
                      }}
                    >
                      {isSelected ? "✓ Added" : "+ Add"}
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              className="primary-action-btn"
              onClick={() =>
                sendMessage("Done with attractions", {
                  itineraryCost: localItineraryCost,
                })
              }
            >
              Proceed to Summary →
            </button>
          </div>
        );

      case "summary_invoice":
        return (
          <div className="invoice-card">
            <div className="summary-row">
              <span>Commute</span> <strong>₹{context.commuteCost || 0}</strong>
            </div>
            <div className="summary-row">
              <span>Stay</span> <strong>₹{context.stayCost || 0}</strong>
            </div>
            <div className="summary-row">
              <span>Itinerary</span>{" "}
              <strong>₹{context.itineraryCost || 0}</strong>
            </div>
            <div className="invoice-total">
              <span>Total</span>
              <span>₹{context.totalPrice || 0}</span>
            </div>
            <div className="payment-actions">
              <button className="pay-btn" onClick={completeBooking}>
                Pay Now
              </button>
              <button
                className="modify-btn"
                onClick={() => sendMessage("Modify Plan")}
              >
                Modify
              </button>
            </div>
          </div>
        );

      default:
        return (
          <div className="chat-input-wrapper">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type answer..."
              onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
            />
            <button onClick={() => sendMessage(input)}>Send</button>
          </div>
        );
    }
  };

  return (
    <div className="chat-layout">
      <div className="messages-area">
        {messages.map((m, i) => (
          <div key={i} className={`message-bubble ${m.from}`}>
            <div className="bubble-content">{m.text}</div>
          </div>
        ))}
        <div ref={bottomRef}></div>
      </div>
      <div className="interaction-dock">{renderInteractionArea()}</div>
    </div>
  );
}

export default Chat;
