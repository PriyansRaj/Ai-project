import React from "react";
import SpeechButton from "./SpeechButton";

function RouteView({ route, error }) {
  if (error) return <div style={{ color: "red", fontWeight: 600 }}>{error}</div>;
  if (!route) return <div style={{ color: "#666" }}>No route yet — click "Get Directions"</div>;

  return (
    <div style={{
      background: "#fff",
      padding: 20,
      borderRadius: 12,
      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      marginBottom: 20
    }}>
      <h3 style={{ color: "#333" }}>Chosen Route</h3>
      <div style={{ fontSize: 14, color: "#555", marginBottom: 10 }}>
        Distance: {route.metrics?.distance_m ?? "N/A"} m • 
        Time: {route.metrics?.estimated_time_s ?? "N/A"} s • 
        Turns: {route.metrics?.turns ?? "N/A"}
      </div>

      <ol>
        {route.steps.map((s, i) => (
          <li key={i} style={{ marginBottom: 8 }}>
            {s} <SpeechButton text={s} />
          </li>
        ))}
      </ol>

      <div style={{ fontStyle: "italic", color: "#666", marginTop: 10 }}>
        Why this route? {route.explanation}
      </div>
    </div>
  );
}

export default RouteView;
