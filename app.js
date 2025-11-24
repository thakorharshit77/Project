const STORAGE_KEY = "moodcompass_entries";
const MOODS = [
  { v: -2, e: "😢", n: "Very sad" },
  { v: -1, e: "☹️", n: "Sad" },
  { v: 0, e: "😐", n: "Neutral" },
  { v: 1, e: "🙂", n: "Happy" },
  { v: 2, e: "😄", n: "Joyful" }
];
const QUOTES_NEG = [
  "Breathe. You’re doing the best you can.",
  "Storms make trees take deeper roots.",
  "One step at a time.",
  "You are enough, just as you are.",
  "This feeling is temporary."
];
const QUOTES_NEU = [
  "Small progress is still progress.",
  "Stay curious and kind.",
  "Balance brings clarity.",
  "A calm mind sees clearly.",
  "Notice the little good things."
];
const QUOTES_POS = [
  "Let your light stay bright.",
  "Joy grows when shared.",
  "Keep going; you’re on a good path.",
  "Gratitude turns enough into more.",
  "Savor this feeling."
];
const LINKS = {
  calm: { label: "Play calming music", url: "https://www.youtube.com/watch?v=1ZYbU82GVz4" },
  motivate: { label: "Play motivational playlist", url: "https://www.youtube.com/watch?v=Q6x0pMfQv1U&list=PL" }
};

