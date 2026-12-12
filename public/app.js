// Minimal browser client: renders the board on a canvas and sends actions over WebSocket.

const STATS = {
  infantry: { move: 2, range: 1, label: "I" },
  archer: { move: 2, range: 3, label: "A" },
  cavalry: { move: 4, range: 1, label: "K" },
};
const COLORS = ["#2e86de", "#e74c3c"];

const $ = (id) => document.getElementById(id);
const canvas = $("board");
const ctx = canvas.getContext("2d");

let ws = null;
let seat = null;
let state = null;
let selectedId = null;

const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  },
};

$("name").value = storage.get("name") ?? "";

$("create").onclick = async () => {
  const res = await fetch("/api/games", { method: "POST" });
  const { id } = await res.json();
  location.hash = id;
  start(id);
};

$("copy").onclick = () => navigator.clipboard?.writeText(location.href);
$("end-turn").onclick = () => sendAction({ type: "endTurn" });

if (location.hash.length > 1) start(location.hash.slice(1));

function start(gameId) {
  const name = $("name").value.trim() || "Spieler";
  storage.set("name", name);
  $("lobby").hidden = true;
  $("game").hidden = false;

  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/api/games/${gameId}/ws`);
  ws.onopen = () => {
    const token = storage.get(`token:${gameId}`) ?? undefined;
    ws.send(JSON.stringify({ type: "join", name, token }));
  };
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === "joined") {
      seat = msg.seat;
      if (msg.token) storage.set(`token:${gameId}`, msg.token);
    } else if (msg.type === "state") {
      state = msg.state;
      $("error").textContent = "";
      render();
    } else if (msg.type === "error") {
      $("error").textContent = msg.message;
    }
  };
  ws.onclose = () => { $("error").textContent = "Verbindung getrennt. Seite neu laden."; };
}

function sendAction(action) {
  ws?.send(JSON.stringify({ type: "action", action }));
}

function cellSize() {
  return canvas.width / state.width;
}

canvas.onclick = (event) => {
  if (!state || seat === null || state.currentPlayer !== seat) return;
  const rect = canvas.getBoundingClientRect();
  const scale = canvas.width / rect.width;
  const x = Math.floor(((event.clientX - rect.left) * scale) / cellSize());
  const y = Math.floor(((event.clientY - rect.top) * scale) / cellSize());
  const clicked = state.units.find((u) => u.x === x && u.y === y);
  const selected = state.units.find((u) => u.id === selectedId);

  if (clicked && clicked.owner === seat) {
    selectedId = clicked.id;
  } else if (selected && clicked && clicked.owner !== seat) {
    sendAction({ type: "attack", unitId: selected.id, targetId: clicked.id });
  } else if (selected && !clicked) {
    sendAction({ type: "move", unitId: selected.id, x, y });
  } else {
    selectedId = null;
  }
  render();
};

function render() {
  const s = cellSize();
  const me = seat === null ? "Zuschauer" : `Du bist ${state.players[seat]?.name}`;
  const who = state.players[state.currentPlayer]?.name ?? "?";
  $("status").textContent =
    state.status === "waiting" ? `Warte auf Gegner … (${me})`
    : state.status === "finished" ? `${state.players[state.winner]?.name} hat gewonnen!`
    : `Runde ${state.turn}: ${who} ist am Zug. ${me}`;
  $("end-turn").disabled = state.status !== "playing" || state.currentPlayer !== seat;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      ctx.fillStyle = (x + y) % 2 ? "#7fa36b" : "#8db478";
      ctx.fillRect(x * s, y * s, s, s);
    }
  }

  const selected = state.units.find((u) => u.id === selectedId);
  if (selected && !selected.moved && !selected.attacked) {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (const p of reachable(selected)) ctx.fillRect(p.x * s, p.y * s, s, s);
  }

  for (const u of state.units) {
    const cx = u.x * s + s / 2;
    const cy = u.y * s + s / 2;
    ctx.globalAlpha = u.owner === state.currentPlayer && u.moved && u.attacked ? 0.5 : 1;
    ctx.fillStyle = COLORS[u.owner];
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
    if (u.id === selectedId) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${s * 0.35}px system-ui`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(STATS[u.kind].label, cx, cy);
    ctx.font = `${s * 0.2}px system-ui`;
    ctx.fillText(String(u.hp), cx, cy + s * 0.3);
    ctx.globalAlpha = 1;
  }

  $("log").innerHTML = "";
  for (const line of state.log.slice(-10).reverse()) {
    const li = document.createElement("li");
    li.textContent = line;
    $("log").append(li);
  }
}

// Mirrors the server's movement rule, only used for highlighting.
function reachable(unit) {
  const occupied = new Set(state.units.map((u) => `${u.x},${u.y}`));
  const seen = new Set([`${unit.x},${unit.y}`]);
  const out = [];
  let frontier = [unit];
  for (let i = 0; i < STATS[unit.kind].move; i++) {
    const next = [];
    for (const p of frontier) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = p.x + dx, y = p.y + dy, key = `${x},${y}`;
        if (x < 0 || y < 0 || x >= state.width || y >= state.height) continue;
        if (seen.has(key) || occupied.has(key)) continue;
        seen.add(key);
        next.push({ x, y });
        out.push({ x, y });
      }
    }
    frontier = next;
  }
  return out;
}
