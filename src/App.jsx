import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { supabase } from "./supabaseClient";

/* ============================================================
   OUR MOVIES — a private two-person watch diary
   Design: "ticket stub" cinema motif, dark aubergine palette,
   Fraunces display / Inter body / JetBrains Mono data.
   ============================================================ */

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
`;

const TOKENS = {
  bg: "#120D17",
  bg2: "#1A1220",
  surface: "rgba(255,255,255,0.045)",
  surfaceHi: "rgba(255,255,255,0.08)",
  border: "rgba(255,255,255,0.09)",
  rose: "#FF6FA5",
  violet: "#9B6BFF",
  gold: "#F2C572",
  text: "#F4EEF8",
  muted: "#A899BB",
  faint: "#6E6280",
};

const USERS_DEFAULT = {
  tima: { key: "tima", name: "Тима", login: "forevermybeuaty", password: "123123", color: TOKENS.violet, genreDefault: "Фантастика" },
  asya: { key: "asya", name: "Ася", login: "asyachinnova", password: "123123", color: TOKENS.rose, genreDefault: "Драма" },
};

const GENRES = ["Фантастика","Драма","Комедия","Триллер","Ужасы","Мелодрама","Боевик","Мультфильм","Криминал","Документальный","Фэнтези","Детектив"];

const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------------- storage helpers (Supabase-backed) ---------------- */
async function storageGet(key) {
  try {
    const { data, error } = await supabase.from("app_storage").select("value").eq("key", key).maybeSingle();
    if (error || !data) return null;
    return data.value;
  } catch (e) {
    return null;
  }
}
async function storageSet(key, value) {
  try {
    await supabase.from("app_storage").upsert({ key, value, updated_at: new Date().toISOString() });
  } catch (e) {}
}

/* ---------------- icon set (custom, no emoji) ---------------- */
const Icon = ({ name, size = 18, ...p }) => {
  const s = { width: size, height: size, ...p.style };
  const common = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", style: s, ...p };
  switch (name) {
    case "home": return <svg {...common}><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5a1 1 0 0 0 1 1H9a1 1 0 0 0 1-1V15a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4.5a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1V10"/></svg>;
    case "film": return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M8 4v16M16 4v16"/></svg>;
    case "bookmark": return <svg {...common}><path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4-7 4V4.5a1 1 0 0 1 1-1Z"/></svg>;
    case "chart": return <svg {...common}><path d="M4 20V10M11 20V4M18 20v-7"/><path d="M2.5 20.5h19"/></svg>;
    case "user": return <svg {...common}><circle cx="12" cy="8.3" r="3.6"/><path d="M4.5 20c1.2-4 4-5.8 7.5-5.8s6.3 1.8 7.5 5.8"/></svg>;
    case "search": return <svg {...common}><circle cx="10.8" cy="10.8" r="6.3"/><path d="m20 20-4.3-4.3"/></svg>;
    case "plus": return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>;
    case "x": return <svg {...common}><path d="m5 5 14 14M19 5 5 19"/></svg>;
    case "heart": return <svg {...common} fill={p.filled ? "currentColor" : "none"}><path d="M12 20.2s-7.6-4.7-10-9.3C.4 7.7 2 4.3 5.4 3.6c2-.4 3.9.4 5 2.1a1 1 0 0 0 1.7 0c1.1-1.7 3-2.5 5-2.1 3.4.7 5 4.1 3.4 7.3-2.4 4.6-10 9.3-10 9.3Z"/></svg>;
    case "star": return <svg {...common} fill={p.filled ? "currentColor" : "none"}><path d="m12 3.5 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8Z"/></svg>;
    case "dice": return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.3" cy="8.3" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.7" cy="8.3" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.3" cy="15.7" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.7" cy="15.7" r="1.1" fill="currentColor" stroke="none"/></svg>;
    case "calendar": return <svg {...common}><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>;
    case "flame": return <svg {...common}><path d="M12 21.5c4 0 6.8-2.7 6.8-6.4 0-3.1-1.9-4.9-3-6.7-.3 1.6-1.2 2.6-2 2.1.5-2.6-.4-5.1-2.6-6.8-.5 2.9-2 4.5-3.6 6.3-1.7 1.9-2.4 3.4-2.4 5.1 0 3.7 2.8 6.4 6.8 6.4Z"/></svg>;
    case "chevronLeft": return <svg {...common}><path d="M15 5 8 12l7 7"/></svg>;
    case "chevronRight": return <svg {...common}><path d="m9 5 7 7-7 7"/></svg>;
    case "edit": return <svg {...common}><path d="M4 20h4.2L19.6 8.6a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8V20Z"/><path d="m14.5 5.5 4 4"/></svg>;
    case "trash": return <svg {...common}><path d="M5 7h14M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2M7 7l1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13"/></svg>;
    case "clock": return <svg {...common}><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>;
    case "check": return <svg {...common}><path d="m4.5 12.5 5 5 10-11"/></svg>;
    case "ticket": return <svg {...common}><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5v1.7a1.8 1.8 0 0 0 0 3.6v1.7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5v-1.7a1.8 1.8 0 0 0 0-3.6Z"/><path d="M14 7v10" strokeDasharray="2.2 2.2"/></svg>;
    case "logout": return <svg {...common}><path d="M9 20H5.5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5.5 4H9M16 16.5 21 12l-5-4.5M21 12H9"/></svg>;
    case "eye": return <svg {...common}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/></svg>;
    case "sliders": return <svg {...common}><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h13M21 18h-2"/><circle cx="15" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>;
    case "reel": return <svg {...common}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.3"/><circle cx="12" cy="6.3" r="1.4"/><circle cx="12" cy="17.7" r="1.4"/><circle cx="6.3" cy="12" r="1.4"/><circle cx="17.7" cy="12" r="1.4"/></svg>;
    default: return null;
  }
};

/* ---------------- poster fallback (generated ticket-art) ---------------- */
const PALETTES = [
  ["#3A2350","#7A3F72"], ["#22304F","#3E6C8C"], ["#4A2438","#8B3B57"],
  ["#243B2E","#3F7A5C"], ["#463420","#8C6A32"], ["#2C2340","#5C3E8C"],
];
function paletteFor(str) {
  let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return PALETTES[h % PALETTES.length];
}
function GeneratedPoster({ title, type }) {
  const [c1, c2] = paletteFor(title || "film");
  const gid = "g" + (title || "x").replace(/\W/g, "").slice(0, 8) + Math.round(Math.random()*1);
  return (
    <svg viewBox="0 0 200 300" style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
      <rect width="200" height="300" fill={`url(#${gid})`} />
      <circle cx="170" cy="30" r="55" fill="#ffffff" opacity="0.05" />
      <circle cx="20" cy="270" r="70" fill="#000000" opacity="0.15" />
      <g opacity="0.5" stroke="#fff" strokeWidth="1.4" fill="none">
        <circle cx="100" cy="150" r="34" />
        <circle cx="100" cy="150" r="7" />
        <circle cx="100" cy="122" r="4" /><circle cx="100" cy="178" r="4" />
        <circle cx="77" cy="150" r="4" /><circle cx="123" cy="150" r="4" />
      </g>
      <text x="100" y="245" textAnchor="middle" fill="#fff" opacity="0.85" fontFamily="Fraunces, serif" fontSize="15" fontWeight="600">
        {(title || "?").length > 16 ? (title || "").slice(0, 15) + "…" : title}
      </text>
      <text x="100" y="262" textAnchor="middle" fill="#fff" opacity="0.55" fontFamily="Inter, sans-serif" fontSize="9" letterSpacing="2">
        {type === "series" ? "СЕРИАЛ" : "ФИЛЬМ"}
      </text>
    </svg>
  );
}
function Poster({ movie, className }) {
  const [err, setErr] = useState(false);
  if (movie.poster && !err) {
    return <img src={movie.poster} alt={movie.title} className={className} onError={() => setErr(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  }
  return <div className={className} style={{ width: "100%", height: "100%" }}><GeneratedPoster title={movie.title} type={movie.type} /></div>;
}

/* ---------------- seed data ---------------- */
function seedEntries() {
  const now = Date.now();
  const day = 86400000;
  return [
    { id: uid(), title: "Interstellar", type: "movie", year: 2014, genres: ["Фантастика","Драма"], duration: 169, poster: "", status: "watched", watchDate: fmtDate(now - day*1), ratingTima: 9, ratingAsya: 10, comment: "Плакали оба на моменте с посланиями. Пересмотреть обязательно.", addedBy: "tima", createdAt: now - day*1 },
    { id: uid(), title: "Прошлые жизни", type: "movie", year: 2023, genres: ["Драма","Мелодрама"], duration: 106, poster: "", status: "watched", watchDate: fmtDate(now - day*6), ratingTima: 8, ratingAsya: 9, comment: "Тихий и очень честный фильм про то, что могло бы быть.", addedBy: "asya", createdAt: now - day*6 },
    { id: uid(), title: "Одержимость", type: "movie", year: 2014, genres: ["Драма"], duration: 107, poster: "", status: "watched", watchDate: fmtDate(now - day*14), ratingTima: 10, ratingAsya: 8, comment: "", addedBy: "tima", createdAt: now - day*14 },
    { id: uid(), title: "Настоящий детектив", type: "series", year: 2014, genres: ["Детектив","Триллер"], duration: 55, poster: "", status: "watched", watchDate: fmtDate(now - day*21), ratingTima: 9, ratingAsya: 9, comment: "Первый сезон — совершенство.", addedBy: "asya", createdAt: now - day*21 },
    { id: uid(), title: "Дюна: Часть вторая", type: "movie", year: 2024, genres: ["Фантастика","Боевик"], duration: 166, poster: "", status: "wishlist", genresPick: "", addedBy: "tima", createdAt: now - day*2 },
    { id: uid(), title: "Всё везде и сразу", type: "movie", year: 2022, genres: ["Фантастика","Комедия"], duration: 139, poster: "", status: "wishlist", addedBy: "asya", createdAt: now - day*3 },
    { id: uid(), title: "Хрупкое равновесие", type: "series", year: 2023, genres: ["Драма"], duration: 45, poster: "", status: "wishlist", addedBy: "asya", createdAt: now - day*1 },
  ];
}
function fmtDate(ts) {
  const d = new Date(ts);
  return d.toISOString().slice(0, 10);
}
function fmtDateRu(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"];
  return `${d} ${months[m - 1]} ${y}`;
}

/* ============================================================
   APP
   ============================================================ */
export default function OurMovies() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState(null); // 'tima' | 'asya'
  const [users, setUsers] = useState(USERS_DEFAULT);
  const [entries, setEntries] = useState([]);
  const [page, setPage] = useState("home");
  const [toasts, setToasts] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editEntry, setEditEntry] = useState(null);
  const [detailId, setDetailId] = useState(null);

  useEffect(() => {
    (async () => {
      const [savedEntries, savedUsers] = await Promise.all([
        storageGet("entries"),
        storageGet("users"),
      ]);
      if (savedEntries) setEntries(savedEntries);
      else { const seed = seedEntries(); setEntries(seed); storageSet("entries", seed); }
      if (savedUsers) setUsers(savedUsers);
      else storageSet("users", USERS_DEFAULT);
      setBooting(false);
    })();
  }, []);

  const persistEntries = useCallback((next) => {
    setEntries(next);
    storageSet("entries", next);
  }, []);
  const persistUsers = useCallback((next) => {
    setUsers(next);
    storageSet("users", next);
  }, []);

  const pushToast = useCallback((text, icon = "check") => {
    const id = uid();
    setToasts((t) => [...t, { id, text, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const addOrUpdate = (entry) => {
    setEntries((prev) => {
      const exists = prev.some((e) => e.id === entry.id);
      const next = exists ? prev.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...prev];
      storageSet("entries", next);
      return next;
    });
  };
  const removeEntry = (id) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      storageSet("entries", next);
      return next;
    });
    pushToast("Запись удалена", "trash");
  };

  if (booting) return <BootScreen />;
  if (!session) return <LoginScreen users={users} onLogin={setSession} onChangeLogin={(u) => persistUsers(u)} />;

  const me = users[session];
  const partnerKey = session === "tima" ? "asya" : "tima";
  const partner = users[partnerKey];

  return (
    <div style={{
      "--bg": TOKENS.bg, "--bg2": TOKENS.bg2, "--surface": TOKENS.surface, "--surfaceHi": TOKENS.surfaceHi,
      "--border": TOKENS.border, "--rose": TOKENS.rose, "--violet": TOKENS.violet, "--gold": TOKENS.gold,
      "--text": TOKENS.text, "--muted": TOKENS.muted, "--faint": TOKENS.faint,
      fontFamily: "'Inter', sans-serif", background: `radial-gradient(1200px 700px at 15% -10%, #2A1B3D 0%, transparent 55%), radial-gradient(1000px 700px at 110% 10%, #3B1E33 0%, transparent 50%), var(--bg)`,
      minHeight: "100vh", color: "var(--text)", position: "relative", paddingBottom: 96,
    }}>
      <style>{`
        ${FONTS}
        * { box-sizing: border-box; }
        ::selection { background: ${TOKENS.violet}55; }
        .om-scrollx::-webkit-scrollbar { height: 6px; }
        .om-scrollx::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 10px; }
        button { font-family: inherit; cursor: pointer; }
        input, textarea, select { font-family: inherit; }
        .om-card { transition: transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s, border-color .35s; }
        .om-card:hover { transform: translateY(-4px); border-color: rgba(255,255,255,0.22) !important; }
        .om-fade-in { animation: omFadeIn .5s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes omFadeIn { from { opacity:0; transform: translateY(10px);} to {opacity:1; transform:none;} }
        @media (prefers-reduced-motion: reduce) { .om-card, .om-fade-in { animation: none !important; transition: none !important; } }
        .om-nav-btn:focus-visible, .om-btn:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid ${TOKENS.rose}; outline-offset: 2px; }
      `}</style>

      <TopBar me={me} onLogout={() => setSession(null)} page={page} setPage={setPage} onAdd={() => { setEditEntry(null); setAddOpen(true); }} />

      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "0 20px" }}>
        {page === "home" && (
          <HomePage me={me} partner={partner} entries={entries} setPage={setPage}
            openDetail={setDetailId} openAdd={() => { setEditEntry(null); setAddOpen(true); }} pushToast={pushToast} />
        )}
        {page === "movies" && (
          <MoviesPage entries={entries} status="watched" openDetail={setDetailId} openAdd={() => { setEditEntry(null); setAddOpen(true); }} />
        )}
        {page === "wishlist" && (
          <MoviesPage entries={entries} status="wishlist" openDetail={setDetailId} openAdd={() => { setEditEntry(null); setAddOpen(true); }} />
        )}
        {page === "stats" && <StatsPage entries={entries} users={users} />}
        {page === "profile" && <ProfilePage me={me} partner={partner} entries={entries} users={users} onSaveUser={persistUsers} pushToast={pushToast} />}
      </main>

      <BottomNav page={page} setPage={setPage} onAdd={() => { setEditEntry(null); setAddOpen(true); }} />

      {addOpen && (
        <AddEditModal
          me={me}
          initial={editEntry}
          onClose={() => setAddOpen(false)}
          onSave={(entry) => { addOrUpdate(entry); setAddOpen(false); pushToast(editEntry ? "Изменения сохранены" : "Фильм добавлен", "check"); }}
        />
      )}

      {detailId && (
        <DetailModal
          entry={entries.find((e) => e.id === detailId)}
          users={users} me={me}
          onClose={() => setDetailId(null)}
          onEdit={(e) => { setDetailId(null); setEditEntry(e); setAddOpen(true); }}
          onDelete={(id) => { removeEntry(id); setDetailId(null); }}
          onRate={(entry) => addOrUpdate(entry)}
        />
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}

/* ---------------- boot ---------------- */
function BootScreen() {
  return (
    <div style={{ minHeight: "100vh", background: TOKENS.bg, display: "flex", alignItems: "center", justifyContent: "center", color: TOKENS.muted, fontFamily: "Inter, sans-serif" }}>
      <style>{FONTS}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 16, height: 16, border: `2px solid ${TOKENS.faint}`, borderTopColor: TOKENS.rose, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        открываем архив…
      </div>
    </div>
  );
}

/* ---------------- login ---------------- */
function LoginScreen({ users, onLogin, onChangeLogin }) {
  const [login, setLogin] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [editingLogin, setEditingLogin] = useState(false);
  const [newLogin, setNewLogin] = useState("");

  const submit = () => {
    const found = Object.values(users).find((u) => u.login.toLowerCase() === login.trim().toLowerCase());
    if (found && found.password === pass) {
      setError("");
      onLogin(found.key);
    } else {
      setError("Неверный логин или пароль");
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      background: `radial-gradient(900px 600px at 20% 10%, #2E1D42 0%, transparent 55%), radial-gradient(800px 600px at 90% 90%, #3A1F30 0%, transparent 50%), ${TOKENS.bg}`,
      color: TOKENS.text, fontFamily: "'Inter', sans-serif",
    }}>
      <style>{FONTS}</style>
      <div style={{ width: "100%", maxWidth: 380 }} className="om-fade-in">
        <div style={{ textAlign: "center", marginBottom: 30 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: TOKENS.rose, marginBottom: 14 }}>
            <Icon name="ticket" size={26} />
          </div>
          <div style={{ fontFamily: "Fraunces, serif", fontSize: 30, fontWeight: 600, letterSpacing: -0.5 }}>Наши фильмы</div>
          <div style={{ color: TOKENS.muted, fontSize: 13.5, marginTop: 6 }}>Билет только на двоих</div>
        </div>

        <div style={{
          background: TOKENS.surface, border: `1px solid ${TOKENS.border}`, borderRadius: 20, padding: 26,
          backdropFilter: "blur(20px)",
        }}>
          <Field label="Логин">
            <input value={login} onChange={(e) => setLogin(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
              placeholder="логин" style={inputStyle} autoComplete="username" />
          </Field>
          <Field label="Пароль">
            <input value={pass} onChange={(e) => setPass(e.target.value)} type="password"
              onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
              placeholder="••••••" style={inputStyle} autoComplete="current-password" />
          </Field>
          {error && <div style={{ color: TOKENS.rose, fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <button type="button" onClick={submit} className="om-btn" style={{
            width: "100%", padding: "13px 0", borderRadius: 12, border: "none", fontWeight: 600, fontSize: 14.5,
            color: "#160C1E", background: `linear-gradient(120deg, ${TOKENS.gold}, ${TOKENS.rose})`, marginTop: 4,
            position: "relative", zIndex: 5,
          }}>Войти</button>
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 18, fontSize: 12.5, color: TOKENS.faint }}>
          {Object.values(users).map((u) => (
            <button key={u.key} type="button" onClick={() => { setLogin(u.login); setPass(u.password); setError(""); }}
              style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: TOKENS.faint, fontSize: 12.5, padding: 4 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: u.color, display: "inline-block" }} />
              {u.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, color: TOKENS.muted, marginBottom: 6, letterSpacing: 0.3 }}>{label}</div>
      {children}
    </div>
  );
}
const inputStyle = {
  width: "100%", padding: "11px 13px", borderRadius: 10, border: `1px solid ${TOKENS.border}`,
  background: "rgba(255,255,255,0.04)", color: TOKENS.text, fontSize: 14.5, outline: "none",
};

/* ---------------- top bar ---------------- */
function TopBar({ me, onLogout, page, setPage, onAdd }) {
  return (
    <header style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "18px 20px", maxWidth: 1180, margin: "0 auto",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, color: TOKENS.text, cursor: "pointer" }} onClick={() => setPage("home")}>
        <Icon name="ticket" size={20} style={{ color: TOKENS.rose }} />
        <span style={{ fontFamily: "Fraunces, serif", fontSize: 19, fontWeight: 600, letterSpacing: -0.3 }}>Наши фильмы</span>
      </div>

      <nav className="om-desktop-nav" style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.04)", border: `1px solid ${TOKENS.border}`, borderRadius: 14, padding: 4 }}>
        {NAV_ITEMS.map((it) => (
          <button key={it.key} onClick={() => setPage(it.key)} className="om-nav-btn" style={{
            border: "none", background: page === it.key ? "rgba(255,255,255,0.09)" : "transparent",
            color: page === it.key ? TOKENS.text : TOKENS.muted, borderRadius: 10, padding: "8px 14px",
            fontSize: 13.5, fontWeight: 500, display: "flex", alignItems: "center", gap: 7, transition: "all .2s",
          }}>
            <Icon name={it.icon} size={15} /> {it.label}
          </button>
        ))}
      </nav>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={onAdd} className="om-btn" style={{
          display: "flex", alignItems: "center", gap: 6, border: "none", borderRadius: 11, padding: "9px 15px",
          background: `linear-gradient(120deg, ${TOKENS.violet}, ${TOKENS.rose})`, color: "#fff", fontSize: 13.5, fontWeight: 600,
        }}>
          <Icon name="plus" size={15} /> <span className="om-add-label">Добавить</span>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 6 }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
            background: `linear-gradient(135deg, ${me.color}, transparent)`, border: `1px solid ${TOKENS.border}`, fontSize: 12.5, fontWeight: 700,
          }}>{me.name[0]}</div>
          <button onClick={onLogout} title="Выйти" style={{ background: "none", border: "none", color: TOKENS.faint, display: "flex" }}>
            <Icon name="logout" size={17} />
          </button>
        </div>
      </div>
      <style>{`
        @media (max-width: 860px) { .om-desktop-nav { display:none !important; } .om-add-label { display:none; } }
      `}</style>
    </header>
  );
}
const NAV_ITEMS = [
  { key: "home", label: "Главная", icon: "home" },
  { key: "movies", label: "Фильмы", icon: "film" },
  { key: "wishlist", label: "Хотим посмотреть", icon: "bookmark" },
  { key: "stats", label: "Статистика", icon: "chart" },
  { key: "profile", label: "Профиль", icon: "user" },
];

