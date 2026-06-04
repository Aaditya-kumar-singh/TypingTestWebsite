import React from "react";

export default function MultiplayerScoreboard({
  players,
  currentSocketId,
  onPlayAgain,
  onLeaveRoom
}) {
  // Sort players by race results
  const sortedPlayers = [...players].sort((a, b) => {
    // Finished players first
    if (a.isFinished && !b.isFinished) return -1;
    if (!a.isFinished && b.isFinished) return 1;
    
    // Both finished -> sort by finishedAt ascending (completed sooner)
    if (a.isFinished && b.isFinished) {
      return (a.finishedAt || 0) - (b.finishedAt || 0);
    }
    
    // Neither finished -> sort by progress descending
    return b.progress - a.progress;
  });

  const isHost = players.find(p => p.id === currentSocketId)?.isHost;

  // Extract top 3 for podium
  const firstPlace = sortedPlayers[0];
  const secondPlace = sortedPlayers[1];
  const thirdPlace = sortedPlayers[2];

  return (
    <div className="multiplayer-root">
      <div className="glass-card">
        <h2 style={{ fontSize: "2.2rem", fontWeight: "900", color: "var(--accent-color)", marginBottom: "15px" }}>
          Race Results 🏆
        </h2>

        {/* Podium Display */}
        <div className="scoreboard-podium">
          {/* 2nd Place */}
          <div className="podium-place second">
            {secondPlace ? (
              <>
                <div className="podium-name">{secondPlace.name}</div>
                <div className="podium-stats">{secondPlace.wpm} WPM</div>
                <div className="podium-bar">2</div>
              </>
            ) : (
              <div style={{ height: "80px" }} />
            )}
          </div>

          {/* 1st Place */}
          <div className="podium-place first">
            {firstPlace ? (
              <>
                <div className="podium-name" style={{ color: "var(--accent-color)", fontSize: "1.1rem" }}>
                  👑 {firstPlace.name}
                </div>
                <div className="podium-stats" style={{ fontWeight: "bold" }}>{firstPlace.wpm} WPM</div>
                <div className="podium-bar">1</div>
              </>
            ) : (
              <div style={{ height: "120px" }} />
            )}
          </div>

          {/* 3rd Place */}
          <div className="podium-place third">
            {thirdPlace ? (
              <>
                <div className="podium-name">{thirdPlace.name}</div>
                <div className="podium-stats">{thirdPlace.wpm} WPM</div>
                <div className="podium-bar">3</div>
              </>
            ) : (
              <div style={{ height: "50px" }} />
            )}
          </div>
        </div>

        {/* Details Table */}
        <table className="scoreboard-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Speed (WPM)</th>
              <th>Accuracy</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedPlayers.map((player, index) => (
              <tr 
                key={player.id}
                style={{
                  backgroundColor: player.id === currentSocketId ? "rgba(0, 188, 212, 0.08)" : "transparent",
                  fontWeight: player.id === currentSocketId ? "bold" : "normal"
                }}
              >
                <td>{index + 1}</td>
                <td>
                  {player.name} {player.id === currentSocketId && " (You)"} {player.isHost && "👑"}
                </td>
                <td>{player.wpm} WPM</td>
                <td>{player.accuracy}%</td>
                <td>
                  {player.isFinished ? (
                    <span style={{ color: "var(--secondary-color)" }}>Finished</span>
                  ) : (
                    <span style={{ color: "var(--danger-color)" }}>DNF ({player.progress}%)</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Actions */}
        <div className="lobby-actions">
          <button className="btn btn-danger" onClick={onLeaveRoom}>
            Exit Rooms
          </button>
          
          {isHost ? (
            <button className="btn btn-primary" onClick={onPlayAgain}>
              Play Again
            </button>
          ) : (
            <div style={{ fontStyle: "italic", opacity: 0.8, alignSelf: "center" }}>
              Waiting for the host to restart...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
