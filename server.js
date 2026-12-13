const express = require("express");
const session = require("express-session");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "panitiapesta79";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  console.error("Set ADMIN_PASSWORD and SESSION_SECRET in your hosting environment.");
  process.exit(1);
}

app.use(express.json({ limit: "30kb" }));
const sessionMiddleware = session({
  name: "pesta79.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
});
app.use(sessionMiddleware);
io.engine.use(sessionMiddleware);
app.use(express.static("public"));
app.get("/panitia", (req, res) => res.sendFile(require("path").join(__dirname, "public", "index.html")));

let state = {
  teams: ["KELAS 7", "KELAS 8"],
  scoreA: 0,
  scoreB: 0,
  half: 1,
  duration: 10 * 60,
  remaining: 10 * 60,
  running: false,
  status: "BELUM DIMULAI",
  nextMatch: "KELAS BERIKUTNYA",
  updatedAt: Date.now()
};

function publicState() {
  return { ...state };
}
function broadcast() {
  state.updatedAt = Date.now();
  io.emit("state", publicState());
}
function requireAdmin(req, res, next) {
  if (req.session && req.session.admin === true) return next();
  res.status(401).json({ error: "Silakan login sebagai panitia." });
}

app.get("/api/state", (req, res) => res.json(publicState()));

app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  if (username !== ADMIN_USER || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Username atau password salah." });
  }
  req.session.admin = true;
  res.json({ ok: true });
});

app.post("/api/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/session", (req, res) => {
  res.json({ authenticated: !!(req.session && req.session.admin) });
});

app.post("/api/update", requireAdmin, (req, res) => {
  const b = req.body || {};
  if (Array.isArray(b.teams) && b.teams.length === 2) {
    state.teams = b.teams.map(x => String(x).trim().slice(0, 32) || "TIM");
  }
  if (Number.isInteger(b.scoreA)) state.scoreA = Math.max(0, Math.min(99, b.scoreA));
  if (Number.isInteger(b.scoreB)) state.scoreB = Math.max(0, Math.min(99, b.scoreB));
  if (Number.isInteger(b.half)) state.half = Math.max(1, Math.min(3, b.half));
  if (typeof b.nextMatch === "string") state.nextMatch = b.nextMatch.slice(0, 60);
  if (Number.isInteger(b.duration) && b.duration >= 60 && b.duration <= 3600) {
    // Jangan reset waktu jika durasi tidak berubah.
    if (b.duration !== state.duration) {
      state.duration = b.duration;
      if (!state.running) state.remaining = b.duration;
    }
  }
  if (typeof b.status === "string" && ["BELUM DIMULAI", "LIVE", "ISTIRAHAT", "SELESAI"].includes(b.status)) {
    state.status = b.status;
    if (b.status !== "LIVE") state.running = false;
  }
  if (b.action === "start") {
    if (state.remaining <= 0) state.remaining = state.duration;
    state.running = true;
    state.status = "LIVE";
  } else if (b.action === "pause") {
    state.running = false;
  } else if (b.action === "reset") {
    state.running = false;
    state.remaining = state.duration;
    state.status = "BELUM DIMULAI";
  } else if (b.action === "break") {
    state.running = false;
    state.status = "ISTIRAHAT";
  } else if (b.action === "finish") {
    state.running = false;
    state.remaining = 0;
    state.status = "SELESAI";
  }
  broadcast();
  res.json(publicState());
});

setInterval(() => {
  if (!state.running) return;
  state.remaining = Math.max(0, state.remaining - 1);
  if (state.remaining === 0) {
    state.running = false;
    state.status = "SELESAI";
  }
  broadcast();
}, 1000);

io.on("connection", socket => socket.emit("state", publicState()));

server.listen(PORT, () => console.log(`PESTA 79 running on port ${PORT}`));
