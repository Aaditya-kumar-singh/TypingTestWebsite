import { useState, useEffect, useRef } from "react";

export default function MultiplayerGame({
  text,
  players,
  roomId,
  currentSocketId,
  roomStatus,
  countdown,
  onProgressUpdate,
  onFinished,
  onLeave
}) {
  const [typedText, setTypedText] = useState("");
  const [startTime, setStartTime] = useState(null);
  const [myWpm, setMyWpm] = useState(0);
  const [myAccuracy, setMyAccuracy] = useState(100);
  const inputRef = useRef(null);

  // Focus input when race starts
  useEffect(() => {
    if (roomStatus === "racing" && inputRef.current) {
      inputRef.current.focus();
      setStartTime(Date.now());
    }
  }, [roomStatus]);

  // Handle typing input changes
  const handleChange = (e) => {
    if (roomStatus !== "racing") return;

    const value = e.target.value;
    
    // Prevent typing past the target text length
    if (value.length > text.length) return;

    setTypedText(value);

    // Calculate live stats
    const timeTaken = startTime ? (Date.now() - startTime) / 60000 : 0; // in minutes
    
    // WPM based on standard: 5 characters = 1 word
    const calculatedWpm = timeTaken > 0 ? Math.round((value.length / 5) / timeTaken) : 0;
    
    // Calculate errors and accuracy
    let errorCount = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== text[i]) {
        errorCount++;
      }
    }
    const calculatedAccuracy = value.length > 0 
      ? Math.round(((value.length - errorCount) / value.length) * 100) 
      : 100;

    setMyWpm(calculatedWpm);
    setMyAccuracy(calculatedAccuracy);

    // Progress percentage
    const progress = Math.round((value.length / text.length) * 100);

    // Emit live progress to server
    onProgressUpdate(progress, calculatedWpm, calculatedAccuracy);

    // Check completion (must match exactly and have full length)
    if (value === text) {
      onFinished(calculatedWpm, calculatedAccuracy);
    }
  };

  return (
    <div className="multiplayer-root">
      {/* Countdown Overlay */}
      {roomStatus === "countdown" && (
        <div className="countdown-overlay">
          <div className="countdown-number">{countdown}</div>
          <div className="countdown-text">GET READY!</div>
        </div>
      )}

      {/* Race Track Container */}
      <div className="glass-card">
        <h3 style={{ textAlign: "left", marginBottom: "15px" }}>Race Track 🏎️</h3>
        <div className="race-tracks-container">
          {players.map((player) => (
            <div className="race-track-row" key={player.id}>
              <div 
                className="track-player-info"
                style={{
                  color: player.id === currentSocketId ? "var(--primary-color)" : "inherit",
                  fontWeight: player.id === currentSocketId ? "bold" : "normal"
                }}
              >
                {player.name} {player.id === currentSocketId && " (You)"}
              </div>
              <div className="track-line-wrapper">
                <div 
                  className="track-progress-marker" 
                  style={{ left: `calc(${player.progress}% - ${player.progress > 90 ? '45px' : '0px'})` }}
                >
                  <span className="marker-icon">🏎️</span>
                  <span className="marker-wpm">{player.wpm} WPM</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typing Arena */}
      <div className="glass-card typing-arena-card">
        {/* Character Highlight Block */}
        <p className="text-display">
          {text.split("").map((char, index) => {
            let color = "rgba(255,255,255,0.4)"; // Remaining default color
            let bgColor = "transparent";

            // Light mode default color logic
            if (window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches) {
              color = "rgba(0,0,0,0.5)";
            }

            if (index < typedText.length) {
              const match = typedText[index] === char;
              color = match ? "var(--secondary-color)" : "var(--danger-color)";
              bgColor = match ? "transparent" : "rgba(255, 82, 82, 0.15)";
            }

            return (
              <span
                key={index}
                style={{
                  color: color,
                  backgroundColor: bgColor,
                  borderBottom: index === typedText.length && roomStatus === "racing" ? "2px solid var(--primary-color)" : "none",
                  fontWeight: index < typedText.length ? "bold" : "normal"
                }}
              >
                {char}
              </span>
            );
          })}
        </p>

        {/* Live Stats Display */}
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-val">{myWpm}</div>
            <div className="stat-lbl">My WPM</div>
          </div>
          <div className="stat-item">
            <div className="stat-val">{myAccuracy}%</div>
            <div className="stat-lbl">Accuracy</div>
          </div>
          <div className="stat-item">
            <div className="stat-val">
              {Math.round((typedText.length / text.length) * 100)}%
            </div>
            <div className="stat-lbl">Progress</div>
          </div>
        </div>

        {/* Input Textarea */}
        <textarea
          ref={inputRef}
          className="text-area"
          value={typedText}
          onChange={handleChange}
          disabled={roomStatus !== "racing"}
          placeholder={roomStatus === "racing" ? "Start typing..." : "Waiting for countdown..."}
          style={{ width: "100%", height: "100px", fontSize: "1.1rem" }}
        />

        <div style={{ marginTop: "15px", display: "flex", justifyContent: "flex-end" }}>
          <button className="btn btn-danger" onClick={onLeave}>
            Leave Race
          </button>
        </div>
      </div>
    </div>
  );
}
