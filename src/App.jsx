import { useState, useMemo, useEffect, useRef, createContext, useContext } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, AreaChart, Area, ComposedChart, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Bar } from "recharts";

// ==========================================================================
// PERSISTENCE LAYER (localStorage)
// ==========================================================================
function loadState(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
function saveState(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.error("Save error:", e); }
}
function deleteState(key) {
  try { localStorage.removeItem(key); } catch {}
}
const _initialPrefs = loadState("swimpulse:prefs", null);

// ==========================================================================
// SHARED DATA
// ==========================================================================
const ROSTER = [
  { id: "sj", initials: "SJ", name: "Sarah Jenkins", firstName: "Sarah", color: "#6366f1", age: 16, dob: "2009-06-16", gender: "F", group: "Elite", coach: "Coach Mike", usaId: "010616SJEN", joined: "Aug 2021", attendance: 94, rating: 8.7, pbCount: 12, trend: "improving", favStroke: "Free", topEvent: "100 Free", topTime: "50.82", topStandard: "Sectionals", parents: ["Linda Jenkins", "David Jenkins"], email: "sarah.j@example.com", phone: "(555) 010-0616", school: "Bay High", grade: 11, profile: "improving" },
  { id: "mc", initials: "MC", name: "Marcus Chen", firstName: "Marcus", color: "#0ea5e9", age: 17, dob: "2008-08-30", gender: "M", group: "Elite", coach: "Coach Mike", usaId: "030808MCHE", joined: "Jun 2020", attendance: 91, rating: 9.1, pbCount: 15, trend: "breakout", favStroke: "Fly", topEvent: "100 Fly", topTime: "53.85", topStandard: "Junior Nats", parents: ["Wei Chen", "Mei Chen"], email: "marcus.c@example.com", phone: "(555) 030-0830", school: "Bay High", grade: 12, profile: "breakout" },
  { id: "ew", initials: "EW", name: "Emma Wilson", firstName: "Emma", color: "#ec4899", age: 15, dob: "2010-10-21", gender: "F", group: "Senior", coach: "Coach Mike", usaId: "052110EWIL", joined: "Sep 2022", attendance: 88, rating: 7.9, pbCount: 9, trend: "plateau", favStroke: "Back", topEvent: "200 Back", topTime: "2:05.30", topStandard: "Futures", parents: ["Robert Wilson"], email: "emma.w@example.com", phone: "(555) 052-1021", school: "Mateo High", grade: 10, profile: "plateau" },
  { id: "jl", initials: "JL", name: "James Lee", firstName: "James", color: "#f59e0b", age: 14, dob: "2011-11-08", gender: "M", group: "Senior", coach: "Coach Mike", usaId: "081711JLEE", joined: "Jan 2023", attendance: 72, rating: 7.2, pbCount: 6, trend: "regression", favStroke: "Breast", topEvent: "100 Breast", topTime: "1:09.20", topStandard: "A", parents: ["Susan Lee", "Daniel Lee"], email: "james.l@example.com", phone: "(555) 081-1108", school: "Mateo Middle", grade: 9, profile: "regression" },
  { id: "at", initials: "AT", name: "Ava Torres", firstName: "Ava", color: "#10b981", age: 16, dob: "2009-09-15", gender: "F", group: "Elite", coach: "Coach Mike", usaId: "031509ATOR", joined: "Mar 2021", attendance: 96, rating: 8.4, pbCount: 11, trend: "improving", favStroke: "Free", topEvent: "50 Free", topTime: "24.18", topStandard: "Sectionals", parents: ["Maria Torres"], email: "ava.t@example.com", phone: "(555) 031-0915", school: "Bay High", grade: 11, profile: "improving" },
];

const TREND_CONFIG = {
  improving: { label: "Improving", color: "#22c55e", bg: "#dcfce7", icon: "↗" },
  breakout: { label: "Breakout", color: "#0ea5e9", bg: "#dbeafe", icon: "🚀" },
  plateau: { label: "Plateau", color: "#f59e0b", bg: "#fef3c7", icon: "→" },
  regression: { label: "Regression", color: "#ef4444", bg: "#fee2e2", icon: "↘" },
};

const STANDARD_COLORS = { Nationals: "#ef4444", "Junior Nats": "#f59e0b", Sectionals: "#8b5cf6", Futures: "#0ea5e9", AAAA: "#1e3a5f", AAA: "#475569", AA: "#64748b", A: "#94a3b8", BB: "#cbd5e1" };

function formatTime(s) {
  if (s == null) return "—";
  const m = Math.floor(s / 60);
  const sec = (s % 60).toFixed(2);
  return m > 0 ? `${m}:${sec.padStart(5, "0")}` : sec;
}

function generateSeries(swimmer, months = 18, baseTime = 56) {
  const swims = [];
  let cur = baseTime;
  for (let i = 0; i < months; i++) {
    const date = new Date(2025, i, 5);
    let delta = -0.18;
    if (swimmer.profile === "breakout") delta = i < 10 ? -0.10 : -0.40;
    else if (swimmer.profile === "plateau") delta = i < 10 ? -0.20 : (i % 2 === 0 ? 0.04 : -0.03);
    else if (swimmer.profile === "regression") delta = i < 9 ? -0.15 : (0.08 + (i - 9) * 0.04);
    cur += delta + (Math.cos(i * 1.3 + swimmer.id.charCodeAt(0)) * 0.15);
    swims.push({
      idx: i,
      date: date.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      time: +cur.toFixed(2),
      attendance: Math.round(Math.max(40, Math.min(100, swimmer.attendance + Math.sin(i) * 5 - (swimmer.profile === "regression" && i > 9 ? (i - 9) * 5 : 0)))),
    });
  }
  return swims;
}

const SPARK_DATA = Object.fromEntries(ROSTER.map(s => [s.id, generateSeries(s, 8)]));

const AppContext = createContext();

// ==========================================================================
// SHARED COMPONENTS
// ==========================================================================
function Avatar({ swimmer, size = 32 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: swimmer.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size / 2.8, flexShrink: 0 }}>{swimmer.initials}</div>
  );
}

function Btn({ children, primary, onClick, small, danger, disabled }) {
  const style = primary ? { background: disabled ? "#cbd5e1" : "#1e3a5f", color: "#fff", border: "none" } : danger ? { background: "#fff", color: "#ef4444", border: "1px solid #fecaca" } : { background: "#fff", color: "#64748b", border: "1px solid #e2e8f0" };
  return <button onClick={onClick} disabled={disabled} style={{ ...style, padding: small ? "5px 10px" : "8px 14px", borderRadius: 6, fontSize: small ? 11 : 13, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer" }}>{children}</button>;
}

function Pill({ active, onClick, children, color }) {
  return <button onClick={onClick} style={{ padding: "6px 12px", borderRadius: 999, border: active ? `1.5px solid ${color || "#1e3a5f"}` : "1px solid #e2e8f0", background: active ? (color || "#1e3a5f") : "#fff", color: active ? "#fff" : "#64748b", fontSize: 12, fontWeight: 500, cursor: "pointer" }}>{children}</button>;
}

function PageHeader({ icon, title, subtitle, actions }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: "0 0 4px", display: "flex", alignItems: "center", gap: 8 }}><span>{icon}</span>{title}</h1>
        <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>{subtitle}</p>
      </div>
      {actions && <div style={{ display: "flex", gap: 8 }}>{actions}</div>}
    </div>
  );
}

function MetricCard({ label, value, sub, color = "#0f172a" }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: "14px 16px", border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function SwimmerPicker({ value, onChange, allowMulti = false }) {
  return (
    <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
      {ROSTER.map(s => {
        const active = allowMulti ? value.includes(s.id) : value === s.id;
        return (
          <button key={s.id} onClick={() => onChange(s.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px 6px 6px", borderRadius: 999, border: active ? `2px solid ${s.color}` : "1px solid #e2e8f0", background: "#fff", cursor: "pointer", flexShrink: 0, boxShadow: active ? `0 2px 8px ${s.color}33` : "none", opacity: allowMulti && !active ? 0.6 : 1 }}>
            <Avatar swimmer={s} size={24} />
            <span style={{ fontSize: 12, fontWeight: 600 }}>{s.firstName}</span>
          </button>
        );
      })}
    </div>
  );
}

function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div onClick={onCancel} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, padding: 28, maxWidth: 360, width: "90%", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
        <div style={{ fontSize: 32, marginBottom: 12, textAlign: "center" }}>⚠️</div>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "#0f172a", textAlign: "center", lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <Btn onClick={onCancel}>Cancel</Btn>
          <Btn danger onClick={onConfirm}>Reset</Btn>
        </div>
      </div>
    </div>
  );
}

// ==========================================================================
// SIDEBAR
// ==========================================================================
const MODULES = [
  { id: "home", icon: "🏠", label: "Home" },
  { id: "team", icon: "👥", label: "Team Roster" },
  { id: "analytics", icon: "📊", label: "Analytics" },
  { id: "standards", icon: "🎯", label: "Time Standards" },
  { id: "ai", icon: "✨", label: "AI Engine" },
  { id: "compare", icon: "⚖️", label: "Compare" },
  { id: "training", icon: "💪", label: "Training" },
  { id: "events", icon: "🎲", label: "Event Picks" },
  { id: "achievements", icon: "🏅", label: "Achievements" },
  { id: "notifications", icon: "🔔", label: "Notifications" },
  { id: "feedback", icon: "💬", label: "Feedback" },
  { id: "import", icon: "📥", label: "Import" },
  { id: "parent", icon: "📱", label: "Parent View" },
];

function Sidebar({ active, setActive, collapsed, setCollapsed, unreadCount, onReset }) {
  return (
    <aside style={{ width: collapsed ? 64 : 220, background: "#fff", borderRight: "1px solid #e2e8f0", padding: "20px 0", flexShrink: 0, display: "flex", flexDirection: "column", transition: "width 0.2s", overflow: "hidden" }}>
      <div style={{ padding: "0 16px 24px", display: "flex", alignItems: "center", gap: 10, whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 22 }}>🌊</span>
        {!collapsed && <span style={{ fontWeight: 700, fontSize: 16 }}>SwimPulse AI</span>}
      </div>
      <nav style={{ flex: 1, overflowY: "auto" }}>
        {MODULES.map(({ id, icon, label }) => {
          const showBadge = id === "notifications" && unreadCount > 0;
          return (
            <button key={id} onClick={() => setActive(id)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "10px 20px", background: active === id ? "#f1f5f9" : "transparent", border: "none", cursor: "pointer", borderLeft: active === id ? "3px solid #1e3a5f" : "3px solid transparent", color: active === id ? "#1e3a5f" : "#64748b", fontWeight: active === id ? 600 : 400, fontSize: 14, textAlign: "left", whiteSpace: "nowrap", position: "relative" }}>
              <span style={{ fontSize: 18, flexShrink: 0, position: "relative" }}>
                {icon}
                {showBadge && collapsed && <span style={{ position: "absolute", top: -4, right: -6, background: "#ef4444", color: "#fff", borderRadius: 999, fontSize: 9, fontWeight: 700, padding: "1px 5px", lineHeight: 1.2 }}>{unreadCount}</span>}
              </span>
              {!collapsed && <span style={{ flex: 1 }}>{label}</span>}
              {!collapsed && showBadge && <span style={{ background: "#ef4444", color: "#fff", borderRadius: 999, fontSize: 10, fontWeight: 700, padding: "2px 8px", lineHeight: 1.2 }}>{unreadCount}</span>}
            </button>
          );
        })}
      </nav>
      <div style={{ padding: "12px 16px 0", borderTop: "1px solid #f1f5f9", display: "flex", flexDirection: "column", gap: 6 }}>
        {!collapsed && (
          <button onClick={onReset} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #fee2e2", background: "#fef2f2", color: "#ef4444", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>🔄 Reset Data</button>
        )}
        <button onClick={() => setCollapsed(c => !c)} style={{ padding: 8, borderRadius: 8, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontSize: 12, color: "#64748b" }}>{collapsed ? "▶" : "◀ Collapse"}</button>
      </div>
    </aside>
  );
}

