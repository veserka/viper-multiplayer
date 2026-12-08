
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const rooms = new Map();

function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

io.on("connection", (socket) => {
  socket.on("createRoom", () => {
    let code;
    do {
      code = makeCode();
    } while (rooms.has(code));

    rooms.set(code, new Map());
    joinRoom(socket, code);
    socket.emit("roomCreated", code);
  });

  socket.on("joinRoom", (rawCode) => {
    const code = String(rawCode).trim().toUpperCase();
    const room = rooms.get(code);

    if (!room) {
      socket.emit("roomError", "Комната не найдена");
      return;
    }

    if (room.size >= 8) {
      socket.emit("roomError", "Комната заполнена");
      return;
    }

    joinRoom(socket, code);
  });

  function joinRoom(socket, code) {
    const room = rooms.get(code);
    if (!room || room.has(socket.id)) return;

    room.set(socket.id, {
      x: 100,
      y: 100,
      angle: 0
    });

    socket.join(code);
    socket.data.room = code;

    socket.emit("joinedRoom", {
      code,
      players: Object.fromEntries(room)
    });

    socket.to(code).emit("playerJoined", {
      id: socket.id,
      state: room.get(socket.id)
    });
  }

  socket.on("playerUpdate", (data) => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room || !data) return;

    const x = Number(data.x);
    const y = Number(data.y);
    const angle = Number(data.angle);

    if (![x, y, angle].every(Number.isFinite)) return;
    if (Math.abs(x) > 100000 || Math.abs(y) > 100000) return;

    const state = {
      x,
      y,
      angle: Math.max(-Math.PI * 2, Math.min(Math.PI * 2, angle))
    };

    room.set(socket.id, state);

    socket.to(code).emit("playerMoved", {
      id: socket.id,
      state
    });
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room) return;

    room.delete(socket.id);
    socket.to(code).emit("playerLeft", socket.id);

    if (room.size === 0) rooms.delete(code);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log("Multiplayer server started on port " + PORT);
});
