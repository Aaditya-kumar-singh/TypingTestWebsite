import React, { useState, useEffect } from "react";
import { Routes, Route, useNavigate, useParams } from "react-router-dom";
import { socket } from "../utils/socket";
import MultiplayerLobby from "./MultiplayerLobby";
import MultiplayerGame from "./MultiplayerGame";
import MultiplayerScoreboard from "./MultiplayerScoreboard";
import "../styles/Multiplayer.css";

function MultiplayerContainer({ user }) {
  const { roomIdParam } = useParams();
  const navigate = useNavigate();

  const [roomId, setRoomId] = useState(null);
  const [players, setPlayers] = useState([]);
  const [roomStatus, setRoomStatus] = useState("waiting"); // waiting, countdown, racing, finished
  const [text, setText] = useState("");
  const [countdown, setCountdown] = useState(5);
  const [currentSocketId, setCurrentSocketId] = useState(null);
  const [error, setError] = useState(null);
  const [joined, setJoined] = useState(false);

  // Sync state if URL changes or we leave
  useEffect(() => {
    if (!roomIdParam) {
      handleLeave();
    } else if (roomIdParam && roomIdParam !== roomId) {
      setRoomId(roomIdParam);
      setJoined(false);
    }
  }, [roomIdParam]);

  useEffect(() => {
    if (socket.connected) {
      setCurrentSocketId(socket.id);
    }

    // Listen for socket events
    socket.on("connect", () => {
      setCurrentSocketId(socket.id);
    });

    socket.on("room-created", (newRoomId) => {
      setRoomId(newRoomId);
      setJoined(true);
      navigate(`/multiplayer/room/${newRoomId}`);
    });

    socket.on("room-updated", (room) => {
      setPlayers(room.players);
      setRoomStatus(room.status);
      setText(room.text);
      setCountdown(room.countdown);
      setRoomId(room.id);
      setJoined(true);
    });

    socket.on("countdown-tick", (count) => {
      setCountdown(count);
    });

    socket.on("game-started", (room) => {
      setRoomStatus("racing");
    });

    socket.on("error", (err) => {
      setError(err.message);
      // Disconnect if there was a join error
      if (!joined) {
        socket.disconnect();
      }
    });

    return () => {
      socket.off("connect");
      socket.off("room-created");
      socket.off("room-updated");
      socket.off("countdown-tick");
      socket.off("game-started");
      socket.off("error");
    };
  }, [joined, navigate]);

  const handleCreateRoom = (playerName) => {
    setError(null);
    if (!socket.connected) {
      socket.connect();
    }
    const emitCreate = () => {
      socket.emit("create-room", {
        playerName,
        userId: user ? user.id || user._id : null
      });
    };
    if (socket.connected) {
      emitCreate();
    } else {
      socket.once("connect", emitCreate);
    }
  };

  const handleJoinRoom = (targetRoomId, playerName) => {
    setError(null);
    if (!socket.connected) {
      socket.connect();
    }
    const emitJoin = () => {
      socket.emit("join-room", {
        roomId: targetRoomId,
        playerName,
        userId: user ? user.id || user._id : null
      });
    };
    if (socket.connected) {
      emitJoin();
    } else {
      socket.once("connect", emitJoin);
    }
  };

  const handleStartGame = () => {
    if (roomId) {
      socket.emit("start-game", { roomId });
    }
  };

  const handleProgressUpdate = (progress, wpm, accuracy) => {
    if (roomId) {
      socket.emit("update-progress", { roomId, progress, wpm, accuracy });
    }
  };

  const handleFinished = (wpm, accuracy) => {
    if (roomId) {
      socket.emit("player-finished", { roomId, wpm, accuracy });
    }
  };

  const handlePlayAgain = () => {
    if (roomId) {
      socket.emit("play-again", { roomId });
    }
  };

  const handleLeave = () => {
    if (roomId) {
      socket.emit("leave-room", { roomId });
    }
    socket.disconnect();
    setRoomId(null);
    setPlayers([]);
    setRoomStatus("waiting");
    setText("");
    setCountdown(5);
    setCurrentSocketId(null);
    setJoined(false);
    setError(null);
    if (roomIdParam) {
      navigate("/multiplayer");
    }
  };

  // If Room ID is in parameter but we haven't joined yet, show Setup Screen to ask for nickname
  const showSetupScreen = !roomIdParam || !joined;

  if (showSetupScreen) {
    return (
      <MultiplayerLobby
        user={user}
        roomId={null}
        joinRoomIdParam={roomIdParam}
        players={[]}
        currentSocketId={null}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onStartGame={handleStartGame}
        onLeave={handleLeave}
        error={error}
      />
    );
  }

  // Active room routing based on room status
  if (roomStatus === "waiting") {
    return (
      <MultiplayerLobby
        user={user}
        roomId={roomId}
        players={players}
        currentSocketId={currentSocketId}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onStartGame={handleStartGame}
        onLeave={handleLeave}
        error={error}
      />
    );
  }

  if (roomStatus === "countdown" || roomStatus === "racing") {
    return (
      <MultiplayerGame
        text={text}
        players={players}
        roomId={roomId}
        currentSocketId={currentSocketId}
        roomStatus={roomStatus}
        countdown={countdown}
        onProgressUpdate={handleProgressUpdate}
        onFinished={handleFinished}
        onLeave={handleLeave}
      />
    );
  }

  if (roomStatus === "finished") {
    return (
      <MultiplayerScoreboard
        players={players}
        currentSocketId={currentSocketId}
        onPlayAgain={handlePlayAgain}
        onLeaveRoom={handleLeave}
      />
    );
  }

  return null;
}

export default function Multiplayer({ user }) {
  return (
    <Routes>
      <Route path="/" element={<MultiplayerContainer user={user} />} />
      <Route path="room/:roomIdParam" element={<MultiplayerContainer user={user} />} />
    </Routes>
  );
}
