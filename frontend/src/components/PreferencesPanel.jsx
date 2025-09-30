import React from "react";

function PreferencesPanel({ preferences, togglePref, setPreferences }) {
  return (
    <section style={{ marginTop: 20 }}>
      <h3 style={{ color: "#444" }}>Preferences / Constraints</h3>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        {[
          ["avoid_stairs", "Avoid stairs (hard)"],
          ["prefer_elevator", "Prefer elevator (soft)"],
          ["minimize_distance", "Minimize distance"],
          ["minimize_turns", "Minimize turns"]
        ].map(([key, label]) => (
          <label key={key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input type="checkbox" checked={preferences[key]} onChange={() => togglePref(key)} />
            {label}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 10 }}>
        <label>Max steps: </label>
        <input
          type="number"
          value={preferences.max_steps}
          onChange={(e) => setPreferences(p => ({ ...p, max_steps: Number(e.target.value) }))}
          style={{ width: 100, padding: 6, borderRadius: 6, border: "1px solid #ccc" }}
        />
      </div>
    </section>
  );
}

export default PreferencesPanel;
