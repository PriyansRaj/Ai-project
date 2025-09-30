import React from "react";
import SpeechButton from "./SpeechButton";

function AlternativesView({ alternatives, onPreview, onSelect }) {
  if (!alternatives?.length) return null;

  return (
    <section>
      <h3 style={{ color: "#333" }}>Alternative Routes</h3>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        {alternatives.map((alt, idx) => (
          <div key={idx} style={{
            border: "1px solid #eee",
            borderRadius: 12,
            padding: 15,
            background: "#fafafa",
            minWidth: 220,
            boxShadow: "0 2px 8px rgba(0,0,0,0.05)"
          }}>
            <div style={{ fontWeight: 600 }}>{alt.label || `Option ${idx+1}`}</div>
            <div style={{ fontSize: 13, color: "#666", margin: "5px 0" }}>
              Dist: {alt.metrics?.distance_m ?? "N/A"} m • 
              Time: {alt.metrics?.estimated_time_s ?? "N/A"} s
            </div>
            <div style={{ fontSize: 12, marginBottom: 8 }}>{alt.steps?.[0] || "—"}</div>

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => onPreview(alt)} style={{
                flex: 1, padding: 6, borderRadius: 8, background: "#2196f3", color: "#fff", border: "none", cursor: "pointer"
              }}>Preview</button>
              <button onClick={() => onSelect(alt)} style={{
                flex: 1, padding: 6, borderRadius: 8, background: "#4caf50", color: "#fff", border: "none", cursor: "pointer"
              }}>Select</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default AlternativesView;