// ==========================================================================
// MODULE: HOME
// ==========================================================================
function HomeModule() {
  const { setActive, setSelectedSwimmerId } = useContext(AppContext);
  return (
    <>
      <section style={{ background: "linear-gradient(135deg, #0f2442 0%, #1e3a5f 60%, #1a4a7a 100%)", borderRadius: 16, padding: "32px 36px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, color: "#fff" }}>
        <div>
          <p style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8, letterSpacing: 1, textTransform: "uppercase" }}>Overview</p>
          <h1 style={{ fontSize: 30, fontWeight: 700, margin: "0 0 8px" }}>Welcome back, Coach Mike</h1>
          <p style={{ color: "#cbd5e1", fontSize: 14, margin: 0, maxWidth: 480 }}>You are managing the Elite, Senior groups. You have 5 active swimmers on your roster.</p>
        </div>
        <button onClick={() => setActive("team")} style={{ background: "#fff", color: "#0f2442", border: "none", borderRadius: 10, padding: "12px 22px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>View Full Roster</button>
      </section>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        <MetricCard label="👥 Active Roster" value="5" sub="2 training groups" />
        <MetricCard label="🏆 Recent PBs" value="5" sub="+1 this week" color="#22c55e" />
        <MetricCard label="📈 Team Readiness" value="92%" sub="Optimal recovery state" />
        <MetricCard label="📅 Next Meet" value="8 days" sub="State Qualifiers" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Quick Actions</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[{ icon: "📊", label: "View Analytics", desc: "Performance trends", target: "analytics" }, { icon: "🎯", label: "Time Standards", desc: "Track progression", target: "standards" }, { icon: "⚖️", label: "Compare", desc: "Head-to-head", target: "compare" }, { icon: "📅", label: "Schedule", desc: "Manage meets", target: "import" }].map(qa => (
              <button key={qa.label} onClick={() => setActive(qa.target)} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "18px 16px", textAlign: "left", cursor: "pointer", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <div style={{ fontSize: 22, marginBottom: 8 }}>{qa.icon}</div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{qa.label}</div>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>{qa.desc}</div>
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Recent Activity</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[{ icon: "🏆", text: "Sarah Jenkins set a new PB in 100 Free (50.82)", time: "2 hours ago" }, { icon: "📈", text: "Marcus Chen achieved Junior Nationals cut in 100 Fly", time: "Yesterday" }, { icon: "💬", text: "Coach added notes to Emma Wilson's profile", time: "Yesterday" }].map((a, i) => (
              <div key={i} style={{ background: "#fff", borderRadius: 12, padding: "14px 16px", border: "1px solid #e2e8f0", display: "flex", gap: 12, alignItems: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>{a.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{a.text}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 28, marginBottom: 14 }}>My Swimmers</h2>
      <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        {ROSTER.map((s, i) => (
          <div key={s.id} onClick={() => { setSelectedSwimmerId(s.id); setActive("team"); }} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderTop: i > 0 ? "1px solid #f1f5f9" : "none", cursor: "pointer" }} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
            <Avatar swimmer={s} size={36} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>{s.group} · {s.topEvent}</div>
            </div>
            <span style={{ background: TREND_CONFIG[s.trend].bg, color: TREND_CONFIG[s.trend].color, padding: "3px 10px", borderRadius: 4, fontSize: 11, fontWeight: 700 }}>{TREND_CONFIG[s.trend].icon} {TREND_CONFIG[s.trend].label}</span>
            <span style={{ color: "#cbd5e1", fontSize: 18 }}>›</span>
          </div>
        ))}
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: TEAM ROSTER + PROFILE
// ==========================================================================
function TeamModule() {
  const { selectedSwimmerId, setSelectedSwimmerId, setActive } = useContext(AppContext);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("All");
  const filtered = ROSTER.filter(s => (groupFilter === "All" || s.group === groupFilter) && (!search || s.name.toLowerCase().includes(search.toLowerCase())));
  const swimmer = selectedSwimmerId ? ROSTER.find(s => s.id === selectedSwimmerId) : null;

  if (!swimmer) {
    return (
      <>
        <PageHeader icon="👥" title="Team Roster" subtitle={`${ROSTER.length} athletes managed by Coach Mike`} actions={<Btn primary>+ Add Swimmer</Btn>} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 20 }}>
          <MetricCard label="Total" value={ROSTER.length} />
          <MetricCard label="Elite" value={ROSTER.filter(s => s.group === "Elite").length} color="#6366f1" />
          <MetricCard label="Senior" value={ROSTER.filter(s => s.group === "Senior").length} color="#ec4899" />
          <MetricCard label="Avg Attendance" value={`${Math.round(ROSTER.reduce((a, s) => a + s.attendance, 0) / ROSTER.length)}%`} color="#0ea5e9" />
          <MetricCard label="Needs Attention" value={ROSTER.filter(s => ["plateau", "regression"].includes(s.trend)).length} color="#f59e0b" />
        </div>
        <div style={{ background: "#fff", borderRadius: 12, padding: 14, border: "1px solid #e2e8f0", marginBottom: 16, display: "flex", gap: 12, alignItems: "center" }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search swimmers..." style={{ flex: 1, padding: "8px 12px", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 13 }} />
          <div style={{ display: "flex", gap: 6 }}>
            {["All", "Elite", "Senior"].map(g => <Pill key={g} active={groupFilter === g} onClick={() => setGroupFilter(g)}>{g}</Pill>)}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
          {filtered.map(s => {
            const trend = TREND_CONFIG[s.trend];
            const sparkData = SPARK_DATA[s.id];
            return (
              <button key={s.id} onClick={() => setSelectedSwimmerId(s.id)} style={{ background: "#fff", borderRadius: 14, padding: 16, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", cursor: "pointer", textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <Avatar swimmer={s} size={44} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>Age {s.age} · {s.group}</div>
                  </div>
                  <span style={{ background: trend.bg, color: trend.color, padding: "3px 8px", borderRadius: 999, fontSize: 10, fontWeight: 700 }}>{trend.icon}</span>
                </div>
                <div style={{ background: "#f8fafc", borderRadius: 8, padding: 10, marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{s.topEvent}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: s.color }}>{s.topTime}</span>
                  </div>
                  <ResponsiveContainer width="100%" height={28}>
                    <LineChart data={sparkData}>
                      <YAxis reversed hide domain={["dataMin - 0.5", "dataMax + 0.5"]} />
                      <Line type="monotone" dataKey="time" stroke={s.color} strokeWidth={1.8} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, fontSize: 11 }}>
                  <div><div style={{ color: "#94a3b8" }}>Rating</div><div style={{ fontWeight: 700 }}>{s.rating}</div></div>
                  <div><div style={{ color: "#94a3b8" }}>Att.</div><div style={{ fontWeight: 700, color: s.attendance >= 90 ? "#22c55e" : "#f59e0b" }}>{s.attendance}%</div></div>
                  <div><div style={{ color: "#94a3b8" }}>PBs</div><div style={{ fontWeight: 700 }}>{s.pbCount}</div></div>
                </div>
              </button>
            );
          })}
        </div>
      </>
    );
  }

  const swims = useMemo(() => generateSeries(swimmer), [swimmer.id]);
  return (
    <>
      <button onClick={() => setSelectedSwimmerId(null)} style={{ background: "transparent", border: "none", color: "#6366f1", fontSize: 13, cursor: "pointer", padding: 0, marginBottom: 16, fontWeight: 500 }}>← Back to Roster</button>
      <div style={{ background: `linear-gradient(135deg, ${swimmer.color} 0%, ${swimmer.color}cc 100%)`, borderRadius: 16, padding: 24, color: "#fff", marginBottom: 20, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
        <div style={{ display: "flex", gap: 18, alignItems: "center", position: "relative" }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.2)", border: "3px solid rgba(255,255,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 28 }}>{swimmer.initials}</div>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: "0 0 4px", fontSize: 26, fontWeight: 700 }}>{swimmer.name}</h1>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 8 }}>{swimmer.group} · Age {swimmer.age} · {swimmer.school}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <span style={{ background: "rgba(255,255,255,0.2)", padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600 }}>{TREND_CONFIG[swimmer.trend].icon} {TREND_CONFIG[swimmer.trend].label}</span>
              <span style={{ background: "rgba(255,255,255,0.2)", padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600 }}>⭐ {swimmer.rating}</span>
              <span style={{ background: "rgba(255,255,255,0.2)", padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600 }}>🏆 {swimmer.topStandard}</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button onClick={() => setActive("analytics")} style={{ background: "#fff", color: swimmer.color, border: "none", padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>📊 Analytics</button>
            <button onClick={() => setActive("feedback")} style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)", padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>💬 Note</button>
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 16 }}>
            <MetricCard label="PBs" value={swimmer.pbCount} color="#fbbf24" />
            <MetricCard label="Attendance" value={`${swimmer.attendance}%`} color={swimmer.attendance >= 90 ? "#22c55e" : "#f59e0b"} />
            <MetricCard label="Top Std" value={swimmer.topStandard} color={STANDARD_COLORS[swimmer.topStandard]} />
            <MetricCard label="Score" value={swimmer.rating} color="#8b5cf6" />
          </div>
          <div style={{ background: "#fff", borderRadius: 14, padding: 18, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600 }}>📈 {swimmer.topEvent} Progression</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={swims}>
                <defs><linearGradient id={`g-${swimmer.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={swimmer.color} stopOpacity={0.3} /><stop offset="95%" stopColor={swimmer.color} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis reversed tick={{ fontSize: 10, fill: "#94a3b8" }} domain={["dataMin - 1", "dataMax + 1"]} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
                <Area type="monotone" dataKey="time" stroke={swimmer.color} strokeWidth={2.5} fill={`url(#g-${swimmer.id})`} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div>
          <div style={{ background: `linear-gradient(135deg, ${TREND_CONFIG[swimmer.trend].bg} 0%, #fff 100%)`, borderRadius: 12, padding: 16, border: `1px solid ${TREND_CONFIG[swimmer.trend].color}33`, marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>✨ AI Snapshot</div>
            <h4 style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 600 }}>{swimmer.trend === "improving" ? "Strong trajectory" : swimmer.trend === "breakout" ? "Breakout in progress" : swimmer.trend === "plateau" ? "Performance plateau" : "Recent regression"}</h4>
            <p style={{ margin: 0, fontSize: 12, color: "#475569", lineHeight: 1.5 }}>{swimmer.trend === "improving" ? `Consistent improvement across ${swimmer.pbCount} events.` : swimmer.trend === "breakout" ? `Significant time drops in recent block.` : swimmer.trend === "plateau" ? `Times stable over recent block.` : `Attendance dropped to ${swimmer.attendance}%, correlates with regression.`}</p>
          </div>
          <div style={{ background: "#fff", borderRadius: 12, padding: 16, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
            <h4 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 600 }}>Quick Info</h4>
            {[["USA ID", swimmer.usaId], ["DOB", swimmer.dob], ["Coach", swimmer.coach], ["School", swimmer.school]].map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderTop: "1px solid #f1f5f9", fontSize: 12 }}>
                <span style={{ color: "#64748b" }}>{l}</span>
                <span style={{ fontWeight: 600, fontFamily: l === "USA ID" ? "monospace" : "inherit" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: ANALYTICS
// ==========================================================================
function AnalyticsModule() {
  const { selectedSwimmerId, setSelectedSwimmerId } = useContext(AppContext);
  const sid = selectedSwimmerId || "sj";
  const swimmer = ROSTER.find(s => s.id === sid);
  const [showStandards, setShowStandards] = useState(true);
  const [showProjection, setShowProjection] = useState(true);
  const swims = useMemo(() => generateSeries(swimmer), [sid]);
  const pb = Math.min(...swims.map(s => s.time));
  const latest = swims[swims.length - 1].time;
  const trendPct = (((swims[0].time - latest) / swims[0].time) * 100).toFixed(1);
  const trendImproving = parseFloat(trendPct) >= 0;
  const projection = [];
  let projTime = latest;
  for (let i = 1; i <= 3; i++) {
    const d = new Date(2025, swims.length - 1 + i, 5);
    projTime *= 0.997;
    projection.push({ date: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }), projected: +projTime.toFixed(2) });
  }
  const chartData = swims.map(s => ({ ...s }));
  chartData[chartData.length - 1] = { ...chartData[chartData.length - 1], projected: latest };
  projection.forEach(p => chartData.push(p));
  const standards = [{ name: "Futures", time: pb - 1, color: "#0ea5e9" }, { name: "Sectionals", time: pb - 2.5, color: "#8b5cf6" }, { name: "Junior Nats", time: pb - 4.5, color: "#f59e0b" }];

  return (
    <>
      <PageHeader icon="📊" title="Performance Analytics" subtitle="Reverse-axis timeline · AI projection · standards overlay" />
      <div style={{ marginBottom: 16 }}><SwimmerPicker value={sid} onChange={setSelectedSwimmerId} /></div>
      <div style={{ background: "#fff", borderRadius: 12, padding: 14, border: "1px solid #e2e8f0", marginBottom: 16, display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Pill active={showStandards} onClick={() => setShowStandards(v => !v)} color="#0ea5e9">📏 Standards</Pill>
        <Pill active={showProjection} onClick={() => setShowProjection(v => !v)} color="#8b5cf6">✨ AI Projection</Pill>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10, marginBottom: 16 }}>
        <MetricCard label="PB" value={formatTime(pb)} color="#1e3a5f" />
        <MetricCard label="SB" value={formatTime(Math.min(...swims.slice(-6).map(s => s.time)))} />
        <MetricCard label="Latest" value={formatTime(latest)} />
        <MetricCard label="Swims" value={swims.length} />
        <MetricCard label="Trend %" value={`${trendImproving ? "+" : ""}${trendPct}%`} color={trendImproving ? "#22c55e" : "#ef4444"} />
        <MetricCard label="State" value={TREND_CONFIG[swimmer.trend].label} color={TREND_CONFIG[swimmer.trend].color} />
      </div>
      <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600 }}>{swimmer.name} — {swimmer.topEvent}</h3>
        <ResponsiveContainer width="100%" height={340}>
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
            <YAxis reversed domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={formatTime} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} formatter={(v) => formatTime(v)} />
            {showStandards && standards.map(s => <ReferenceLine key={s.name} y={s.time} stroke={s.color} strokeDasharray="4 4" label={{ value: s.name, position: "right", fill: s.color, fontSize: 10, fontWeight: 600 }} />)}
            <Line type="monotone" dataKey="time" stroke={swimmer.color} strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
            {showProjection && <Line type="monotone" dataKey="projected" stroke="#8b5cf6" strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 3 }} connectNulls />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: STANDARDS
// ==========================================================================
const SWIMMER_EVENTS = {
  sj: [
    { event: "50 Free",  pb: 24.18,  standards: { B: 32, A: 28, AA: 27, AAA: 26, Futures: 25, Sectionals: 24.5, "Junior Nats": 23.8 } },
    { event: "100 Free", pb: 50.82,  standards: { B: 68, A: 60, AA: 57, AAA: 54, Futures: 52.5, Sectionals: 51.5, "Junior Nats": 49.8 } },
    { event: "200 Free", pb: 112.30, standards: { B: 145, A: 130, AA: 122, AAA: 117, Futures: 114, Sectionals: 112.5, "Junior Nats": 109 } },
    { event: "100 Fly",  pb: 57.20,  standards: { B: 75, A: 67, AA: 63, AAA: 60, Futures: 58.5, Sectionals: 57.5, "Junior Nats": 55.8 } },
  ],
  mc: [
    { event: "100 Fly",  pb: 53.85,  standards: { B: 75, A: 67, AA: 63, AAA: 60, Futures: 58.5, Sectionals: 57.5, "Junior Nats": 55.8 } },
    { event: "200 Fly",  pb: 118.12, standards: { B: 165, A: 148, AA: 139, AAA: 132, Futures: 127, Sectionals: 124.5, "Junior Nats": 119 } },
    { event: "100 Free", pb: 50.10,  standards: { B: 68, A: 60, AA: 57, AAA: 54, Futures: 52.5, Sectionals: 51.5, "Junior Nats": 49.8 } },
    { event: "200 IM",   pb: 122.40, standards: { B: 155, A: 140, AA: 132, AAA: 126, Futures: 122.5, Sectionals: 120, "Junior Nats": 116 } },
  ],
  ew: [
    { event: "100 Back", pb: 61.20,  standards: { B: 78, A: 70, AA: 66, AAA: 63, Futures: 61.5, Sectionals: 60.5, "Junior Nats": 58.5 } },
    { event: "200 Back", pb: 125.30, standards: { B: 162, A: 145, AA: 137, AAA: 131, Futures: 127, Sectionals: 125.5, "Junior Nats": 121 } },
    { event: "200 IM",   pb: 128.40, standards: { B: 155, A: 140, AA: 132, AAA: 126, Futures: 122.5, Sectionals: 120, "Junior Nats": 116 } },
    { event: "100 Free", pb: 56.80,  standards: { B: 68, A: 60, AA: 57, AAA: 54, Futures: 52.5, Sectionals: 51.5, "Junior Nats": 49.8 } },
  ],
  jl: [
    { event: "100 Breast", pb: 69.20,  standards: { B: 88, A: 79, AA: 75, AAA: 71, Futures: 69.5, Sectionals: 68, "Junior Nats": 65.5 } },
    { event: "200 Breast", pb: 152.40, standards: { B: 193, A: 174, AA: 164, AAA: 157, Futures: 153, Sectionals: 150.5, "Junior Nats": 145 } },
    { event: "200 IM",     pb: 134.80, standards: { B: 155, A: 140, AA: 132, AAA: 126, Futures: 122.5, Sectionals: 120, "Junior Nats": 116 } },
    { event: "100 Free",   pb: 57.60,  standards: { B: 68, A: 60, AA: 57, AAA: 54, Futures: 52.5, Sectionals: 51.5, "Junior Nats": 49.8 } },
  ],
  at: [
    { event: "50 Free",  pb: 24.18,  standards: { B: 32, A: 28, AA: 27, AAA: 26, Futures: 25, Sectionals: 24.5, "Junior Nats": 23.8 } },
    { event: "100 Free", pb: 52.40,  standards: { B: 68, A: 60, AA: 57, AAA: 54, Futures: 52.5, Sectionals: 51.5, "Junior Nats": 49.8 } },
    { event: "200 Free", pb: 114.10, standards: { B: 145, A: 130, AA: 122, AAA: 117, Futures: 114, Sectionals: 112.5, "Junior Nats": 109 } },
    { event: "100 Fly",  pb: 59.80,  standards: { B: 75, A: 67, AA: 63, AAA: 60, Futures: 58.5, Sectionals: 57.5, "Junior Nats": 55.8 } },
  ],
};

function StandardsModule() {
  const { selectedSwimmerId, setSelectedSwimmerId } = useContext(AppContext);
  const sid = selectedSwimmerId || "sj";
  const events = SWIMMER_EVENTS[sid] || SWIMMER_EVENTS.sj;

  const jnCuts    = events.filter(ev => ev.pb <= ev.standards["Junior Nats"]).length;
  const secCuts   = events.filter(ev => ev.pb <= ev.standards["Sectionals"]).length;
  const futCuts   = events.filter(ev => ev.pb <= ev.standards["Futures"]).length;
  const closeCount = events.filter(ev => {
    const stds = Object.entries(ev.standards);
    const next = stds.find(([, t]) => t < ev.pb);
    return next && (ev.pb - next[1]) / ev.pb < 0.02;
  }).length;

  return (
    <>
      <PageHeader icon="🎯" title="Time Standards" subtitle="Track cut progression across USA Swimming standards" />
      <div style={{ marginBottom: 20 }}><SwimmerPicker value={sid} onChange={setSelectedSwimmerId} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        <div style={{ background: "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)", borderRadius: 12, padding: 14, border: "1px solid #fecaca" }}><div style={{ fontSize: 11, color: "#991b1b", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>Junior Nats</div><div style={{ fontSize: 24, fontWeight: 700, color: "#ef4444" }}>{jnCuts}</div></div>
        <div style={{ background: "linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)", borderRadius: 12, padding: 14, border: "1px solid #e9d5ff" }}><div style={{ fontSize: 11, color: "#6b21a8", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>Sectionals</div><div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>{secCuts}</div></div>
        <div style={{ background: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)", borderRadius: 12, padding: 14, border: "1px solid #bfdbfe" }}><div style={{ fontSize: 11, color: "#1e40af", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>Futures</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0ea5e9" }}>{futCuts}</div></div>
        <div style={{ background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)", borderRadius: 12, padding: 14, border: "1px solid #bbf7d0" }}><div style={{ fontSize: 11, color: "#166534", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>Close to Next</div><div style={{ fontSize: 24, fontWeight: 700, color: "#22c55e" }}>{closeCount}</div></div>
      </div>
      <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600 }}>Gap to Next Standard</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {events.map(ev => {
            const stds = Object.entries(ev.standards);
            const next = stds.find(([, t]) => t < ev.pb);
            const allBeaten = !next;
            if (allBeaten) {
              return (
                <div key={ev.event} style={{ padding: "12px 16px", background: "#f0fdf4", borderRadius: 10, display: "flex", alignItems: "center", gap: 16, border: "1px solid #bbf7d0" }}>
                  <div style={{ minWidth: 100, fontSize: 14, fontWeight: 600 }}>{ev.event}</div>
                  <div style={{ minWidth: 140 }}>
                    <div style={{ fontSize: 11, color: "#16a34a" }}>All standards beaten</div>
                    <div style={{ fontSize: 13, fontWeight: 600, fontFamily: "monospace", color: "#15803d" }}>PB {formatTime(ev.pb)}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                      <span style={{ color: "#16a34a", fontWeight: 700 }}>🏆 Junior Nats qualifier</span>
                      <span style={{ color: "#16a34a", fontWeight: 700 }}>100%</span>
                    </div>
                    <div style={{ background: "#e2e8f0", borderRadius: 4, height: 6, overflow: "hidden" }}>
                      <div style={{ background: "#22c55e", height: "100%", width: "100%" }} />
                    </div>
                  </div>
                </div>
              );
            }
            const gap = ev.pb - next[1];
            const probability = Math.max(15, Math.min(90, 100 - (gap / ev.pb * 100 * 25)));
            return (
              <div key={ev.event} style={{ padding: "12px 16px", background: "#f8fafc", borderRadius: 10, display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ minWidth: 100, fontSize: 14, fontWeight: 600 }}>{ev.event}</div>
                <div style={{ minWidth: 140 }}>
                  <div style={{ fontSize: 11, color: "#64748b" }}>PB → {next[0]}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, fontFamily: "monospace" }}>{formatTime(ev.pb)} → <span style={{ color: STANDARD_COLORS[next[0]] || "#1e3a5f" }}>{formatTime(next[1])}</span></div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: "#64748b" }}>Gap: <b style={{ color: "#f59e0b" }}>−{gap.toFixed(2)}s</b></span>
                    <span style={{ color: "#94a3b8" }}>{probability.toFixed(0)}% probability</span>
                  </div>
                  <div style={{ background: "#e2e8f0", borderRadius: 4, height: 6, overflow: "hidden" }}>
                    <div style={{ background: STANDARD_COLORS[next[0]] || "#1e3a5f", height: "100%", width: `${probability}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: AI ENGINE
// ==========================================================================
function AIEngineModule() {
  const { selectedSwimmerId, setSelectedSwimmerId } = useContext(AppContext);
  const sid = selectedSwimmerId || "ew";
  const swimmer = ROSTER.find(s => s.id === sid);
  const swims = useMemo(() => generateSeries(swimmer), [sid]);
  const latest = swims[swims.length - 1].time;
  const trend = TREND_CONFIG[swimmer.trend];
  return (
    <>
      <PageHeader icon="✨" title="AI Analytics Engine" subtitle="Progression prediction · plateau & regression detection · explainable insights" />
      <div style={{ marginBottom: 20 }}><SwimmerPicker value={sid} onChange={setSelectedSwimmerId} /></div>
      <div style={{ background: `linear-gradient(135deg, ${trend.bg} 0%, #fff 100%)`, borderRadius: 16, padding: 24, border: `1px solid ${trend.color}33`, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>✨ AI Diagnosis</div>
            <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>{swimmer.trend === "improving" || swimmer.trend === "breakout" ? `${swimmer.firstName} is on a strong trajectory` : swimmer.trend === "plateau" ? `${swimmer.firstName} shows signs of plateau` : `${swimmer.firstName} is showing regression`}</h2>
            <p style={{ margin: 0, color: "#475569", fontSize: 13, lineHeight: 1.5, maxWidth: 700 }}>{swimmer.trend === "improving" ? `Consistent improvement velocity. AI projects continued positive development with current training stimulus.` : swimmer.trend === "breakout" ? `Significant acceleration detected. Consider event specialization for championship season.` : swimmer.trend === "plateau" ? `Times have varied within ±0.3% over recent 8 swims. Plateau pattern detected — consider training variation.` : `Recent swims slower than prior block. Attendance dropped to ${swimmer.attendance}% — likely contributing factor.`}</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1 }}>Confidence</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: trend.color }}>87%</div>
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {[{ label: "Conservative", value: formatTime(latest * 0.99), pct: 85, color: "#22c55e", bg: "#dcfce7" }, { label: "Expected", value: formatTime(latest * 0.97), pct: 60, color: "#0ea5e9", bg: "#dbeafe" }, { label: "Stretch", value: formatTime(latest * 0.94), pct: 28, color: "#8b5cf6", bg: "#ede9fe" }].map(g => (
          <div key={g.label} style={{ background: "#fff", borderRadius: 12, padding: 18, border: `1px solid ${g.color}44`, boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
            <span style={{ background: g.bg, color: g.color, padding: "3px 10px", borderRadius: 999, fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>{g.label}</span>
            <div style={{ fontSize: 26, fontWeight: 700, margin: "10px 0 8px", fontFamily: "monospace" }}>{g.value}</div>
            <div style={{ background: "#f1f5f9", borderRadius: 4, height: 5, overflow: "hidden", marginBottom: 4 }}>
              <div style={{ background: g.color, height: "100%", width: `${g.pct}%` }} />
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>{g.pct}% AI probability</div>
          </div>
        ))}
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 600, marginTop: 24, marginBottom: 12 }}>Team Alerts</h3>
      <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        {ROSTER.map((s, i) => (
          <div key={s.id} onClick={() => setSelectedSwimmerId(s.id)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", borderTop: i > 0 ? "1px solid #f1f5f9" : "none", cursor: "pointer" }}>
            <Avatar swimmer={s} size={32} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>{s.group} · Attendance {s.attendance}%</div>
            </div>
            <span style={{ background: TREND_CONFIG[s.trend].bg, color: TREND_CONFIG[s.trend].color, padding: "3px 10px", borderRadius: 4, fontSize: 11, fontWeight: 700 }}>{TREND_CONFIG[s.trend].icon} {TREND_CONFIG[s.trend].label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: COMPARE
// ==========================================================================
function CompareModule() {
  const [selected, setSelected] = useState(["sj", "mc", "ew"]);
  const toggle = (id) => {
    setSelected(prev => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter(x => x !== id) : prev;
      return prev.length < 5 ? [...prev, id] : prev;
    });
  };
  const series = useMemo(
    () => selected.map(id => ROSTER.find(s => s.id === id)).map(sw => ({ swimmer: sw, data: generateSeries(sw) })),
    [selected]
  );
  const chartData = useMemo(() => {
    if (!series[0]) return [];
    return series[0].data.map((m, i) => {
      const row = { date: m.date };
      series.forEach(s => { row[s.swimmer.id] = s.data[i].time; });
      return row;
    });
  }, [series]);
  const radarData = useMemo(() =>
    ["Speed", "Improvement", "Consistency", "Velocity", "Recent Form"].map(axis => {
      const row = { axis };
      series.forEach(s => {
        const pb = Math.min(...s.data.map(d => d.time));
        const v = axis === "Speed" ? (s.swimmer.rating * 10) : axis === "Improvement" ? (s.swimmer.trend === "breakout" ? 95 : s.swimmer.trend === "improving" ? 82 : s.swimmer.trend === "plateau" ? 50 : 35) : axis === "Consistency" ? s.swimmer.attendance : axis === "Velocity" ? (s.swimmer.trend === "breakout" ? 92 : s.swimmer.trend === "improving" ? 75 : 40) : (100 - ((s.data[s.data.length-1].time / pb - 1) * 300));
        row[s.swimmer.id] = +v.toFixed(0);
      });
      return row;
    }),
  [series]);
  return (
    <>
      <PageHeader icon="⚖️" title="Swimmer Comparison" subtitle={`Head-to-head analytics · ${selected.length}/5 selected`} />
      <div style={{ background: "#fff", borderRadius: 12, padding: 14, border: "1px solid #e2e8f0", marginBottom: 16 }}><SwimmerPicker value={selected} onChange={toggle} allowMulti /></div>
      <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600 }}>Progression Comparison</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
            <YAxis reversed domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={formatTime} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} formatter={(v) => formatTime(v)} />
            {series.map(s => <Line key={s.swimmer.id} type="monotone" dataKey={s.swimmer.id} name={s.swimmer.firstName} stroke={s.swimmer.color} strokeWidth={2.5} dot={{ r: 3 }} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600 }}>Multi-Dimensional Profile</h3>
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: "#64748b" }} />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9, fill: "#94a3b8" }} />
            {series.map(s => <Radar key={s.swimmer.id} name={s.swimmer.firstName} dataKey={s.swimmer.id} stroke={s.swimmer.color} fill={s.swimmer.color} fillOpacity={0.15} strokeWidth={2} />)}
            <Tooltip contentStyle={{ background: "#0f172a", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: TRAINING
// ==========================================================================
function TrainingModule() {
  const { selectedSwimmerId, setSelectedSwimmerId } = useContext(AppContext);
  const sid = selectedSwimmerId || "sj";
  const swimmer = ROSTER.find(s => s.id === sid);
  const swims = useMemo(() => generateSeries(swimmer), [sid]);
  const trainingData = useMemo(() => swims.map((s, i) => ({ week: s.date, attendance: s.attendance, load: Math.round(60 + Math.sin(i * 0.8) * 25 + (swimmer.id.charCodeAt(0) % 10)), intensity: Math.round(50 + Math.cos(i * 1.2) * 30), time: s.time })), [swims, swimmer]);
  const avgAttendance = Math.round(trainingData.reduce((a, b) => a + b.attendance, 0) / trainingData.length);
  const avgLoad = Math.round(trainingData.reduce((a, b) => a + b.load, 0) / trainingData.length);
  const n = trainingData.length;
  const meanA = avgAttendance, meanT = trainingData.reduce((a, b) => a + b.time, 0) / n;
  let num = 0, dA = 0, dT = 0;
  trainingData.forEach(d => { num += (d.attendance - meanA) * (d.time - meanT); dA += (d.attendance - meanA) ** 2; dT += (d.time - meanT) ** 2; });
  const correlation = num / Math.sqrt(dA * dT);
  const focusBlocks = [{ phase: "Aerobic Base", weeks: "W1–6", color: "#0ea5e9", hours: 22, focus: "Endurance" }, { phase: "Threshold", weeks: "W7–11", color: "#8b5cf6", hours: 26, focus: "Lactate" }, { phase: "Race Pace", weeks: "W12–15", color: "#f59e0b", hours: 20, focus: "Speed" }, { phase: "Taper", weeks: "W16–18", color: "#22c55e", hours: 12, focus: "Recovery" }];
  const currentWeek = ((swimmer.id.charCodeAt(0) * 3 + swimmer.id.charCodeAt(1)) % 18) + 1;
  const phaseRanges = [[1, 6], [7, 11], [12, 15], [16, 18]];
  const phaseIdx = phaseRanges.findIndex(([s, e]) => currentWeek >= s && currentWeek <= e);
  const currentPhaseBlock = focusBlocks[phaseIdx >= 0 ? phaseIdx : 3];
  return (
    <>
      <PageHeader icon="💪" title="Training Progress" subtitle="Attendance · load · phase tracking · correlation analytics" />
      <div style={{ marginBottom: 16 }}><SwimmerPicker value={sid} onChange={setSelectedSwimmerId} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 16 }}>
        <MetricCard label="Avg Attendance" value={`${avgAttendance}%`} color={avgAttendance >= 90 ? "#22c55e" : "#f59e0b"} sub="Last 18 weeks" />
        <MetricCard label="Avg Training Load" value={`${avgLoad}`} color="#0ea5e9" sub="0–100 scale" />
        <MetricCard label="Att × Time r" value={correlation.toFixed(2)} color={Math.abs(correlation) > 0.5 ? "#22c55e" : "#94a3b8"} sub={Math.abs(correlation) > 0.5 ? "Strong" : "Weak"} />
        <MetricCard label="Current Phase" value={currentPhaseBlock.phase} color={currentPhaseBlock.color} sub={`Week ${currentWeek} of 18`} />
      </div>
      <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600 }}>Training Load & Attendance</h3>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={trainingData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="week" tick={{ fontSize: 10, fill: "#94a3b8" }} />
            <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
            <Bar dataKey="load" fill="#0ea5e9" fillOpacity={0.3} />
            <Line type="monotone" dataKey="attendance" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="intensity" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 16, fontSize: 11, color: "#64748b", marginTop: 8, justifyContent: "center" }}>
          <span><span style={{ display: "inline-block", width: 10, height: 10, background: "#0ea5e9", opacity: 0.6, borderRadius: 2, marginRight: 4 }} />Load</span>
          <span><span style={{ display: "inline-block", width: 10, height: 10, background: "#22c55e", borderRadius: 2, marginRight: 4 }} />Attendance</span>
          <span><span style={{ display: "inline-block", width: 10, height: 2, background: "#f59e0b", marginRight: 4 }} />Intensity</span>
        </div>
      </div>
      <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600 }}>Periodization Phases</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {focusBlocks.map(b => (
            <div key={b.phase} style={{ padding: 14, borderRadius: 10, border: `1px solid ${b.color}33`, background: `${b.color}08` }}>
              <div style={{ fontSize: 11, color: b.color, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>{b.phase}</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 2 }}>{b.hours}h</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>{b.weeks} · {b.focus}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: "linear-gradient(135deg, #ede9fe 0%, #f3e8ff 100%)", borderRadius: 14, padding: 18, border: "1px solid #ddd6fe" }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>✨ Correlation Insight</div>
        <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5 }}>Attendance correlates with performance at <b style={{ color: "#7c3aed" }}>r = {correlation.toFixed(2)}</b>. {Math.abs(correlation) > 0.5 ? `This is a strong relationship — sustained attendance directly drives ${swimmer.firstName}'s improvement.` : `Weaker than typical — other factors (rest, technique, mental) may matter more for ${swimmer.firstName}.`}</p>
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: EVENTS
// ==========================================================================
const SWIMMER_RECS = {
  sj: [
    { event: "100 Free", score: 94, pb: "50.82", potential: "Excellent", reason: "Top sprint specialty — closest to next standard, high improvement velocity.", tags: ["Primary", "Sectionals"] },
    { event: "200 IM",   score: 88, pb: "2:08.40", potential: "Strong",    reason: "Versatility advantage. Strong fly and free legs compensate for breast.", tags: ["Primary"] },
    { event: "100 Fly",  score: 82, pb: "57.20",  potential: "Strong",    reason: "Underwater work is improving. Breakout event for next 6 months.", tags: ["Breakout"] },
    { event: "200 Free", score: 78, pb: "1:52.30", potential: "Good",      reason: "Aerobic base supports this distance well. Currently at Futures.", tags: ["Secondary"] },
    { event: "50 Free",  score: 72, pb: "24.18",  potential: "Good",      reason: "Sprint mechanics are sharp but starts need refinement to score relays.", tags: ["Relay value"] },
    { event: "100 Back", score: 58, pb: "1:01.45", potential: "Limited",   reason: "Below team avg for back specialists. Consider dropping in favor of IM.", tags: ["Drop"] },
    { event: "200 Fly",  score: 42, pb: "2:18.10", potential: "Limited",   reason: "Endurance demands not aligned with current training emphasis.", tags: ["Avoid"] },
  ],
  mc: [
    { event: "100 Fly",  score: 96, pb: "53.85",  potential: "Excellent", reason: "Primary specialty — Junior Nats qualifier with breakout velocity still accelerating.", tags: ["Primary", "Junior Nats"] },
    { event: "200 Fly",  score: 88, pb: "1:58.12", potential: "Strong",    reason: "Strong aerobic base supports this. Expect best times at championship taper.", tags: ["Primary"] },
    { event: "200 IM",   score: 78, pb: "2:02.40", potential: "Strong",    reason: "Fly and free legs are elite. Breast leg is the limiter — targeted work recommended.", tags: ["Breakout"] },
    { event: "100 Free", score: 68, pb: "50.10",  potential: "Good",      reason: "Solid relay option. Not a primary focus but competitive at Sectionals level.", tags: ["Relay value"] },
    { event: "50 Free",  score: 52, pb: "22.80",  potential: "Good",      reason: "Good speed reserve. Best used for relay leadoff.", tags: ["Secondary"] },
    { event: "100 Back", score: 38, pb: "58.40",  potential: "Limited",   reason: "Outside top 3 events. Not recommended for individual competition.", tags: ["Drop"] },
    { event: "200 Back", score: 25, pb: "2:08.10", potential: "Limited",   reason: "Endurance demands conflict with fly-focused training block.", tags: ["Avoid"] },
  ],
  ew: [
    { event: "200 Back", score: 92, pb: "2:05.30", potential: "Excellent", reason: "Top event — Futures qualifier with room to grow. Race this at every opportunity.", tags: ["Primary", "Futures"] },
    { event: "100 Back", score: 85, pb: "58.20",  potential: "Strong",    reason: "Strong companion event. Consistent times indicate solid technique foundation.", tags: ["Primary"] },
    { event: "200 IM",   score: 72, pb: "2:14.60", potential: "Good",      reason: "Back leg is a major asset. Improving fly and breast will unlock this event.", tags: ["Breakout"] },
    { event: "100 Free", score: 60, pb: "56.80",  potential: "Good",      reason: "Competitive at senior level. Useful for relay scoring.", tags: ["Secondary"] },
    { event: "50 Free",  score: 44, pb: "26.10",  potential: "Limited",   reason: "Sprint profile doesn't match current training emphasis.", tags: ["Drop"] },
    { event: "100 Fly",  score: 32, pb: "1:02.40", potential: "Limited",   reason: "Below group average. Deprioritise to focus on back events.", tags: ["Drop"] },
    { event: "200 Free", score: 22, pb: "2:02.80", potential: "Limited",   reason: "Distance aerobic training conflicts with current periodization.", tags: ["Avoid"] },
  ],
  jl: [
    { event: "100 Breast", score: 86, pb: "1:09.20", potential: "Strong",    reason: "Top event — A standard holder with room to reach Futures. Prioritise this.", tags: ["Primary"] },
    { event: "200 Breast", score: 78, pb: "2:32.40", potential: "Strong",    reason: "Aerobic base suits the distance. Best event to target next standard cut.", tags: ["Primary", "Breakout"] },
    { event: "200 IM",     score: 62, pb: "2:14.80", potential: "Good",      reason: "Breast leg is an asset. Improvement in fly and back will lift this significantly.", tags: ["Secondary"] },
    { event: "100 Free",   score: 48, pb: "57.60",  potential: "Good",      reason: "Useful for relay participation and maintaining race exposure.", tags: ["Relay value"] },
    { event: "50 Free",    score: 36, pb: "26.80",  potential: "Limited",   reason: "Sprint profile is underdeveloped. Low priority for individual entry.", tags: ["Drop"] },
    { event: "100 Back",   score: 24, pb: "1:05.20", potential: "Limited",   reason: "Well below group averages. Not recommended.", tags: ["Avoid"] },
    { event: "200 Back",   score: 14, pb: "2:18.40", potential: "Limited",   reason: "Not aligned with stroke specialty or training focus.", tags: ["Avoid"] },
  ],
  at: [
    { event: "50 Free",  score: 96, pb: "24.18",  potential: "Excellent", reason: "Primary specialty — Sectionals qualifier with sprint mechanics improving each block.", tags: ["Primary", "Sectionals"] },
    { event: "100 Free", score: 90, pb: "52.40",  potential: "Excellent", reason: "Strong companion event. Close to Futures cut — high probability within one season.", tags: ["Primary"] },
    { event: "200 Free", score: 76, pb: "1:54.10", potential: "Strong",    reason: "Aerobic base is there. Best swum fresh — ideal for secondary championship entry.", tags: ["Secondary"] },
    { event: "100 Fly",  score: 68, pb: "59.80",  potential: "Good",      reason: "Underwater and turn speed translate well. Breakout potential in next cycle.", tags: ["Breakout"] },
    { event: "200 IM",   score: 54, pb: "2:16.20", potential: "Good",      reason: "Versatility option. Breast leg needs targeted work to be competitive.", tags: ["Secondary"] },
    { event: "100 Back", score: 38, pb: "1:02.10", potential: "Limited",   reason: "Not a primary stroke. Consider dropping for relay-only exposure.", tags: ["Drop"] },
    { event: "200 Fly",  score: 22, pb: "2:22.40", potential: "Limited",   reason: "Endurance and stroke demands not aligned with sprint-focused training.", tags: ["Avoid"] },
  ],
};

function EventsModule() {
  const { selectedSwimmerId, setSelectedSwimmerId } = useContext(AppContext);
  const sid = selectedSwimmerId || "sj";
  const swimmer = ROSTER.find(s => s.id === sid);
  const recs = SWIMMER_RECS[sid] || SWIMMER_RECS.sj;
  const tagColors = { Primary: "#22c55e", Secondary: "#0ea5e9", Breakout: "#8b5cf6", "Relay value": "#f59e0b", Sectionals: "#8b5cf6", Drop: "#94a3b8", Avoid: "#ef4444" };
  return (
    <>
      <PageHeader icon="🎲" title="Event Recommendations" subtitle="AI-powered event selection for upcoming meet" actions={<Btn primary>📤 Send to Athlete</Btn>} />
      <div style={{ marginBottom: 16 }}><SwimmerPicker value={sid} onChange={setSelectedSwimmerId} /></div>
      <div style={{ background: "linear-gradient(135deg, #ede9fe 0%, #f3e8ff 100%)", borderRadius: 14, padding: 18, border: "1px solid #ddd6fe", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>✨ AI Event Strategy</div>
            <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700 }}>Recommended lineup for {swimmer.firstName} — State Qualifiers</h3>
            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5 }}>Based on {swimmer.firstName}'s event progression, training emphasis, and championship scoring potential, focus on 2 primary + 1 breakout event.</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1 }}>Confidence</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#7c3aed" }}>91%</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {recs.map(r => (
          <div key={r.event} style={{ background: "#fff", borderRadius: 12, padding: "14px 18px", border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)", display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ minWidth: 110 }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{r.event}</div>
              <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace" }}>PB {r.pb}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                {r.tags.map(t => <span key={t} style={{ background: `${tagColors[t] || "#94a3b8"}20`, color: tagColors[t] || "#475569", padding: "2px 8px", borderRadius: 4, fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>{t}</span>)}
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "#475569", lineHeight: 1.4 }}>{r.reason}</p>
            </div>
            <div style={{ textAlign: "right", minWidth: 90 }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: r.score >= 85 ? "#22c55e" : r.score >= 70 ? "#0ea5e9" : r.score >= 55 ? "#f59e0b" : "#ef4444" }}>{r.score}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5 }}>Score</div>
            </div>
            <div style={{ width: 80 }}>
              <div style={{ background: "#f1f5f9", borderRadius: 4, height: 6, overflow: "hidden" }}>
                <div style={{ background: r.score >= 85 ? "#22c55e" : r.score >= 70 ? "#0ea5e9" : r.score >= 55 ? "#f59e0b" : "#ef4444", height: "100%", width: `${r.score}%` }} />
              </div>
              <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4, textAlign: "center" }}>{r.potential}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: ACHIEVEMENTS