function BottomNav({ page, setPage, onAdd }) {
  return (
    <nav className="om-bottom-nav" style={{
      display: "none", position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 40,
      background: "rgba(18,13,23,0.85)", backdropFilter: "blur(18px)", borderTop: `1px solid ${TOKENS.border}`,
      padding: "8px 6px calc(8px + env(safe-area-inset-bottom))",
    }}>
      <div style={{ display: "flex", justifyContent: "space-around" }}>
        {NAV_ITEMS.map((it) => (
          <button key={it.key} onClick={() => setPage(it.key)} style={{
            background: "none", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            color: page === it.key ? TOKENS.rose : TOKENS.faint, fontSize: 10.5, padding: "4px 6px",
          }}>
            <Icon name={it.icon} size={19} />
            {it.label === "Хотим посмотреть" ? "Хотим" : it.label}
          </button>
        ))}
      </div>
      <style>{`@media (max-width: 860px) { .om-bottom-nav { display:block !important; } }`}</style>
    </nav>
  );
}

/* ---------------- toasts ---------------- */
function ToastStack({ toasts }) {
  return (
    <div style={{ position: "fixed", top: 18, right: 18, zIndex: 100, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map((t) => (
        <div key={t.id} className="om-fade-in" style={{
          display: "flex", alignItems: "center", gap: 8, background: "rgba(26,18,32,0.95)", border: `1px solid ${TOKENS.border}`,
          padding: "10px 14px", borderRadius: 12, fontSize: 13, color: TOKENS.text, boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
        }}>
          <Icon name={t.icon} size={15} style={{ color: TOKENS.gold }} /> {t.text}
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   HOME
   ============================================================ */
function HomePage({ me, partner, entries, setPage, openDetail, openAdd, pushToast }) {
  const watched = entries.filter((e) => e.status === "watched");
  const wishlist = entries.filter((e) => e.status === "wishlist");
  const movies = watched.filter((e) => e.type === "movie");
  const series = watched.filter((e) => e.type === "series");
  const totalMinutes = watched.reduce((s, e) => s + (e.duration || 0), 0);
  const hours = Math.round(totalMinutes / 60);
  const avgAll = avgRating(watched);
  const recent = [...watched].sort((a, b) => (b.watchDate || "").localeCompare(a.watchDate || "")).slice(0, 8);
  const favorites = [...watched].filter((e) => avgOf(e) >= 9).sort((a, b) => avgOf(b) - avgOf(a)).slice(0, 6);
  const streak = computeStreak(watched);

  const pickRandom = () => {
    if (wishlist.length === 0) { pushToast("Список пуст — сначала добавьте что-то", "x"); return; }
    const pick = wishlist[Math.floor(Math.random() * wishlist.length)];
    openDetail(pick.id);
  };

  return (
    <div className="om-fade-in" style={{ paddingTop: 6 }}>
      {/* HERO TICKET */}
      <section style={{
        position: "relative", borderRadius: 26, overflow: "hidden", border: `1px solid ${TOKENS.border}`,
        background: `linear-gradient(120deg, rgba(155,107,255,0.14), rgba(255,111,165,0.10)), ${TOKENS.surface}`,
        padding: "34px 30px", marginBottom: 26, backdropFilter: "blur(10px)",
      }}>
        <Sprockets />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ fontSize: 12.5, letterSpacing: 3, color: TOKENS.gold, marginBottom: 10, fontFamily: "'JetBrains Mono', monospace" }}>
              БИЛЕТ · МЕСТА {me.name.toUpperCase()} + {partner.name.toUpperCase()}
            </div>
            <h1 style={{ fontFamily: "Fraunces, serif", fontSize: "clamp(30px,4.5vw,46px)", fontWeight: 600, margin: 0, letterSpacing: -1, display: "flex", alignItems: "center", gap: 12 }}>
              Наши фильмы <Icon name="heart" filled size={30} style={{ color: TOKENS.rose }} />
            </h1>
            <p style={{ color: TOKENS.muted, marginTop: 10, maxWidth: 460, fontSize: 15, lineHeight: 1.5 }}>
              Личный дневник совместных просмотров — что уже видели, что оценили, что бережём на потом.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={pickRandom} className="om-btn" style={{
              display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", borderRadius: 13,
              border: `1px solid ${TOKENS.border}`, background: "rgba(255,255,255,0.05)", color: TOKENS.text, fontSize: 13.5, fontWeight: 500,
            }}><Icon name="dice" size={16} style={{ color: TOKENS.gold }} /> Что посмотреть сегодня?</button>
            <button onClick={openAdd} className="om-btn" style={{
              display: "flex", alignItems: "center", gap: 8, padding: "12px 18px", borderRadius: 13, border: "none",
              background: `linear-gradient(120deg, ${TOKENS.violet}, ${TOKENS.rose})`, color: "#fff", fontSize: 13.5, fontWeight: 600,
            }}><Icon name="plus" size={16} /> Добавить фильм</button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 14, marginTop: 30, paddingTop: 22, borderTop: `1px dashed ${TOKENS.border}` }}>
          <Stat label="фильмов" value={movies.length} icon="film" />
          <Stat label="сериалов" value={series.length} icon="reel" />
          <Stat label="часов вместе" value={hours} icon="clock" />
          <Stat label="средняя оценка" value={avgAll ? avgAll.toFixed(1) : "—"} icon="star" />
          <Stat label="серия просмотров" value={streak} icon="flame" suffix=" дн." />
        </div>
      </section>

      {recent.length > 0 && (
        <SectionRow title="Недавно посмотрели" onSeeAll={() => setPage("movies")}>
          <FilmStrip items={recent} onOpen={openDetail} />
        </SectionRow>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 22, marginTop: 8 }} className="om-two-col">
        <BlockCard title="Хотим посмотреть" icon="bookmark" onSeeAll={() => setPage("wishlist")}>
          {wishlist.length === 0 ? (
            <EmptyState text="Пока пусто — самое время помечтать вместе." icon="bookmark" />
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 12 }}>
              {wishlist.slice(0, 6).map((e) => <PosterCard key={e.id} entry={e} onOpen={openDetail} compact />)}
            </div>
          )}
        </BlockCard>

        <BlockCard title="Наши любимые" icon="heart" onSeeAll={() => setPage("movies")}>
          {favorites.length === 0 ? (
            <EmptyState text="Поставьте пару высоких оценок — и тут появятся фавориты." icon="heart" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {favorites.map((e) => <FavoriteRow key={e.id} entry={e} onOpen={openDetail} />)}
            </div>
          )}
        </BlockCard>
      </div>

      <BlockCard title="Лента совместных просмотров" icon="calendar" style={{ marginTop: 22 }}>
        {watched.length === 0 ? (
          <EmptyState text="Как только посмотрите первый фильм — здесь появится запись." icon="calendar" />
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[...watched].sort((a, b) => (b.watchDate || "").localeCompare(a.watchDate || "")).slice(0, 8).map((e, i) => (
              <FeedRow key={e.id} entry={e} onOpen={openDetail} last={i === Math.min(watched.length, 8) - 1} />
            ))}
          </div>
        )}
      </BlockCard>

      <style>{`@media (max-width: 780px) { .om-two-col { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

function Sprockets() {
  const holes = new Array(14).fill(0);
  const row = (top) => (
    <div style={{ position: "absolute", left: 0, right: 0, [top ? "top" : "bottom"]: 8, display: "flex", justifyContent: "space-between", padding: "0 16px", pointerEvents: "none" }}>
      {holes.map((_, i) => <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "rgba(0,0,0,0.35)" }} />)}
    </div>
  );
  return <>{row(true)}{row(false)}</>;
}

function Stat({ label, value, icon, suffix = "" }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: TOKENS.faint, fontSize: 11.5, marginBottom: 5, letterSpacing: 0.5 }}>
        <Icon name={icon} size={13} /> {label}
      </div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 24, fontWeight: 600 }}>{value}{suffix}</div>
    </div>
  );
}

function SectionRow({ title, onSeeAll, children }) {
  return (
    <section style={{ marginBottom: 26 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <h2 style={{ fontFamily: "Fraunces, serif", fontSize: 20, fontWeight: 600, margin: 0 }}>{title}</h2>
        {onSeeAll && <button onClick={onSeeAll} style={{ background: "none", border: "none", color: TOKENS.muted, fontSize: 12.5, display: "flex", alignItems: "center", gap: 4 }}>все <Icon name="chevronRight" size={13} /></button>}
      </div>
      {children}
    </section>
  );
}

function FilmStrip({ items, onOpen }) {
  const ref = useRef(null);
  return (
    <div style={{ position: "relative" }}>
      <div ref={ref} className="om-scrollx" style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 6 }}>
        {items.map((e) => (
          <div key={e.id} style={{ flex: "0 0 150px" }}>
            <PosterCard entry={e} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PosterCard({ entry, onOpen, compact }) {
  const avg = avgOf(entry);
  return (
    <div className="om-card" onClick={() => onOpen(entry.id)} style={{ cursor: "pointer" }}>
      <div style={{ borderRadius: 14, overflow: "hidden", border: `1px solid ${TOKENS.border}`, aspectRatio: "2/3", position: "relative", background: TOKENS.bg2 }}>
        <Poster movie={entry} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.75), transparent 45%)" }} />
        {avg && (
          <div style={{ position: "absolute", top: 8, left: 8, display: "flex", alignItems: "center", gap: 3, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", padding: "3px 7px", borderRadius: 8, fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>
            <Icon name="star" size={11} filled style={{ color: TOKENS.gold }} /> {avg.toFixed(1)}
          </div>
        )}
        <div style={{ position: "absolute", bottom: 8, left: 8, right: 8, fontSize: 12.5, fontWeight: 600, lineHeight: 1.25 }}>{entry.title}</div>
      </div>
      {!compact && <div style={{ fontSize: 11, color: TOKENS.faint, marginTop: 6 }}>{entry.year} · {entry.watchDate ? fmtDateRu(entry.watchDate) : "в списке"}</div>}
    </div>
  );
}

function FavoriteRow({ entry, onOpen }) {
  const avg = avgOf(entry);
  return (
    <div onClick={() => onOpen(entry.id)} style={{ display: "flex", gap: 12, alignItems: "center", cursor: "pointer", padding: 6, borderRadius: 12, transition: "background .2s" }}
      onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.04)"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
      <div style={{ width: 46, height: 64, borderRadius: 8, overflow: "hidden", flexShrink: 0, border: `1px solid ${TOKENS.border}` }}><Poster movie={entry} /></div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entry.title}</div>
        <div style={{ fontSize: 11.5, color: TOKENS.muted, marginTop: 3, display: "flex", alignItems: "center", gap: 5 }}>
          <Icon name="heart" filled size={11} style={{ color: TOKENS.rose }} /> {avg ? avg.toFixed(1) : "—"}/10
        </div>
      </div>
    </div>
  );
}

function FeedRow({ entry, onOpen, last }) {
  const avg = avgOf(entry);
  return (
    <div onClick={() => onOpen(entry.id)} style={{
      display: "flex", gap: 12, alignItems: "center", padding: "12px 4px", cursor: "pointer",
      borderBottom: last ? "none" : `1px dashed ${TOKENS.border}`,
    }}>
      <div style={{ width: 3, height: 3, borderRadius: "50%", background: TOKENS.faint, flexShrink: 0 }} />
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, color: TOKENS.faint, width: 66, flexShrink: 0 }}>{fmtDateRu(entry.watchDate)}</div>
      <div style={{ fontSize: 13.5, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        посмотрели «<b>{entry.title}</b>»
      </div>
      {avg && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: TOKENS.gold, flexShrink: 0 }}><Icon name="star" filled size={12} /> {avg.toFixed(1)}/10</div>}
    </div>
  );
}

function BlockCard({ title, icon, onSeeAll, children, style }) {
  return (
    <div style={{ background: TOKENS.surface, border: `1px solid ${TOKENS.border}`, borderRadius: 20, padding: 22, backdropFilter: "blur(10px)", ...style }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "Fraunces, serif", fontSize: 17.5, fontWeight: 600 }}>
          <Icon name={icon} size={16} style={{ color: TOKENS.rose }} /> {title}
        </div>
        {onSeeAll && <button onClick={onSeeAll} style={{ background: "none", border: "none", color: TOKENS.muted, fontSize: 12, display: "flex", alignItems: "center", gap: 3 }}>все <Icon name="chevronRight" size={12} /></button>}
      </div>
      {children}
    </div>
  );
}

function EmptyState({ text, icon }) {
  return (
    <div style={{ textAlign: "center", padding: "26px 10px", color: TOKENS.faint }}>
      <Icon name={icon} size={26} style={{ marginBottom: 10, opacity: 0.6 }} />
      <div style={{ fontSize: 13, maxWidth: 260, margin: "0 auto", lineHeight: 1.5 }}>{text}</div>
    </div>
  );
}

/* ============================================================
   MOVIES / WISHLIST LIST PAGE
   ============================================================ */
function MoviesPage({ entries, status, openDetail, openAdd }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState(status === "watched" ? "date" : "added");
  const [favOnly, setFavOnly] = useState(false);

  const base = entries.filter((e) => e.status === status);
  let list = base.filter((e) => {
    if (q && !e.title.toLowerCase().includes(q.toLowerCase())) return false;
    if (type !== "all" && e.type !== type) return false;
    if (genre !== "all" && !(e.genres || []).includes(genre)) return false;
    if (favOnly && avgOf(e) < 9) return false;
    return true;
  });
  list = [...list].sort((a, b) => {
    if (sort === "date") return (b.watchDate || "").localeCompare(a.watchDate || "");
    if (sort === "rating") return avgOf(b) - avgOf(a);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  return (
    <div className="om-fade-in" style={{ paddingTop: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, marginBottom: 20 }}>
        <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 28, fontWeight: 600, margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name={status === "watched" ? "film" : "bookmark"} size={22} style={{ color: TOKENS.rose }} />
          {status === "watched" ? "Фильмы и сериалы" : "Хотим посмотреть"}
        </h1>
        <button onClick={openAdd} className="om-btn" style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 15px", borderRadius: 11, border: "none", background: `linear-gradient(120deg, ${TOKENS.violet}, ${TOKENS.rose})`, color: "#fff", fontSize: 13, fontWeight: 600 }}>
          <Icon name="plus" size={15} /> Добавить
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Icon name="search" size={15} style={{ position: "absolute", left: 12, top: 12, color: TOKENS.faint }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию…" style={{ ...inputStyle, paddingLeft: 36 }} />
        </div>
        <select value={type} onChange={(e) => setType(e.target.value)} style={selectStyle}>
          <option value="all">Все типы</option><option value="movie">Фильмы</option><option value="series">Сериалы</option>
        </select>
        <select value={genre} onChange={(e) => setGenre(e.target.value)} style={selectStyle}>
          <option value="all">Все жанры</option>{GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} style={selectStyle}>
          {status === "watched" && <option value="date">По дате просмотра</option>}
          <option value="rating">По оценке</option>
          <option value="added">По добавлению</option>
        </select>
        <button onClick={() => setFavOnly((v) => !v)} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "10px 13px", borderRadius: 10,
          border: `1px solid ${favOnly ? TOKENS.rose : TOKENS.border}`, background: favOnly ? "rgba(255,111,165,0.12)" : "rgba(255,255,255,0.03)",
          color: favOnly ? TOKENS.rose : TOKENS.muted, fontSize: 13,
        }}><Icon name="heart" filled={favOnly} size={14} /> Любимые</button>
      </div>

      {list.length === 0 ? (
        <div style={{ padding: "60px 0" }}>
          <EmptyState icon={status === "watched" ? "film" : "bookmark"} text={q || type !== "all" || genre !== "all" ? "Ничего не нашлось — попробуйте другой запрос." : status === "watched" ? "Пока не отметили ни одного просмотра. Начните дневник прямо сейчас." : "Список желаний пуст. Добавьте то, что хотите посмотреть вдвоём."} />
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 16 }}>
          {list.map((e) => <PosterCard key={e.id} entry={e} onOpen={openDetail} />)}
        </div>
      )}
    </div>
  );
}
const selectStyle = { ...inputStyle, width: "auto", paddingRight: 30, appearance: "auto" };

/* ============================================================
   STATS PAGE
   ============================================================ */
function StatsPage({ entries, users }) {
  const watched = entries.filter((e) => e.status === "watched");
  const totalMinutes = watched.reduce((s, e) => s + (e.duration || 0), 0);
  const now = new Date();
  const thisMonth = watched.filter((e) => e.watchDate && e.watchDate.slice(0, 7) === now.toISOString().slice(0, 7));
  const genreCounts = {};
  watched.forEach((e) => (e.genres || []).forEach((g) => genreCounts[g] = (genreCounts[g] || 0) + 1));
  const topGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxGenreCount = Math.max(1, ...topGenres.map((g) => g[1]));

  const withBoth = watched.filter((e) => e.ratingTima != null && e.ratingAsya != null);
  const maxDiff = withBoth.length ? [...withBoth].sort((a, b) => Math.abs(b.ratingTima - b.ratingAsya) - Math.abs(a.ratingTima - a.ratingAsya))[0] : null;
  const highest = watched.length ? [...watched].sort((a, b) => avgOf(b) - avgOf(a))[0] : null;
  const lowest = watched.length ? [...watched].sort((a, b) => avgOf(a) - avgOf(b))[0] : null;

  return (
    <div className="om-fade-in" style={{ paddingTop: 6 }}>
      <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 28, fontWeight: 600, margin: "0 0 22px", display: "flex", alignItems: "center", gap: 10 }}>
        <Icon name="chart" size={22} style={{ color: TOKENS.rose }} /> Статистика пары
      </h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 14, marginBottom: 22 }}>
        <MiniStat label="всего просмотрено" value={watched.length} icon="film" />
        <MiniStat label="часов на двоих" value={Math.round(totalMinutes / 60)} icon="clock" />
        <MiniStat label="в этом месяце" value={thisMonth.length} icon="calendar" />
        <MiniStat label="самая высокая оценка" value={highest ? avgOf(highest).toFixed(1) : "—"} icon="star" />
        <MiniStat label="самая низкая оценка" value={lowest ? avgOf(lowest).toFixed(1) : "—"} icon="reel" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }} className="om-two-col">
        <BlockCard title="Любимые жанры" icon="sliders">
          {topGenres.length === 0 ? <EmptyState icon="sliders" text="Появится, как только наберётся история просмотров." /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {topGenres.map(([g, c]) => (
                <div key={g}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 5 }}>
                    <span>{g}</span><span style={{ color: TOKENS.faint, fontFamily: "'JetBrains Mono', monospace" }}>{c}</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 6, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(c / maxGenreCount) * 100}%`, background: `linear-gradient(90deg, ${TOKENS.violet}, ${TOKENS.rose})`, borderRadius: 6 }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </BlockCard>

        <BlockCard title="Средняя оценка каждого" icon="star">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {Object.values(users).map((u) => {
              const key = u.key === "tima" ? "ratingTima" : "ratingAsya";
              const mine = watched.filter((e) => e[key] != null);
              const avg = mine.length ? mine.reduce((s, e) => s + e[key], 0) / mine.length : 0;
              return (
                <div key={u.key} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <RatingRing value={avg} color={u.color} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                    <div style={{ color: TOKENS.faint, fontSize: 11.5 }}>{mine.length} оценок</div>
                  </div>
                </div>
              );
            })}
          </div>
        </BlockCard>
      </div>

      <BlockCard title="Фильмы с максимальной разницей во мнениях" icon="ticket" style={{ marginTop: 20 }}>
        {!maxDiff ? <EmptyState icon="ticket" text="Оцените фильм вдвоём — и здесь появятся расхождения во вкусах." /> : (
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 56, height: 78, borderRadius: 10, overflow: "hidden", flexShrink: 0, border: `1px solid ${TOKENS.border}` }}><Poster movie={maxDiff} /></div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{maxDiff.title}</div>
              <div style={{ fontSize: 12.5, color: TOKENS.muted, marginTop: 5, display: "flex", gap: 14 }}>
                <span style={{ color: users.tima.color }}>Тима: {maxDiff.ratingTima}</span>
                <span style={{ color: users.asya.color }}>Ася: {maxDiff.ratingAsya}</span>
                <span style={{ color: TOKENS.gold }}>Δ {Math.abs(maxDiff.ratingTima - maxDiff.ratingAsya)}</span>
              </div>
            </div>
          </div>
        )}
      </BlockCard>
      <style>{`@media (max-width: 780px) { .om-two-col { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

function MiniStat({ label, value, icon }) {
  return (
    <div style={{ background: TOKENS.surface, border: `1px solid ${TOKENS.border}`, borderRadius: 16, padding: "16px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: TOKENS.faint, fontSize: 11, marginBottom: 8 }}><Icon name={icon} size={13} /> {label}</div>
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function RatingRing({ value, color }) {
  const pct = Math.min(1, value / 10);
  const r = 22, c = 2 * Math.PI * r;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56">
      <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
      <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="5" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round" transform="rotate(-90 28 28)" />
      <text x="28" y="32" textAnchor="middle" fontSize="13" fontFamily="'JetBrains Mono', monospace" fill="#fff">{value.toFixed(1)}</text>
    </svg>
  );
}

/* ============================================================
   PROFILE PAGE
   ============================================================ */
function ProfilePage({ me, partner, entries, users, onSaveUser, pushToast }) {
  const [editing, setEditing] = useState(false);
  const [loginVal, setLoginVal] = useState(me.login);

  const saveLogin = () => {
    if (!loginVal.trim()) return;
    const updated = { ...users, [me.key]: { ...me, login: loginVal.trim() } };
    onSaveUser(updated);
    setEditing(false);
    pushToast("Логин обновлён", "check");
  };

  return (
    <div className="om-fade-in" style={{ paddingTop: 6 }}>
      <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 28, fontWeight: 600, margin: "0 0 22px", display: "flex", alignItems: "center", gap: 10 }}>
        <Icon name="user" size={22} style={{ color: TOKENS.rose }} /> Профили
      </h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }} className="om-two-col">
        {[me, partner].map((u, idx) => (
          <ProfileCard key={u.key} u={u} entries={entries} isMe={idx === 0} />
        ))}
      </div>

      <BlockCard title="Настройки входа" icon="sliders" style={{ marginTop: 20 }}>
        <div style={{ fontSize: 13, color: TOKENS.muted, marginBottom: 12 }}>Логин можно поменять в любой момент.</div>
        {editing ? (
          <div style={{ display: "flex", gap: 8, maxWidth: 340 }}>
            <input value={loginVal} onChange={(e) => setLoginVal(e.target.value)} style={inputStyle} />
            <button onClick={saveLogin} className="om-btn" style={{ border: "none", borderRadius: 10, padding: "0 16px", background: TOKENS.rose, color: "#fff", fontWeight: 600 }}>Сохранить</button>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, background: "rgba(255,255,255,0.05)", padding: "8px 12px", borderRadius: 9 }}>{me.login}</div>
            <button onClick={() => { setLoginVal(me.login); setEditing(true); }} style={{ background: "none", border: "none", color: TOKENS.muted, display: "flex", alignItems: "center", gap: 5, fontSize: 13 }}><Icon name="edit" size={14} /> изменить</button>
          </div>
        )}
      </BlockCard>
      <style>{`@media (max-width: 780px) { .om-two-col { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

function ProfileCard({ u, entries, isMe }) {
  const key = u.key === "tima" ? "ratingTima" : "ratingAsya";
  const watched = entries.filter((e) => e.status === "watched" && e[key] != null);
  const avg = watched.length ? watched.reduce((s, e) => s + e[key], 0) / watched.length : 0;
  const genreCounts = {};
  watched.forEach((e) => (e.genres || []).forEach((g) => genreCounts[g] = (genreCounts[g] || 0) + 1));
  const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0];
  const top = [...watched].sort((a, b) => b[key] - a[key]).slice(0, 3);

  return (
    <div style={{ background: TOKENS.surface, border: `1px solid ${TOKENS.border}`, borderRadius: 20, padding: 22, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -30, right: -30, width: 130, height: 130, borderRadius: "50%", background: `radial-gradient(circle, ${u.color}44, transparent 70%)` }} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18, position: "relative" }}>
        <div style={{ width: 52, height: 52, borderRadius: "50%", background: `linear-gradient(135deg, ${u.color}, transparent)`, border: `1px solid ${TOKENS.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Fraunces, serif", fontSize: 20, fontWeight: 600 }}>{u.name[0]}</div>
        <div>
          <div style={{ fontFamily: "Fraunces, serif", fontSize: 19, fontWeight: 600 }}>{u.name} {isMe && <span style={{ fontSize: 11, color: TOKENS.faint, fontFamily: "Inter" }}>(вы)</span>}</div>
          <div style={{ fontSize: 12, color: TOKENS.faint }}>{watched.length} просмотрено</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 20, marginBottom: 18, position: "relative" }}>
        <div><div style={{ fontSize: 11, color: TOKENS.faint, marginBottom: 4 }}>средняя оценка</div><div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 19, fontWeight: 600, color: u.color }}>{avg ? avg.toFixed(1) : "—"}</div></div>
        <div><div style={{ fontSize: 11, color: TOKENS.faint, marginBottom: 4 }}>любимый жанр</div><div style={{ fontSize: 14.5, fontWeight: 600 }}>{topGenre ? topGenre[0] : "—"}</div></div>
      </div>
      {top.length > 0 && (
        <div>
          <div style={{ fontSize: 11.5, color: TOKENS.faint, marginBottom: 8 }}>Оценили выше всего</div>
          <div style={{ display: "flex", gap: 8 }}>
            {top.map((e) => (
              <div key={e.id} style={{ width: 56, borderRadius: 8, overflow: "hidden", border: `1px solid ${TOKENS.border}` }}>
                <div style={{ aspectRatio: "2/3" }}><Poster movie={e} /></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ADD / EDIT MODAL
   ============================================================ */
function AddEditModal({ me, initial, onClose, onSave }) {
  const [f, setF] = useState(() => initial ? { ...initial } : {
    id: uid(), title: "", poster: "", year: new Date().getFullYear(), genres: [], duration: "",
    type: "movie", watchDate: fmtDate(Date.now()), ratingTima: "", ratingAsya: "", comment: "",
    status: "watched", addedBy: me.key, createdAt: Date.now(),
  });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const toggleGenre = (g) => setF((p) => ({ ...p, genres: p.genres.includes(g) ? p.genres.filter((x) => x !== g) : [...p.genres, g] }));

  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim()) return;
    const clean = {
      ...f,
      year: Number(f.year) || new Date().getFullYear(),
      duration: Number(f.duration) || 0,
      ratingTima: f.ratingTima === "" ? null : Number(f.ratingTima),
      ratingAsya: f.ratingAsya === "" ? null : Number(f.ratingAsya),
      watchDate: f.status === "watched" ? f.watchDate : null,
    };
    onSave(clean);
  };

  return (
    <Overlay onClose={onClose}>
      <form onSubmit={submit} style={modalStyle}>
        <ModalHeader title={initial ? "Изменить запись" : "Добавить фильм"} icon="ticket" onClose={onClose} />
        <div style={{ padding: "20px 26px 26px", maxHeight: "72vh", overflowY: "auto" }}>
          <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
            <div style={{ width: 96, flexShrink: 0 }}>
              <div style={{ aspectRatio: "2/3", borderRadius: 12, overflow: "hidden", border: `1px solid ${TOKENS.border}` }}>
                <Poster movie={f} />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <Field label="Название"><input required value={f.title} onChange={(e) => set("title", e.target.value)} style={inputStyle} placeholder="Например, Interstellar" /></Field>
              <Field label="Ссылка на постер (необязательно)"><input value={f.poster} onChange={(e) => set("poster", e.target.value)} style={inputStyle} placeholder="https://…" /></Field>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <Field label="Год"><input type="number" value={f.year} onChange={(e) => set("year", e.target.value)} style={inputStyle} /></Field>
            <Field label="Тип">
              <select value={f.type} onChange={(e) => set("type", e.target.value)} style={inputStyle}><option value="movie">Фильм</option><option value="series">Сериал</option></select>
            </Field>
            <Field label="Длительность (мин)"><input type="number" value={f.duration} onChange={(e) => set("duration", e.target.value)} style={inputStyle} placeholder="120" /></Field>
          </div>

          <Field label="Жанры">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {GENRES.map((g) => (
                <button type="button" key={g} onClick={() => toggleGenre(g)} style={{
                  border: `1px solid ${f.genres.includes(g) ? TOKENS.rose : TOKENS.border}`,
                  background: f.genres.includes(g) ? "rgba(255,111,165,0.14)" : "rgba(255,255,255,0.03)",
                  color: f.genres.includes(g) ? TOKENS.rose : TOKENS.muted, borderRadius: 20, padding: "5px 12px", fontSize: 12.5,
                }}>{g}</button>
              ))}
            </div>
          </Field>

          <Field label="Статус">
            <div style={{ display: "flex", gap: 8 }}>
              {[["watched", "Посмотрели"], ["wishlist", "Хотим посмотреть"]].map(([v, l]) => (
                <button type="button" key={v} onClick={() => set("status", v)} style={{
                  flex: 1, padding: "9px 0", borderRadius: 10, fontSize: 13,
                  border: `1px solid ${f.status === v ? TOKENS.violet : TOKENS.border}`,
                  background: f.status === v ? "rgba(155,107,255,0.16)" : "rgba(255,255,255,0.03)",
                  color: f.status === v ? "#fff" : TOKENS.muted,
                }}>{l}</button>
              ))}
            </div>
          </Field>

          {f.status === "watched" && (
            <>
              <Field label="Дата просмотра"><input type="date" value={f.watchDate || ""} onChange={(e) => set("watchDate", e.target.value)} style={inputStyle} /></Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Оценка Тимы (1–10)"><input type="number" min="1" max="10" value={f.ratingTima} onChange={(e) => set("ratingTima", e.target.value)} style={inputStyle} /></Field>
                <Field label="Оценка Аси (1–10)"><input type="number" min="1" max="10" value={f.ratingAsya} onChange={(e) => set("ratingAsya", e.target.value)} style={inputStyle} /></Field>
              </div>
            </>
          )}

          <Field label="Комментарий">
            <textarea value={f.comment} onChange={(e) => set("comment", e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Общие впечатления…" />
          </Field>
        </div>
        <div style={{ display: "flex", gap: 10, padding: "16px 26px", borderTop: `1px solid ${TOKENS.border}` }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: "12px 0", borderRadius: 12, border: `1px solid ${TOKENS.border}`, background: "transparent", color: TOKENS.muted }}>Отмена</button>
          <button type="submit" style={{ flex: 2, padding: "12px 0", borderRadius: 12, border: "none", background: `linear-gradient(120deg, ${TOKENS.violet}, ${TOKENS.rose})`, color: "#fff", fontWeight: 600 }}>{initial ? "Сохранить" : "Добавить в дневник"}</button>
        </div>
      </form>
    </Overlay>
  );
}

/* ---------------- detail modal ---------------- */
function DetailModal({ entry, users, me, onClose, onEdit, onDelete, onRate }) {
  const [confirmDel, setConfirmDel] = useState(false);
  if (!entry) return null;
  const addedBy = users[entry.addedBy]?.name || "—";
  const avg = avgOf(entry);
  const both = entry.ratingTima != null && entry.ratingAsya != null;

  const setMyRating = (val) => {
    const key = me.key === "tima" ? "ratingTima" : "ratingAsya";
    onRate({ ...entry, [key]: val });
  };

  return (
    <Overlay onClose={onClose}>
      <div style={{ ...modalStyle, maxWidth: 640 }}>
        <ModalHeader title="" icon="ticket" onClose={onClose} floating />
        <div style={{ display: "flex", gap: 20, padding: "24px 26px 8px", flexWrap: "wrap" }}>
          <div style={{ width: 140, flexShrink: 0, borderRadius: 14, overflow: "hidden", border: `1px solid ${TOKENS.border}`, aspectRatio: "2/3" }}>
            <Poster movie={entry} />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 11, color: TOKENS.faint, letterSpacing: 1.5, marginBottom: 6 }}>{entry.type === "series" ? "СЕРИАЛ" : "ФИЛЬМ"} · {entry.year}</div>
            <h2 style={{ fontFamily: "Fraunces, serif", fontSize: 24, fontWeight: 600, margin: "0 0 10px" }}>{entry.title}</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {(entry.genres || []).map((g) => <span key={g} style={{ fontSize: 11, padding: "4px 9px", borderRadius: 20, background: "rgba(255,255,255,0.06)", color: TOKENS.muted }}>{g}</span>)}
            </div>
            {entry.duration > 0 && <div style={{ fontSize: 12.5, color: TOKENS.faint, display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}><Icon name="clock" size={13} /> {entry.duration} мин</div>}
            {entry.watchDate && <div style={{ fontSize: 12.5, color: TOKENS.faint, display: "flex", alignItems: "center", gap: 6 }}><Icon name="calendar" size={13} /> {fmtDateRu(entry.watchDate)}</div>}
            <div style={{ fontSize: 12, color: TOKENS.faint, marginTop: 8 }}>Добавил(а): {addedBy}</div>
          </div>
        </div>

        {entry.status === "watched" && (
          <div style={{ margin: "18px 26px 0", padding: "16px", borderRadius: 14, background: "linear-gradient(120deg, rgba(155,107,255,0.14), rgba(255,111,165,0.10))", border: `1px solid ${TOKENS.border}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "Fraunces, serif", fontSize: 16, fontWeight: 600 }}>
                <Icon name="heart" filled size={17} style={{ color: TOKENS.rose }} />
                {both ? <>Мы оба оценили: {avg.toFixed(1)}/10</> : <>Оценка пока не полная</>}
              </div>
              <div style={{ display: "flex", gap: 16, fontSize: 12.5 }}>
                <span style={{ color: users.tima.color }}>Тима: {entry.ratingTima ?? "—"}</span>
                <span style={{ color: users.asya.color }}>Ася: {entry.ratingAsya ?? "—"}</span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, color: TOKENS.muted }}>Ваша оценка:</span>
              <StarPicker value={me.key === "tima" ? entry.ratingTima : entry.ratingAsya} onChange={setMyRating} />
            </div>
          </div>
        )}

        {entry.comment && (
          <div style={{ margin: "16px 26px 0", padding: "14px 16px", borderRadius: 14, background: "rgba(255,255,255,0.03)", border: `1px solid ${TOKENS.border}`, fontSize: 13.5, lineHeight: 1.6, color: TOKENS.text }}>
            {entry.comment}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, padding: "22px 26px 26px" }}>
          <button onClick={() => onEdit(entry)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "11px 0", borderRadius: 12, border: `1px solid ${TOKENS.border}`, background: "rgba(255,255,255,0.03)", color: TOKENS.text }}><Icon name="edit" size={14} /> Изменить</button>
          {!confirmDel ? (
            <button onClick={() => setConfirmDel(true)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "11px 0", borderRadius: 12, border: `1px solid rgba(255,80,80,0.35)`, background: "rgba(255,80,80,0.08)", color: "#ff8080" }}><Icon name="trash" size={14} /> Удалить</button>
          ) : (
            <button onClick={() => onDelete(entry.id)} style={{ flex: 1, padding: "11px 0", borderRadius: 12, border: "none", background: "#ff5050", color: "#fff", fontWeight: 600 }}>Точно удалить?</button>
          )}
        </div>
      </div>
    </Overlay>
  );
}

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(null);
  const stars = new Array(10).fill(0);
  const shown = hover ?? value ?? 0;
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {stars.map((_, i) => (
        <button key={i} type="button" onMouseEnter={() => setHover(i + 1)} onMouseLeave={() => setHover(null)} onClick={() => onChange(i + 1)}
          style={{ background: "none", border: "none", padding: 1, color: i < shown ? TOKENS.gold : TOKENS.faint }}>
          <Icon name="star" size={15} filled={i < shown} />
        </button>
      ))}
      <span style={{ marginLeft: 6, fontSize: 12, color: TOKENS.muted, fontFamily: "'JetBrains Mono', monospace" }}>{value ?? "—"}/10</span>
    </div>
  );
}

