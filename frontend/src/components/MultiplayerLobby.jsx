import { useState } from "react";

export default function MultiplayerLobby({
  user,
  roomId,
  players,
  currentSocketId,
  onCreateRoom,
  onJoinRoom,
  onStartGame,
  onLeave,
  error,
  joinRoomIdParam
}) {
  const [nickname, setNickname] = useState(user ? user.name : "");
  const [joinRoomId, setJoinRoomId] = useState(joinRoomIdParam || "");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isHost = players.find(p => p.id === currentSocketId)?.isHost;

  // Setup Screen: Not in a room yet
  if (!roomId) {
    return (
      <div className="multiplayer-root">
        <div className="glass-card">
          <div className="lobby-header">
            <h2>Multiplayer Mode</h2>
            <p>Race with your friends in real-time!</p>
          </div>

          <div className="setup-container">
            {error && <div style={{ color: "var(--danger-color)", marginBottom: "10px", fontWeight: "bold" }}>{error}</div>}

            {!user && (
              <div className="setup-input-group">
                <label htmlFor="nickname">Enter Nickname</label>
                <input
                  id="nickname"
                  type="text"
                  placeholder="E.g. SpeedTyper"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                />
              </div>
            )}

            {user && (
              <div style={{ marginBottom: "15px", fontSize: "0.95rem" }}>
                Playing as <strong>{user.name}</strong>
              </div>
            )}

            <div className="setup-actions">
              <button
                className="btn btn-primary"
                onClick={() => onCreateRoom(nickname || "Guest Host")}
                disabled={!user && !nickname.trim()}
              >
                Create Room
              </button>
            </div>

            <div style={{ margin: "15px 0", borderTop: "1px solid rgba(255,255,255,0.1)", padding: "10px 0" }}>
              <span>OR</span>
            </div>

            <div className="setup-input-group">
              <label htmlFor="roomId">Join with Room ID</label>
              <input
                id="roomId"
                type="text"
                placeholder="Enter 6-char Room Code"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
              />
            </div>

            <div className="setup-actions">
              <button
                className="btn btn-secondary"
                onClick={() => onJoinRoom(joinRoomId.trim(), nickname || "Guest Player")}
                disabled={!joinRoomId.trim() || (!user && !nickname.trim())}
              >
                Join Room
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Lobby Screen: Inside a room, waiting for host to start
  return (
    <div className="multiplayer-root">
      <div className="glass-card">
        <div className="lobby-header">
          <h2>Room Lobby</h2>
          <p>Waiting for the host to start the typing race...</p>
        </div>

        <div className="room-code-box">
          <span className="room-code">{roomId}</span>
          <button className="copy-btn" onClick={handleCopy}>
            {copied ? "Copied!" : "Copy Code"}
          </button>
        </div>

        <div style={{ margin: "15px 0", textAlign: "left" }}>
          <h3>Players ({players.length})</h3>
          <div className="players-grid">
            {players.map((player) => (
              <div
                key={player.id}
                className="player-card"
                style={{
                  border: player.id === currentSocketId ? "2px solid var(--primary-color)" : "1px solid rgba(255,255,255,0.1)"
                }}
              >
                <div className="player-avatar">👤</div>
                <div className="player-name">
                  {player.name} {player.id === currentSocketId && " (You)"}
                </div>
                {player.isHost && <span className="host-badge">👑 Host</span>}
                <span className="status-badge ready">Connected</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lobby-actions">
          <button className="btn btn-danger" onClick={onLeave}>
            Leave Room
          </button>
          
          {isHost ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
              <button className="btn btn-secondary" onClick={onStartGame} disabled={players.length < 2}>
                Start Race
              </button>
              {players.length < 2 && (
                <span style={{ fontSize: "0.85rem", opacity: 0.8, color: "var(--accent-color)" }}>
                  Need at least 2 players to start the race (Max 9)
                </span>
              )}
            </div>
          ) : (
            <div style={{ fontStyle: "italic", opacity: 0.8, alignSelf: "center" }}>
              Waiting for host to start the race...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
