
(() => {
  const socket = io();
  const players = {};

  const panel = document.createElement("div");

  panel.id = "viper-multiplayer";
  panel.innerHTML = `
    <div style="
      position:fixed;
      top:15px;
      right:15px;
      z-index:999999;
      width:230px;
      padding:15px;
      background:#171717;
      color:white;
      border:1px solid #444;
      border-radius:12px;
      font-family:Arial,sans-serif;
      box-sizing:border-box;
    ">
      <h3 style="margin:0 0 12px">ONLINE</h3>

      <div id="mp-status">Подключение...</div>

      <button id="mp-create" style="width:100%;padding:10px;margin-top:10px">
        Создать комнату
      </button>

      <input id="mp-code"
        placeholder="Код комнаты"
        maxlength="6"
        style="width:100%;padding:10px;margin-top:8px;box-sizing:border-box;text-transform:uppercase">

      <button id="mp-join" style="width:100%;padding:10px;margin-top:8px">
        Подключиться
      </button>

      <div id="mp-room" style="margin-top:12px"></div>
      <div id="mp-players" style="margin-top:8px"></div>
    </div>
  `;

  document.body.appendChild(panel);

  const el = id => document.getElementById(id);
  const status = message => el("mp-status").textContent = message;

  socket.on("connect", () => {
    status("Онлайн: подключено");
  });

  socket.on("disconnect", () => {
    status("Соединение потеряно");
  });

  el("mp-create").onclick = () => {
    socket.emit("createRoom");
  };

  el("mp-join").onclick = () => {
    const code = el("mp-code").value.trim().toUpperCase();

    if (code.length !== 6) {
      status("Введите 6-значный код");
      return;
    }

    socket.emit("joinRoom", code);
  };

  socket.on("roomCreated", code => {
    el("mp-room").textContent = "Твоя комната: " + code;
    el("mp-code").value = code;
  });

  socket.on("joinedRoom", data => {
    el("mp-room").textContent = "Комната: " + data.code;

    Object.keys(players).forEach(id => delete players[id]);

    Object.assign(players, data.players);

    showPlayers();
    status("Ты в комнате!");
  });

  socket.on("playerJoined", data => {
    players[data.id] = data.state;
    showPlayers();
  });

  socket.on("playerMoved", data => {
    players[data.id] = data.state;
  });

  socket.on("playerLeft", id => {
    delete players[id];
    showPlayers();
  });

  socket.on("roomError", message => {
    status(message);
  });

  function showPlayers() {
    const count = Object.keys(players).length;

    el("mp-players").textContent =
      "Игроков в комнате: " + count;
  }

  // Передача положения своего мотоцикла
  window.ViperMP = {
    players,

    updateBike(x, y, angle) {
      if (!socket.connected) return;

      socket.volatile.emit("playerUpdate", {
        x: Number(x),
        y: Number(y),
        angle: Number(angle)
      });
    },

    getId() {
      return socket.id;
    }
  };
})();
