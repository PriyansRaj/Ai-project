import React from "react";

function PlaceSelector({ places, start, end, setStart, setEnd, onRequest, loading }) {
  return (
    <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ flex: 1 }}>
        <label style={{ fontWeight: 600 }}>From:</label>
        <select value={start} onChange={(e) => setStart(e.target.value)}
          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ccc", marginTop: 4 }}>
          {places.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div style={{ flex: 1 }}>
        <label style={{ fontWeight: 600 }}>To:</label>
        <select value={end} onChange={(e) => setEnd(e.target.value)}
          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ccc", marginTop: 4 }}>
          {places.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div>
        <button
          onClick={onRequest}
          disabled={loading}
          style={{
            padding: "10px 20px",
            borderRadius: 10,
            background: "#4caf50",
            color: "#fff",
            fontWeight: "bold",
            border: "none",
            cursor: "pointer"
          }}>
          {loading ? "Finding..." : "Get Directions"}
        </button>
      </div>
    </div>
  );
}

export default PlaceSelector;
