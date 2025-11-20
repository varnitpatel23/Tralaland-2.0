import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const SERP_KEY = process.env.SERPAPI_KEY;

// --- 1. SYSTEM PROMPT (STRICT FLOW) ---
const SYSTEM_PROMPT = `
SYSTEM ROLE: Backend Orchestrator.
OUTPUT: STRICT JSON ONLY. NO MARKDOWN.
GOAL: Guide user through the travel planning flow STEP-BY-STEP.

STRICT WORKFLOW (Follow Order):
1. **DESTINATION** (If 'destination' is null -> Ask "Where to?")
2. **PLANNING_TYPE** (If 'planningType' is null -> Ask "What kind of trip?" -> UI: Buttons)
3. **START_LOCATION** (If 'planningType' is 'Full Trip' or 'Commute Only' AND 'startingLocation' is null -> Ask "Where are you starting from?")
4. **START_DATE** (If 'startDate' is null -> Ask "When are you going?" -> UI: Date Input)
5. **TRIP DAYS** (If 'tripDays' is null -> Ask "How many days?")
6. **PEOPLE** (If 'peopleCount' is null -> Ask "How many people?")
7. **BUDGET** (If 'budget' is null -> Ask "What is your budget?" -> UI: Budget Buttons)
8. **FETCH DATA** (Only when steps 1-7 are COMPLETE):
   - Trigger "fetch_options" action.

INTELLIGENCE RULES:
1. **EXTRACT:** If the user's message contains the answer to the CURRENT step, update the state.
2. **NO SKIPPING:** Do not ask for Budget if we don't know the Date yet. Stick to the order.
3. **AUTONOMY:** If the user explicitly says "Change destination to Goa", update that field, but then return to the first missing step in the list.
4. **DATE LOGIC:** Convert "next monday", "tomorrow" to YYYY-MM-DD based on TODAY'S DATE.

JSON FORMAT:
{
  "action": "ask|update|fetch_options|show_summary|payment",
  "frontendMessage": "The question for the user",
  "frontendUI": { 
      "type": "text_input|buttons|cards|date_input|location_input|summary_invoice|itinerary_list|flight_cards|hotel_cards", 
      "data": { "options": [], "cards": [] } 
  },
  "updateState": { "field": "value" },
  "apiCalls": [{ "type": "flight|hotel|attractions", "params": {} }]
}
`;

// --- 2. MOCK DATA GENERATORS (Safety Net) ---
function getMockFlights(origin, dest) {
  return [
    {
      id: "m1",
      name: "Indigo 6E-554",
      price: "₹4,500",
      priceInt: 4500,
      duration: "2h 15m",
      img: "https://upload.wikimedia.org/wikipedia/en/thumb/5/54/IndiGo_logo.svg/1200px-IndiGo_logo.svg.png",
    },
    {
      id: "m2",
      name: "Air India AI-889",
      price: "₹5,200",
      priceInt: 5200,
      duration: "2h 30m",
      img: "https://upload.wikimedia.org/wikipedia/en/thumb/e/e3/Air_India_Logo.svg/1200px-Air_India_Logo.svg.png",
    },
    {
      id: "m3",
      name: "Vistara UK-990",
      price: "₹6,100",
      priceInt: 6100,
      duration: "2h 10m",
      img: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Vistara_Logo.svg/1200px-Vistara_Logo.svg.png",
    },
  ];
}

function getMockHotels(dest) {
  return [
    {
      id: "h1",
      name: `Grand ${dest} Plaza`,
      price: "₹3,500",
      priceInt: 3500,
      rating: "4.5",
      img: "https://via.placeholder.com/300?text=Luxury+Hotel",
    },
    {
      id: "h2",
      name: `${dest} City Stay`,
      price: "₹2,200",
      priceInt: 2200,
      rating: "4.0",
      img: "https://via.placeholder.com/300?text=City+Stay",
    },
    {
      id: "h3",
      name: "Backpacker Hostel",
      price: "₹900",
      priceInt: 900,
      rating: "3.8",
      img: "https://via.placeholder.com/300?text=Hostel",
    },
  ];
}

function getMockAttractions(dest) {
  return [
    {
      id: "a1",
      name: `${dest} Fort`,
      price: "₹500",
      priceInt: 500,
      img: "https://via.placeholder.com/150?text=Fort",
    },
    {
      id: "a2",
      name: "City Museum",
      price: "₹200",
      priceInt: 200,
      img: "https://via.placeholder.com/150?text=Museum",
    },
    {
      id: "a3",
      name: "Botanical Garden",
      price: "₹50",
      priceInt: 50,
      img: "https://via.placeholder.com/150?text=Garden",
    },
  ];
}

// --- 3. ROBUST API FETCHERS ---

const sanitizeDate = (d) => {
  if (!d) return new Date().toISOString().split("T")[0];
  let date = new Date(d);
  if (isNaN(date.getTime())) return new Date().toISOString().split("T")[0];
  return date.toISOString().split("T")[0];
};

async function fetchFlights({ origin, dest, date }) {
  if (!SERP_KEY) return getMockFlights(origin, dest);

  try {
    const res = await fetch(
      `https://serpapi.com/search.json?engine=google_flights&departure_id=${
        origin || "DEL"
      }&arrival_id=${dest}&outbound_date=${sanitizeDate(
        date
      )}&currency=INR&hl=en&gl=in&api_key=${SERP_KEY}`
    );
    const data = await res.json();
    const flights = data.best_flights || data.other_flights;

    if (!flights || flights.length === 0) return getMockFlights(origin, dest);

    return flights.slice(0, 5).map((f) => {
      const segment = f.flights?.[0] || {};
      return {
        id: Math.random().toString(),
        name: segment.airline || "Airline",
        img:
          segment.airline_logo ||
          "https://via.placeholder.com/100x50?text=Flight",
        price: `₹${f.price || 0}`,
        priceInt: f.price || 0,
        duration: `${Math.floor((f.total_duration || 0) / 60)}h ${
          (f.total_duration || 0) % 60
        }m`,
      };
    });
  } catch (e) {
    return getMockFlights(origin, dest);
  }
}

