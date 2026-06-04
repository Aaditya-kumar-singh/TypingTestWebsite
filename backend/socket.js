const User = require("./models/User");

const paragraphs = [
  "The quick brown fox jumps over the lazy dog. This is a test paragraph with multiple words.",
  "A journey of a thousand miles begins with a single step. Keep typing and explore the colors.",
  "Learning to code is fun and rewarding. Keep practicing and enhancing your skills.",
  "Creativity comes from an open mind. Explore new ideas and keep improving daily.",
  "Failure is a lesson. Learn, adapt, and keep moving forward toward your dreams.",
  "Your potential is limitless. Keep striving and pushing boundaries to achieve greatness.",
  "Collaboration leads to success faster. Work together and achieve bigger goals easily.",
  "Time is your most valuable asset. Use it wisely and focus on meaningful work.",
  "Dream big and take action. Hard work and passion make anything possible today."
];

const rooms = new Map(); // Store room states: roomId -> room object

function generateRoomId() {
  let roomId;
  do {
    roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
  } while (rooms.has(roomId));
  return roomId;
}

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join socket room helper
    const sendRoomUpdate = (roomId) => {
      const room = rooms.get(roomId);
      if (room) {
        io.to(roomId).emit("room-updated", room);
      }
    };

    socket.on("create-room", async ({ playerName, userId }) => {
      try {
        const roomId = generateRoomId();
        const roomText = paragraphs[Math.floor(Math.random() * paragraphs.length)];
        
        const newRoom = {
          id: roomId,
          status: "waiting", // "waiting", "countdown", "racing", "finished"
          text: roomText,
          countdown: 5,
          players: [
            {
              id: socket.id,
              name: playerName || "Guest Host",
              userId: userId || null,
              isHost: true,
              progress: 0,
              wpm: 0,
              accuracy: 100,
              isFinished: false,
              finishedAt: null
            }
          ]
        };

        rooms.set(roomId, newRoom);
        socket.join(roomId);
        
        console.log(`Room created: ${roomId} by player ${playerName} (${socket.id})`);
        socket.emit("room-created", roomId);
        sendRoomUpdate(roomId);
      } catch (err) {
        console.error(err);
        socket.emit("error", { message: "Failed to create room." });
      }
    });

    socket.on("join-room", ({ roomId, playerName, userId }) => {
      const room = rooms.get(roomId);
      if (!room) {
        return socket.emit("error", { message: "Room not found." });
      }

      if (room.status !== "waiting") {
        return socket.emit("error", { message: "Game has already started." });
      }

      if (room.players.length >= 9) {
        return socket.emit("error", { message: "Room is full. Maximum 9 players allowed." });
      }

      // Check if player is already in room
      const existingPlayer = room.players.find(p => p.id === socket.id);
      if (!existingPlayer) {
        room.players.push({
          id: socket.id,
          name: playerName || `Guest Player`,
          userId: userId || null,
          isHost: false,
          progress: 0,
          wpm: 0,
          accuracy: 100,
          isFinished: false,
          finishedAt: null
        });
      }

      socket.join(roomId);
      console.log(`Player ${playerName} (${socket.id}) joined room ${roomId}`);
      sendRoomUpdate(roomId);
    });

    socket.on("start-game", ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room) return socket.emit("error", { message: "Room not found." });

      const player = room.players.find(p => p.id === socket.id);
      if (!player || !player.isHost) {
        return socket.emit("error", { message: "Only the host can start the game." });
      }

      if (room.status !== "waiting") return;

      if (room.players.length < 2) {
        return socket.emit("error", { message: "At least 2 players are required to start the race." });
      }

      room.status = "countdown";
      room.countdown = 5;
      sendRoomUpdate(roomId);

      const intervalId = setInterval(() => {
        const currentRoom = rooms.get(roomId);
        if (!currentRoom || currentRoom.status !== "countdown") {
          clearInterval(intervalId);
          return;
        }

        currentRoom.countdown -= 1;
        if (currentRoom.countdown === 0) {
          currentRoom.status = "racing";
          currentRoom.startTime = Date.now();
          clearInterval(intervalId);
          io.to(roomId).emit("game-started", currentRoom);
        } else {
          io.to(roomId).emit("countdown-tick", currentRoom.countdown);
        }
        sendRoomUpdate(roomId);
      }, 1000);
    });

    socket.on("update-progress", ({ roomId, progress, wpm, accuracy }) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "racing") return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player) return;

      player.progress = progress;
      player.wpm = wpm;
      player.accuracy = accuracy;

      sendRoomUpdate(roomId);
    });

    socket.on("player-finished", async ({ roomId, wpm, accuracy }) => {
      const room = rooms.get(roomId);
      if (!room || room.status !== "racing") return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player || player.isFinished) return;

      player.isFinished = true;
      player.wpm = wpm;
      player.accuracy = accuracy;
      player.finishedAt = Date.now();

      // Save score to DB if logged in
      if (player.userId) {
        try {
          await User.findByIdAndUpdate(player.userId, {
            $push: { scores: { wpm, accuracy } }
          });
          console.log(`Saved score for user ${player.name} (${player.userId}): WPM ${wpm}, Accuracy ${accuracy}`);
        } catch (err) {
          console.error(`Failed to save score for user ${player.name}:`, err);
        }
      }

      // Check if all players are finished
      const allFinished = room.players.every(p => p.isFinished);
      if (allFinished) {
        room.status = "finished";
      }

      sendRoomUpdate(roomId);
    });

    socket.on("play-again", ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room) return socket.emit("error", { message: "Room not found." });

      const player = room.players.find(p => p.id === socket.id);
      if (!player || !player.isHost) {
        return socket.emit("error", { message: "Only the host can restart the game." });
      }

      room.status = "waiting";
      room.text = paragraphs[Math.floor(Math.random() * paragraphs.length)];
      room.countdown = 5;
      room.players.forEach(p => {
        p.progress = 0;
        p.wpm = 0;
        p.accuracy = 100;
        p.isFinished = false;
        p.finishedAt = null;
      });

      console.log(`Room ${roomId} restarted by host`);
      sendRoomUpdate(roomId);
    });

    socket.on("leave-room", ({ roomId }) => {
      socket.leave(roomId);
      handlePlayerExit(socket, roomId);
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.id}`);
      // Find all rooms this socket was in and clean up
      for (const [roomId, room] of rooms.entries()) {
        const playerIndex = room.players.findIndex(p => p.id === socket.id);
        if (playerIndex !== -1) {
          handlePlayerExit(socket, roomId);
        }
      }
    });

    function handlePlayerExit(exitingSocket, roomId) {
      const room = rooms.get(roomId);
      if (!room) return;

      const playerIndex = room.players.findIndex(p => p.id === exitingSocket.id);
      if (playerIndex !== -1) {
        const wasHost = room.players[playerIndex].isHost;
        room.players.splice(playerIndex, 1);

        if (room.players.length === 0) {
          rooms.delete(roomId);
          console.log(`Room ${roomId} deleted (empty)`);
        } else {
          if (wasHost) {
            // Assign new host
            room.players[0].isHost = true;
            console.log(`Player ${room.players[0].name} is now host in room ${roomId}`);
          }
          // If in racing and all remaining players are finished, change status to finished
          if (room.status === "racing" && room.players.every(p => p.isFinished)) {
            room.status = "finished";
          }
          sendRoomUpdate(roomId);
        }
      }
    }
  });
};
