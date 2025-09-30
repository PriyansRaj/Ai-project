import React from "react";

function SpeechButton({ text }) {
  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    speechSynthesis.speak(u);
  };

  return (
    <button onClick={speak} style={{ marginLeft: 8 }}>
      🔊
    </button>
  );
}

export default SpeechButton;