let selectedMood = null;

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persist(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function upsert(date, moodValue, note) {
  const entries = load();
  const idx = entries.findIndex((x) => x.date === date);
  const emoji = MOODS.find((m) => m.v === moodValue)?.e || null;
  const item = { date, mood: moodValue, emoji, note: note?.trim() || "" };
  if (idx >= 0) entries[idx] = item; else entries.push(item);
  entries.sort((a, b) => a.date.localeCompare(b.date));
  persist(entries);
  return item;
}

function get(date) {
  return load().find((x) => x.date === date) || null;
}

function pickQuote(val) {
  const arr = val < 0 ? QUOTES_NEG : val > 0 ? QUOTES_POS : QUOTES_NEU;
  return arr[Math.floor(Math.random() * arr.length)];
}

function playlistFor(val) {
  return val < 0 ? LINKS.calm : val > 0 ? LINKS.motivate : LINKS.calm;
}

function setMessage(text) {
  const el = document.getElementById("message");
  el.textContent = text || "";
}

function renderToday() {
  const today = todayISO();
  const entry = get(today);
  const moodEl = document.getElementById("todayMood");
  const noteEl = document.getElementById("todayNote");
  const quoteEl = document.getElementById("quote");
  const playlistBtn = document.getElementById("playlistBtn");
  const labelEl = document.getElementById("todayLabel");
  labelEl.textContent = new Date().toLocaleDateString();
  if (!entry) {
    moodEl.textContent = "–";
    noteEl.textContent = "";
    quoteEl.textContent = "Choose a mood and optionally add a note.";
    playlistBtn.style.display = "none";
    return;
  }
  moodEl.textContent = entry.emoji || "–";
  noteEl.textContent = entry.note || "";
  const q = pickQuote(entry.mood);
  quoteEl.textContent = q;
  const pl = playlistFor(entry.mood);
  playlistBtn.textContent = pl.label;
  playlistBtn.href = pl.url;
  playlistBtn.style.display = "inline-flex";
}

function renderHistory() {
  const list = document.getElementById("historyList");
  const entries = load();
  list.innerHTML = "";
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  sorted.forEach((x) => {
    const li = document.createElement("li");
    const date = document.createElement("div");
    date.className = "date";
    date.textContent = x.date;
    const emoji = document.createElement("div");
    emoji.className = "emoji";
    emoji.textContent = x.emoji || "";
    const note = document.createElement("div");
    note.className = "note";
    note.textContent = x.note || "";
    li.appendChild(date);
    li.appendChild(emoji);
    li.appendChild(note);
    list.appendChild(li);
  });
}

function renderChart(rangeDays) {
  const canvas = document.getElementById("chart");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const today = new Date();
  const days = [];
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    days.push({ iso, date: d });
  }
  const entries = load();
  const values = days.map((d) => entries.find((e) => e.date === d.iso)?.mood ?? null);
  const pad = { l: 48, r: 12, t: 18, b: 28 };
  const gw = W - pad.l - pad.r;
  const gh = H - pad.t - pad.b;
  ctx.strokeStyle = "#203042";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (gh / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(W - pad.r, y);
    ctx.stroke();
  }
  const scaleY = (v) => {
    const min = -2, max = 2;
    const norm = (v - min) / (max - min);
    return pad.t + gh - norm * gh;
  };
  const step = gw / (days.length - 1 || 1);
  ctx.strokeStyle = "#66c2ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < days.length; i++) {
    const x = pad.l + step * i;
    const val = values[i];
    if (val == null) continue;
    const y = scaleY(val);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < days.length; i++) {
    const x = pad.l + step * i;
    const val = values[i];
    const y = val == null ? null : scaleY(val);
    ctx.fillStyle = val == null ? "#2a3a4f" : val < 0 ? "#ff6666" : val > 0 ? "#66c2ff" : "#c7f36e";
    ctx.beginPath();
    ctx.arc(x, y ?? (pad.t + gh), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#8aa2b8";
  ctx.textAlign = "center";
  ctx.font = "12px Inter, Arial";
  for (let i = 0; i < days.length; i += Math.ceil(days.length / 6)) {
    const x = pad.l + step * i;
    const d = days[i].date;
    ctx.fillText(`${d.getMonth() + 1}/${d.getDate()}`, x, H - 10);
  }
  ctx.textAlign = "right";
  ctx.fillText("+2", pad.l - 6, pad.t + 8);
  ctx.fillText("0", pad.l - 6, pad.t + gh / 2 + 4);
  ctx.fillText("-2", pad.l - 6, pad.t + gh - 4);
}

function attachEvents() {
  document.querySelectorAll(".mood-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedMood = Number(btn.dataset.mood);
      document.querySelectorAll(".mood-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      setMessage(MOODS.find((m) => m.v === selectedMood)?.n || "");
    });
  });
  document.getElementById("saveBtn").addEventListener("click", () => {
    const note = document.getElementById("noteInput").value;
    if (selectedMood == null && !note.trim()) {
      setMessage("Select a mood or write a note.");
      return;
    }
    const item = upsert(todayISO(), selectedMood ?? 0, note);
    setMessage("Saved.");
    document.getElementById("noteInput").value = "";
    document.querySelectorAll(".mood-btn").forEach((b) => b.classList.remove("active"));
    selectedMood = null;
    renderToday();
    renderHistory();
    const activeRange = Number(document.querySelector(".chip.active")?.dataset.range || 30);
    renderChart(activeRange);
  });
  document.getElementById("resetBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    setMessage("Data cleared.");
    renderToday();
    renderHistory();
    const activeRange = Number(document.querySelector(".chip.active")?.dataset.range || 30);
    renderChart(activeRange);
  });
  document.getElementById("exportBtn").addEventListener("click", () => {
    const data = JSON.stringify(load(), null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `moodcompass-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
  document.getElementById("importInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const incoming = JSON.parse(reader.result);
        if (!Array.isArray(incoming)) throw new Error("Invalid format");
        persist(incoming);
        setMessage("Imported.");
        renderToday();
        renderHistory();
        const activeRange = Number(document.querySelector(".chip.active")?.dataset.range || 30);
        renderChart(activeRange);
      } catch {
        setMessage("Import failed.");
      }
    };
    reader.readAsText(file);
  });
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      renderChart(Number(chip.dataset.range));
    });
  });
}

function init() {
  renderToday();
  renderHistory();
  const activeRange = Number(document.querySelector(".chip.active")?.dataset.range || 30);
  renderChart(activeRange);
  attachEvents();
}

document.addEventListener("DOMContentLoaded", init);