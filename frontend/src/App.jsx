import React, { useState, useEffect } from "react";
import PlaceSelector from "./components/PlaceSelector";
import PreferencesPanel from "./components/PreferencesPanel";
import RouteView from "./components/RouteView";
import AlternativesView from "./components/AlternativesView";

function App() {
  const [places, setPlaces] = useState([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [route, setRoute] = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [error, setError] = useState("");
  const [preferences, setPreferences] = useState({
    avoid_stairs: true,
    prefer_elevator: false,
    minimize_distance: true,
    minimize_turns: false,
    max_steps: 500
  });

  useEffect(() => {
    fetch("http://localhost:8000/places")
      .then(res => res.json())
      .then(data => {
        setPlaces(data.places || []);
        if (data.places?.length > 1) {
          setStart(data.places[0]);
          setEnd(data.places[1]);
        }
      })
      .catch(err => console.error("Failed to load places:", err));
  }, []);

  const requestDirections = async (useAlt = null) => {
    setLoading(true);
    setError("");
    try {
      const body = {
        start,
        end,
        preferences,
        context: { time: new Date().toISOString(), crowd_aware: true },
        selected_alternative: useAlt ? useAlt.label : null
      };
      const res = await fetch("http://localhost:8000/navigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error(await res.text() || "Backend Error");
      const data = await res.json();
      setRoute(data.chosen_route || null);
      setAlternatives(data.alternatives || []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to get directions");
      setRoute(null);
      setAlternatives([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAltSelect = (alt) => requestDirections(alt);
  const handleAltPreview = (alt) => setRoute(alt);
  const togglePref = (key) => setPreferences(p => ({ ...p, [key]: !p[key] }));

  return (
    <div style={{
      fontFamily: "Segoe UI, sans-serif",
      padding: 20,
      maxWidth: 1000,
      margin: "auto",
      background: "#f9f9f9",
      minHeight: "100vh"
    }}>
      <h1 style={{ textAlign: "center", color: "#333" }}>
        🧭 Indoor Navigation Assistant
      </h1>

      <div style={{
        background: "#fff",
        padding: 20,
        borderRadius: 12,
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
        marginBottom: 20
      }}>
        <PlaceSelector
          places={places}
          start={start}
          end={end}
          setStart={setStart}
          setEnd={setEnd}
          onRequest={() => requestDirections()}
          loading={loading}
        />

        <PreferencesPanel
          preferences={preferences}
          togglePref={togglePref}
          setPreferences={setPreferences}
        />
      </div>

      <RouteView route={route} error={error} />

      <AlternativesView
        alternatives={alternatives}
        onPreview={handleAltPreview}
        onSelect={handleAltSelect}
      />

      <footer style={{ marginTop: 30, fontSize: 13, color: "#888", textAlign: "center" }}>
        Tip: Backend must provide step-level instructions, explanations, and optional alternatives for full UX.
      </footer>
    </div>
  );
}

export default App;