/* ---------------- shared modal chrome ---------------- */
function Overlay({ onClose, children }) {
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, zIndex: 80, background: "rgba(8,5,11,0.72)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }}>
      <div onClick={(e) => e.stopPropagation()} className="om-fade-in" style={{ width: "100%", display: "flex", justifyContent: "center" }}>
        {children}
      </div>
    </div>
  );
}
const modalStyle = {
  width: "100%", maxWidth: 520, maxHeight: "88vh", background: TOKENS.bg2, border: `1px solid ${TOKENS.border}`,
  borderRadius: 22, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.5)", display: "flex", flexDirection: "column",
};
function ModalHeader({ title, icon, onClose, floating }) {
  return (
    <div style={{
      display: "flex", justifyContent: floating ? "flex-end" : "space-between", alignItems: "center",
      padding: floating ? "16px 16px 0" : "18px 22px", borderBottom: floating ? "none" : `1px solid ${TOKENS.border}`,
    }}>
      {!floating && <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "Fraunces, serif", fontSize: 17, fontWeight: 600 }}><Icon name={icon} size={16} style={{ color: TOKENS.rose }} /> {title}</div>}
      <button onClick={onClose} type="button" style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: "50%", width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", color: TOKENS.muted }}><Icon name="x" size={15} /></button>
    </div>
  );
}

/* ---------------- calc helpers ---------------- */
function avgOf(e) {
  if (e.ratingTima != null && e.ratingAsya != null) return (e.ratingTima + e.ratingAsya) / 2;
  if (e.ratingTima != null) return e.ratingTima;
  if (e.ratingAsya != null) return e.ratingAsya;
  return 0;
}
function avgRating(list) {
  const withRating = list.filter((e) => e.ratingTima != null || e.ratingAsya != null);
  if (!withRating.length) return 0;
  return withRating.reduce((s, e) => s + avgOf(e), 0) / withRating.length;
}
function computeStreak(watched) {
  const dates = [...new Set(watched.map((e) => e.watchDate).filter(Boolean))].sort().reverse();
  if (!dates.length) return 0;
  let streak = 1;
  for (let i = 0; i < dates.length - 1; i++) {
    const a = new Date(dates[i]), b = new Date(dates[i + 1]);
    const diff = Math.round((a - b) / 86400000);
    if (diff <= 8) streak++; else break;
  }
  return streak;
}