// ==========================================================================
function AchievementsModule() {
  const { achievements, setAchievements, setToast } = useContext(AppContext);
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? achievements : achievements.filter(a => a.type.toLowerCase() === filter);
  const likeAchievement = (id) => setAchievements(prev => prev.map(a => a.id === id ? { ...a, likes: (a.likes || 0) + (a.liked ? -1 : 1), liked: !a.liked } : a));
  const shareTimerRef = useRef(null);
  useEffect(() => () => { if (shareTimerRef.current) clearTimeout(shareTimerRef.current); }, []);
  const summary = { pbs: achievements.filter(a => a.type === "PB").length, standards: achievements.filter(a => a.type === "STANDARD").length, badges: achievements.filter(a => a.type === "BADGE").length };
  return (
    <>
      <PageHeader icon="🏅" title="Achievements" subtitle="PB celebrations · standards · team feed · badges" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 16 }}>
        <MetricCard label="🏆 PBs This Season" value={summary.pbs} color="#fbbf24" />
        <MetricCard label="⭐ Standards Hit" value={summary.standards} color="#8b5cf6" />
        <MetricCard label="🎖️ Badges Earned" value={summary.badges} color="#10b981" />
        <MetricCard label="Total Wins" value={achievements.length} color="#1e3a5f" />
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[{ id: "all", label: "All", icon: "🏅" }, { id: "pb", label: "PBs", icon: "🏆" }, { id: "standard", label: "Standards", icon: "⭐" }, { id: "badge", label: "Badges", icon: "🎖️" }].map(f => <Pill key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)}>{f.icon} {f.label}</Pill>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {filtered.map(a => {
          const swimmer = ROSTER.find(s => s.id === a.swimmerId);
          if (!swimmer) return null;
          return (
            <div key={a.id} style={{ background: "#fff", borderRadius: 14, padding: 16, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <Avatar swimmer={swimmer} size={36} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{swimmer.name}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>{a.date}</div>
                </div>
                <span style={{ background: `${a.color}20`, color: a.color, padding: "3px 10px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>{a.type}</span>
              </div>
              <div style={{ background: `linear-gradient(135deg, ${a.color}15 0%, ${a.color}05 100%)`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
                <div style={{ fontSize: 32, marginBottom: 4 }}>{a.icon}</div>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>{a.title}</div>
                <div style={{ fontSize: 12, color: "#64748b" }}>{a.detail}</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: "1px solid #f1f5f9" }}>
                <button onClick={() => likeAchievement(a.id)} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 13, color: a.liked ? "#ef4444" : "#64748b", fontWeight: 500 }}>{a.liked ? "❤️" : "🤍"} {a.likes || 0}</button>
                <button onClick={() => { if (shareTimerRef.current) clearTimeout(shareTimerRef.current); setToast(`Shared ${a.title}`); shareTimerRef.current = setTimeout(() => setToast(""), 2000); }} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 13, color: "#64748b", fontWeight: 500 }}>📤 Share</button>
                <button style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 13, color: "#64748b", fontWeight: 500 }}>💬 Comment</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: NOTIFICATIONS
// ==========================================================================
function NotificationsModule() {
  const { notifications, setNotifications, setActive, setSelectedSwimmerId } = useContext(AppContext);
  const [filter, setFilter] = useState("all");
  const filtered = notifications.filter(n => filter === "all" || (filter === "unread" ? !n.read : n.category === filter));
  const markRead = (id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  const handleClick = (n) => {
    markRead(n.id);
    if (n.swimmerId) setSelectedSwimmerId(n.swimmerId);
    if (n.route) setActive(n.route);
  };
  const unread = notifications.filter(n => !n.read).length;
  return (
    <>
      <PageHeader icon="🔔" title="Notifications" subtitle={`${unread} unread · alerts, achievements, and updates`} actions={unread > 0 && <Btn onClick={markAllRead}>Mark all read</Btn>} />
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[{ id: "all", label: "All", count: notifications.length }, { id: "unread", label: "Unread", count: unread }, { id: "alert", label: "Alerts" }, { id: "achievement", label: "Achievements" }, { id: "feedback", label: "Feedback" }].map(f => <Pill key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}{f.count !== undefined && ` (${f.count})`}</Pill>)}
      </div>
      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 60, textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>🔕</div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>No notifications</div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>You're all caught up!</div>
          </div>
        ) : filtered.map((n, i) => {
          const swimmer = n.swimmerId ? ROSTER.find(s => s.id === n.swimmerId) : null;
          const catColors = { alert: "#ef4444", achievement: "#fbbf24", feedback: "#0ea5e9", import: "#8b5cf6", reminder: "#22c55e" };
          return (
            <div key={n.id} onClick={() => handleClick(n)} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderTop: i > 0 ? "1px solid #f1f5f9" : "none", cursor: "pointer", background: !n.read ? "#fefce8" : "transparent" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: !n.read ? "#f59e0b" : "transparent", flexShrink: 0 }} />
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${catColors[n.category]}15`, color: catColors[n.category], display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{n.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: !n.read ? 700 : 500 }}>{n.title}</span>
                  <span style={{ background: `${catColors[n.category]}15`, color: catColors[n.category], padding: "1px 8px", borderRadius: 4, fontSize: 9, fontWeight: 700, textTransform: "uppercase" }}>{n.category}</span>
                </div>
                <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>{n.body}</div>
                {swimmer && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>Re: {swimmer.name}</div>}
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", textAlign: "right", minWidth: 80 }}>{n.time}</div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: FEEDBACK
// ==========================================================================
function FeedbackModule() {
  const { selectedSwimmerId, setSelectedSwimmerId, feedback, setFeedback, setToast } = useContext(AppContext);
  const sid = selectedSwimmerId || "sj";
  const swimmer = ROSTER.find(s => s.id === sid);
  const [mode, setMode] = useState("stroke");
  const [stroke, setStroke] = useState("Free");
  const [cat, setCat] = useState("Effort");
  const [text, setText] = useState("");
  const feedbackTimerRef = useRef(null);
  useEffect(() => () => { if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current); }, []);
  const submit = () => {
    if (!text.trim()) return;
    const entry = { id: Date.now(), swimmerId: sid, mode, stroke: mode === "stroke" ? stroke : undefined, cat: mode === "general" ? cat : undefined, text, date: "Just now" };
    setFeedback(prev => [entry, ...prev]);
    setText("");
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setToast(`✓ Feedback sent to ${swimmer.name}`);
    feedbackTimerRef.current = setTimeout(() => setToast(""), 2500);
  };
  const swimmerFeedback = feedback.filter(f => f.swimmerId === sid);
  return (
    <>
      <PageHeader icon="💬" title="Coach Feedback" subtitle="Stroke-level notes · general feedback · templates" />
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
        <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 600 }}>New Feedback</h3>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", marginBottom: 8 }}>Athlete</div>
            <SwimmerPicker value={sid} onChange={setSelectedSwimmerId} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", marginBottom: 8 }}>Type</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setMode("stroke")} style={{ flex: 1, padding: 10, borderRadius: 8, border: mode === "stroke" ? "2px solid #1e3a5f" : "1px solid #e2e8f0", background: mode === "stroke" ? "#f1f5f9" : "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>🏊 Stroke</button>
              <button onClick={() => setMode("general")} style={{ flex: 1, padding: 10, borderRadius: 8, border: mode === "general" ? "2px solid #1e3a5f" : "1px solid #e2e8f0", background: mode === "general" ? "#f1f5f9" : "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>📝 General</button>
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", marginBottom: 8 }}>{mode === "stroke" ? "Stroke" : "Category"}</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(mode === "stroke" ? ["Free", "Back", "Breast", "Fly", "IM"] : ["Effort", "Attitude", "Attendance", "Mental"]).map(opt => {
                const active = mode === "stroke" ? stroke === opt : cat === opt;
                return <Pill key={opt} active={active} onClick={() => mode === "stroke" ? setStroke(opt) : setCat(opt)}>{opt}</Pill>;
              })}
            </div>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} placeholder={`Write feedback for ${swimmer.firstName}...`} style={{ width: "100%", minHeight: 120, padding: 12, border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 13, fontFamily: "inherit", resize: "vertical", boxSizing: "border-box", marginBottom: 12 }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "#94a3b8" }}>{text.length} / 500</span>
            <Btn primary disabled={!text.trim()} onClick={submit}>Send Feedback</Btn>
          </div>
        </div>
        <div style={{ background: "#fff", borderRadius: 14, padding: 18, border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
          <h4 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 600 }}>🕓 Recent for {swimmer.firstName}</h4>
          {swimmerFeedback.length === 0 ? <div style={{ fontSize: 12, color: "#94a3b8" }}>No feedback yet.</div> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {swimmerFeedback.slice(0, 4).map(f => (
                <div key={f.id} style={{ padding: 10, background: "#f8fafc", borderRadius: 8, fontSize: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ background: `${swimmer.color}15`, color: swimmer.color, padding: "2px 8px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>{f.mode === "stroke" ? f.stroke : f.cat}</span>
                    <span style={{ fontSize: 10, color: "#94a3b8" }}>{f.date}</span>
                  </div>
                  <p style={{ margin: 0, color: "#475569", lineHeight: 1.4 }}>{f.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ==========================================================================
// MODULE: IMPORT
// ==========================================================================
function ImportModule() {
  const [step, setStep] = useState(1);
  const { setToast } = useContext(AppContext);
  const importTimerRef = useRef(null);
  useEffect(() => () => { if (importTimerRef.current) clearTimeout(importTimerRef.current); }, []);
  return (
    <>
      <PageHeader icon="📥" title="Meet Result Import" subtitle="Import SD3 / HY3 files or sync from USA Swimming SWIMS API" />
      <div style={{ background: "#fff", borderRadius: 12, padding: "14px 20px", border: "1px solid #e2e8f0", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {[{ n: 1, label: "Upload" }, { n: 2, label: "Metadata" }, { n: 3, label: "Preview" }, { n: 4, label: "Confirm" }].map((s, i) => (
          <div key={s.n} style={{ display: "flex", alignItems: "center", flex: i < 3 ? 1 : 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: step >= s.n ? "#1e3a5f" : "#f1f5f9", color: step >= s.n ? "#fff" : "#94a3b8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700 }}>{step > s.n ? "✓" : s.n}</div>
              <span style={{ fontSize: 12, fontWeight: step >= s.n ? 600 : 400, color: step >= s.n ? "#0f172a" : "#94a3b8" }}>{s.label}</span>
            </div>
            {i < 3 && <div style={{ flex: 1, height: 2, background: step > s.n ? "#1e3a5f" : "#f1f5f9", margin: "0 14px" }} />}
          </div>
        ))}
      </div>
      {step === 1 && (
        <div onClick={() => setStep(2)} style={{ background: "#fff", border: "2px dashed #cbd5e1", borderRadius: 16, padding: "60px 40px", textAlign: "center", cursor: "pointer" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📁</div>
          <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>Drop your meet results file here</h3>
          <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>or click to browse — supports SD3, HY3, ZIP</p>
          <Btn primary>Choose File</Btn>
        </div>
      )}
      {step === 2 && (
        <>
          <div style={{ background: "#eff6ff", borderRadius: 12, padding: 14, border: "1px solid #bfdbfe", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span style={{ fontSize: 22 }}>📄</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>BAC_Winter_Invitational_2025.sd3</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>SD3 · 284 KB · Parsed successfully</div>
              </div>
            </div>
            <span style={{ background: "#dcfce7", color: "#15803d", padding: "4px 10px", borderRadius: 4, fontSize: 11, fontWeight: 700 }}>✓ VALID</span>
          </div>
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 600 }}>Parse Summary</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              {[["Sessions", 6], ["Results", 42], ["Swimmers", 6], ["Events", 11]].map(([l, v]) => (
                <div key={l} style={{ background: "#f8fafc", borderRadius: 8, padding: 12, textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 700, color: "#1e3a5f" }}>{v}</div><div style={{ fontSize: 11, color: "#64748b" }}>{l}</div></div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Btn onClick={() => setStep(1)}>← Back</Btn>
            <Btn primary onClick={() => setStep(3)}>Continue →</Btn>
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 16 }}>
            {[{ icon: "✓", l: "Matched", v: 11, c: "#22c55e", bg: "#dcfce7" }, { icon: "≈", l: "Fuzzy", v: 2, c: "#0ea5e9", bg: "#dbeafe" }, { icon: "⚠", l: "Duplicate", v: 1, c: "#f59e0b", bg: "#fef3c7" }, { icon: "?", l: "Unmatched", v: 2, c: "#8b5cf6", bg: "#ede9fe" }, { icon: "✗", l: "Error", v: 1, c: "#ef4444", bg: "#fee2e2" }].map(s => (
              <div key={s.l} style={{ background: s.bg, borderRadius: 10, padding: "12px 14px", border: `1px solid ${s.c}33` }}>
                <div style={{ fontSize: 11, color: s.c, fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>{s.icon} {s.l}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: s.c }}>{s.v}</div>
              </div>
            ))}
          </div>
          <div style={{ background: "#fff", borderRadius: 14, padding: 18, border: "1px solid #e2e8f0", marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600 }}>Sample Results</h3>
            {[{ name: "JENKINS, SARAH", event: "100 Free", time: "50.82", status: "Matched", color: "#22c55e", flag: "PB" }, { name: "CHEN, MARCUS", event: "100 Fly", time: "53.85", status: "Matched", color: "#22c55e", flag: "PB" }, { name: "WILSON, EMMA J", event: "200 Back", time: "2:05.30", status: "Fuzzy (94%)", color: "#0ea5e9", flag: "" }, { name: "PATEL, RIYA", event: "100 Free", time: "58.40", status: "Unmatched", color: "#8b5cf6", flag: "" }].map((r, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", padding: "10px 0", borderTop: i > 0 ? "1px solid #f1f5f9" : "none", fontSize: 13 }}>
                <span style={{ background: r.color, color: "#fff", width: 22, height: 22, borderRadius: 4, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, marginRight: 12 }}>✓</span>
                <div style={{ flex: 1, fontWeight: 600 }}>{r.name}</div>
                <div style={{ flex: 1, color: "#475569" }}>{r.event}</div>
                <div style={{ width: 80, textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>{r.time}</div>
                <div style={{ width: 60, textAlign: "right" }}>{r.flag && <span style={{ background: "#dcfce7", color: "#15803d", padding: "2px 6px", borderRadius: 3, fontSize: 10, fontWeight: 700 }}>{r.flag}</span>}</div>
                <div style={{ width: 110, textAlign: "right", fontSize: 11, color: r.color, fontWeight: 600 }}>{r.status}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Btn onClick={() => setStep(2)}>← Back</Btn>
            <Btn primary onClick={() => setStep(4)}>Continue to Confirm →</Btn>
          </div>
        </>
      )}
      {step === 4 && (
        <div style={{ background: "linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)", borderRadius: 16, padding: 40, border: "1px solid #bbf7d0", textAlign: "center" }}>
          <div style={{ fontSize: 64, marginBottom: 12 }}>✅</div>
          <h2 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 700, color: "#15803d" }}>Import Complete!</h2>
          <p style={{ margin: "0 0 24px", fontSize: 14, color: "#166534" }}>13 results imported · 6 new PBs celebrated</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <Btn primary onClick={() => { setStep(1); if (importTimerRef.current) clearTimeout(importTimerRef.current); setToast("Ready for next import"); importTimerRef.current = setTimeout(() => setToast(""), 2000); }}>Import Another</Btn>
          </div>
        </div>
      )}
    </>
  );
}

// ==========================================================================
// MODULE: PARENT VIEW
// ==========================================================================
function ParentModule() {
  const { selectedSwimmerId, achievements } = useContext(AppContext);
  const [view, setView] = useState("home");
  const child = ROSTER.find(s => s.id === selectedSwimmerId) || ROSTER[0];
  const parentName = child.parents?.[0]?.split(" ")[0] || "Parent";
  const swims = useMemo(() => generateSeries(child).slice(-8), [child]);
  const latestAchievement = achievements.find(a => a.swimmerId === child.id) || null;
  const swimImprovement = swims.length >= 2 ? (swims[0].time - swims[swims.length - 1].time).toFixed(2) : null;
  return (
    <>
      <PageHeader icon="📱" title="Parent Dashboard Preview" subtitle="Mobile-first persona view · simplified analytics, feedback inbox, PB celebrations" />
      <div style={{ display: "flex", justifyContent: "center", padding: 20 }}>
        <div style={{ width: 380, height: 720, background: "#fff", borderRadius: 32, overflow: "hidden", position: "relative", boxShadow: "0 20px 60px rgba(0,0,0,0.15), 0 0 0 6px #1e293b" }}>
          <div style={{ height: 32, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 20px", fontSize: 12, fontWeight: 600 }}>
            <span>9:41</span>
            <span style={{ fontSize: 13 }}>🌊</span>
            <span style={{ fontSize: 11 }}>📶 🔋</span>
          </div>
          <div style={{ height: "calc(100% - 32px - 68px)", overflowY: "auto" }}>
            {view === "home" && (
              <>
                <div style={{ background: "linear-gradient(135deg, #0f2442 0%, #1e3a5f 100%)", color: "#fff", padding: "16px 18px 60px" }}>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>Good morning,</div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{parentName}</div>
                  <div style={{ background: "rgba(255,255,255,0.15)", borderRadius: 12, padding: 10, display: "flex", gap: 10, alignItems: "center" }}>
                    <Avatar swimmer={child} size={28} />
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{child.firstName}</div>
                      <div style={{ fontSize: 10, color: "#94a3b8" }}>Age {child.age}</div>
                    </div>
                  </div>
                </div>
                <div style={{ padding: "0 14px", marginTop: -50 }}>
                  {latestAchievement ? (
                    <div style={{ background: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)", borderRadius: 16, padding: 16, color: "#fff", boxShadow: "0 10px 30px rgba(251,191,36,0.35)" }}>
                      <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.9, marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>{latestAchievement.icon} Latest Achievement</div>
                      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{latestAchievement.title}</div>
                      <div style={{ fontSize: 12, opacity: 0.9 }}>{latestAchievement.detail}</div>
                    </div>
                  ) : (
                    <div style={{ background: "#f1f5f9", borderRadius: 16, padding: 16, textAlign: "center" }}>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>No achievements yet this season</div>
                    </div>
                  )}
                </div>
                <div style={{ padding: 14 }}>
                  <h3 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700 }}>📈 Progress at a glance</h3>
                  <div style={{ background: "#fff", borderRadius: 12, padding: 12, border: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{child.topEvent}</span>
                      {swimImprovement !== null && (
                        <span style={{ fontSize: 11, color: parseFloat(swimImprovement) >= 0 ? "#22c55e" : "#ef4444", fontWeight: 700 }}>
                          {parseFloat(swimImprovement) >= 0 ? "−" : "+"}{Math.abs(parseFloat(swimImprovement)).toFixed(2)}s
                        </span>
                      )}
                    </div>
                    <ResponsiveContainer width="100%" height={50}>
                      <LineChart data={swims}>
                        <YAxis reversed hide domain={["dataMin - 0.5", "dataMax + 0.5"]} />
                        <Line type="monotone" dataKey="time" stroke={child.color} strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
            {view === "feedback" && (
              <div style={{ padding: 16 }}>
                <h2 style={{ margin: "0 0 16px", fontSize: 20, fontWeight: 700 }}>💬 Coach's Notes</h2>
                <div style={{ background: "linear-gradient(135deg, #fefce8 0%, #fff 100%)", borderRadius: 12, padding: 14, border: "1px solid #fde68a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ background: "#dcfce7", color: "#15803d", padding: "2px 10px", borderRadius: 999, fontSize: 10, fontWeight: 700 }}>🏊 FREESTYLE</span>
                    <span style={{ background: "#ef4444", color: "#fff", padding: "2px 8px", borderRadius: 999, fontSize: 9, fontWeight: 700 }}>NEW</span>
                  </div>
                  <p style={{ margin: "0 0 8px", fontSize: 12, lineHeight: 1.5 }}>Great rhythm on the 100. Keep working that early vertical forearm. Really proud of your race execution this weekend.</p>
                  <div style={{ fontSize: 10, color: "#64748b" }}>— Coach Mike · 2 days ago</div>
                </div>
              </div>
            )}
            {view === "celebrate" && (
              <div style={{ padding: 16 }}>
                <div style={{ background: "linear-gradient(135deg, #fbbf24 0%, #ef4444 100%)", borderRadius: 16, padding: 20, color: "#fff", textAlign: "center" }}>
                  <div style={{ fontSize: 48, marginBottom: 6 }}>🎉</div>
                  <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Keep going, {child.firstName}!</div>
                  <div style={{ fontSize: 11, opacity: 0.9 }}>4 wins this season</div>
                </div>
              </div>
            )}
          </div>
          <nav style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #e2e8f0", display: "flex", padding: "6px 0 14px" }}>
            {[{ id: "home", icon: "🏠", l: "Home" }, { id: "feedback", icon: "💬", l: "Coach" }, { id: "celebrate", icon: "🏆", l: "Wins" }].map(b => (
              <button key={b.id} onClick={() => setView(b.id)} style={{ flex: 1, background: "transparent", border: "none", padding: "6px 4px", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, cursor: "pointer", color: view === b.id ? "#1e3a5f" : "#94a3b8" }}>
                <span style={{ fontSize: 20 }}>{b.icon}</span>
                <span style={{ fontSize: 9, fontWeight: view === b.id ? 700 : 500 }}>{b.l}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}

// ==========================================================================
// DEFAULTS & ROOT
// ==========================================================================
const DEFAULT_FEEDBACK = [
  { id: 1, swimmerId: "sj", mode: "stroke", stroke: "Free", text: "Great rhythm on the 100. Keep working that early vertical forearm.", date: "2 days ago" },
  { id: 2, swimmerId: "mc", mode: "stroke", stroke: "Fly", text: "Underwater kicks looking strong — 4 dolphin kicks per breakout.", date: "3 days ago" },
];

const DEFAULT_ACHIEVEMENTS = [
  { id: 1, swimmerId: "sj", type: "PB", title: "New PB in 100 Free!", detail: "50.82 — beat previous by 0.58s", date: "2 days ago", icon: "🏆", color: "#fbbf24", likes: 8, liked: false },
  { id: 2, swimmerId: "mc", type: "STANDARD", title: "Junior Nationals cut", detail: "100 Fly · 53.85", date: "3 days ago", icon: "⭐", color: "#8b5cf6", likes: 12, liked: false },
  { id: 3, swimmerId: "at", type: "PB", title: "New PB in 50 Free!", detail: "24.18 — beat previous by 0.27s", date: "5 days ago", icon: "🏆", color: "#fbbf24", likes: 6, liked: false },
  { id: 4, swimmerId: "sj", type: "BADGE", title: "Perfect Attendance", detail: "30 days straight", date: "1 week ago", icon: "🎖️", color: "#10b981", likes: 4, liked: false },
  { id: 5, swimmerId: "ew", type: "STANDARD", title: "Futures cut", detail: "200 Back · 2:05.30", date: "1 week ago", icon: "⭐", color: "#0ea5e9", likes: 9, liked: false },
  { id: 6, swimmerId: "mc", type: "PB", title: "New PB in 200 Fly!", detail: "1:58.12 — beat previous by 1.20s", date: "2 weeks ago", icon: "🏆", color: "#fbbf24", likes: 11, liked: false },
];

const DEFAULT_NOTIFICATIONS = [
  { id: 1, category: "alert", icon: "⚠️", title: "Regression detected: James Lee", body: "Times trending up over last 4 swims. Attendance dropped to 72%.", time: "2h ago", read: false, swimmerId: "jl", route: "ai" },
  { id: 2, category: "achievement", icon: "🏆", title: "Sarah set a new PB", body: "100 Free · 50.82 — qualified for Sectionals", time: "2h ago", read: false, swimmerId: "sj", route: "achievements" },
  { id: 3, category: "achievement", icon: "⭐", title: "Marcus hit Junior Nats cut", body: "100 Fly · 53.85", time: "3h ago", read: false, swimmerId: "mc", route: "standards" },
  { id: 4, category: "feedback", icon: "💬", title: "Parent reply from Linda Jenkins", body: "Thank you for the update on Sarah! She's been working hard.", time: "5h ago", read: true, swimmerId: "sj", route: "feedback" },
  { id: 5, category: "import", icon: "📥", title: "Meet results imported", body: "BAC Winter Invitational · 42 results, 6 new PBs", time: "Yesterday", read: true, route: "import" },
  { id: 6, category: "reminder", icon: "📅", title: "State Qualifiers in 8 days", body: "Confirm event entries by Friday", time: "Yesterday", read: false, route: "events" },
  { id: 7, category: "alert", icon: "⚠️", title: "Plateau detected: Emma Wilson", body: "200 Back times stable for 8 swims. Consider training variation.", time: "2 days ago", read: true, swimmerId: "ew", route: "ai" },
];

function ActiveModule({ active }) {
  switch (active) {
    case "home":          return <HomeModule />;
    case "team":          return <TeamModule />;
    case "analytics":     return <AnalyticsModule />;
    case "standards":     return <StandardsModule />;
    case "ai":            return <AIEngineModule />;
    case "compare":       return <CompareModule />;
    case "training":      return <TrainingModule />;
    case "events":        return <EventsModule />;
    case "achievements":  return <AchievementsModule />;
    case "notifications": return <NotificationsModule />;
    case "feedback":      return <FeedbackModule />;
    case "import":        return <ImportModule />;
    case "parent":        return <ParentModule />;
    default:              return <HomeModule />;
  }
}

export default function App() {
  const [active, setActive] = useState(_initialPrefs?.active || "home");
  const [collapsed, setCollapsed] = useState(_initialPrefs?.collapsed || false);
  const [selectedSwimmerId, setSelectedSwimmerId] = useState(_initialPrefs?.selectedSwimmerId ?? null);
  const [feedback, setFeedback] = useState(() => loadState("swimpulse:feedback", DEFAULT_FEEDBACK));
  const [achievements, setAchievements] = useState(() => loadState("swimpulse:achievements", DEFAULT_ACHIEVEMENTS));
  const [notifications, setNotifications] = useState(() => loadState("swimpulse:notifications", DEFAULT_NOTIFICATIONS));
  const [toast, setToast] = useState("");
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const toastTimerRef = useRef(null);

  useEffect(() => { saveState("swimpulse:prefs", { active, collapsed, selectedSwimmerId }); }, [active, collapsed, selectedSwimmerId]);
  useEffect(() => { saveState("swimpulse:feedback", feedback); }, [feedback]);
  useEffect(() => { saveState("swimpulse:achievements", achievements); }, [achievements]);
  useEffect(() => { saveState("swimpulse:notifications", notifications); }, [notifications]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const resetData = () => setShowResetConfirm(true);

  const confirmReset = () => {
    setShowResetConfirm(false);
    deleteState("swimpulse:prefs");
    deleteState("swimpulse:feedback");
    deleteState("swimpulse:achievements");
    deleteState("swimpulse:notifications");
    setFeedback(DEFAULT_FEEDBACK);
    setAchievements(DEFAULT_ACHIEVEMENTS);
    setNotifications(DEFAULT_NOTIFICATIONS);
    setActive("home");
    setSelectedSwimmerId(null);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast("✓ Data reset");
    toastTimerRef.current = setTimeout(() => setToast(""), 2000);
  };

  useEffect(() => () => { if (toastTimerRef.current) clearTimeout(toastTimerRef.current); }, []);

  const ctx = useMemo(
    () => ({ active, setActive, selectedSwimmerId, setSelectedSwimmerId, feedback, setFeedback, achievements, setAchievements, notifications, setNotifications, toast, setToast }),
    [active, selectedSwimmerId, feedback, achievements, notifications, toast]
  );

  return (
    <AppContext.Provider value={ctx}>
      <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', -apple-system, sans-serif", background: "#f8fafc", color: "#0f172a", overflow: "hidden" }}>
        {showResetConfirm && <ConfirmModal message="Reset all saved data? This cannot be undone." onConfirm={confirmReset} onCancel={() => setShowResetConfirm(false)} />}
        <Sidebar active={active} setActive={setActive} collapsed={collapsed} setCollapsed={setCollapsed} unreadCount={unreadCount} onReset={resetData} />
        <main style={{ flex: 1, overflowY: "auto", padding: 24, position: "relative" }}>
          <ActiveModule active={active} />
          {toast && (
            <div style={{ position: "fixed", bottom: 24, right: 24, background: "#0f172a", color: "#fff", padding: "12px 18px", borderRadius: 10, fontSize: 13, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,0.2)", zIndex: 100 }}>{toast}</div>
          )}
        </main>
      </div>
    </AppContext.Provider>
  );
}