async function fetchHotels({ destination, date, days, budget }) {
  if (!SERP_KEY) return getMockHotels(destination);

  const checkIn = sanitizeDate(date);
  const stayDuration = parseInt(days) || 3;
  const checkOut = new Date(
    new Date(checkIn).setDate(new Date(checkIn).getDate() + stayDuration)
  )
    .toISOString()
    .split("T")[0];

  try {
    const res = await fetch(
      `https://serpapi.com/search.json?engine=google_hotels&q=hotels+in+${destination}&check_in_date=${checkIn}&check_out_date=${checkOut}&currency=INR&hl=en&gl=in&api_key=${SERP_KEY}`
    );
    const data = await res.json();

    if (!data.properties || data.properties.length === 0)
      return getMockHotels(destination);

    let maxPrice = 100000;
    if (typeof budget === "number") maxPrice = budget;
    else if (typeof budget === "string") {
      const match = budget.match(/\d+/);
      if (match) maxPrice = parseInt(match[0]);
      else if (budget.toLowerCase().includes("pocket")) maxPrice = 5000;
      else if (budget.toLowerCase().includes("deluxe")) maxPrice = 15000;
    }

    // Return matching or fallback to all
    let filtered = data.properties.filter((h) => {
      const p = h.rate_per_night?.lowest
        ? parseInt(h.rate_per_night.lowest.replace(/[^0-9]/g, ""))
        : 0;
      return p > 0 && p <= maxPrice;
    });

    if (filtered.length === 0) filtered = data.properties;

    return filtered.slice(0, 6).map((h) => ({
      id: h.property_token,
      name: h.name,
      price: h.rate_per_night?.lowest || "Check Price",
      priceInt: h.rate_per_night?.lowest
        ? parseInt(h.rate_per_night.lowest.replace(/[^0-9]/g, ""))
        : 0,
      rating: h.overall_rating,
      img: h.images?.[0]?.thumbnail,
    }));
  } catch (e) {
    return getMockHotels(destination);
  }
}

async function fetchAttractions({ destination }) {
  if (!SERP_KEY) return getMockAttractions(destination);
  try {
    const res = await fetch(
      `https://serpapi.com/search.json?engine=google_maps&q=top+sights+in+${destination}&type=search&hl=en&gl=in&api_key=${SERP_KEY}`
    );
    const data = await res.json();
    if (!data.local_results || data.local_results.length === 0)
      return getMockAttractions(destination);

    // Use AI to estimate prices for these real places
    const places = data.local_results.slice(0, 6).map((p) => p.title);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });

    // Simple estimation logic for speed, can replace with another AI call if needed
    return data.local_results.slice(0, 6).map((p) => ({
      id: Math.random().toString(),
      name: p.title,
      price: p.type?.toLowerCase().includes("park") ? "₹50" : "₹500",
      priceInt: p.type?.toLowerCase().includes("park") ? 50 : 500,
      img: p.thumbnail,
    }));
  } catch (e) {
    return getMockAttractions(destination);
  }
}

// --- 4. MAIN HANDLER ---
export default async function handler(req, res) {
  const { message, context = {} } = req.body;
  const today = new Date().toISOString().split("T")[0];

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });
    const result = await model.generateContent(`
      ${SYSTEM_PROMPT}
      TODAY: ${today}
      CONTEXT: ${JSON.stringify(context)}
      INPUT: "${message}"
    `);

    const jsonStr = result.response
      .text()
      .replace(/```json|```/g, "")
      .trim();
    let orchestration = JSON.parse(jsonStr);

    // EXECUTE API CALLS
    if (orchestration.apiCalls && orchestration.apiCalls.length > 0) {
      const call = orchestration.apiCalls[0];
      const currentContext = { ...context, ...orchestration.updateState };

      if (call.type === "flight") {
        const data = await fetchFlights({
          origin: currentContext.startingLocation,
          dest: currentContext.destination,
          date: currentContext.startDate,
        });
        orchestration.frontendUI = {
          type: "flight_cards",
          data: { cards: data },
        };
      } else if (call.type === "hotel") {
        const data = await fetchHotels({
          destination: currentContext.destination,
          date: currentContext.startDate,
          days: currentContext.tripDays,
          budget: currentContext.budget,
        });
        orchestration.frontendUI = {
          type: "hotel_cards",
          data: { cards: data },
        };
      } else if (call.type === "attractions") {
        const data = await fetchAttractions({
          destination: currentContext.destination,
        });
        orchestration.frontendUI = {
          type: "itinerary_list",
          data: { cards: data },
        };
      }
    }

    // FINAL TOTAL CALCULATION
    const finalContext = { ...context, ...orchestration.updateState };
    if (orchestration.frontendUI?.type === "summary_invoice") {
      finalContext.totalPrice =
        (finalContext.commuteCost || 0) +
        (finalContext.stayCost || 0) +
        (finalContext.itineraryCost || 0);
    }

    res.status(200).json({ ...orchestration, context: finalContext });
  } catch (error) {
    console.error("Backend Error:", error);
    res.status(500).json({ error: error.message });
  }
}
