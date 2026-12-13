import { useEffect, useMemo, useState } from "react";
import {
  Home,
  BarChart3,
  BookOpen,
  UserRound,
  Plus,
  Save,
  Download,
  ChevronRight,
  Flame,
  CheckCircle2,
} from "lucide-react";
type E = {
  date: string;
  wake: string;
  bed: string;
  rest: number;
  japa: string;
  reading: number;
  hearing: number;
  morning: string[];
  shiksha: string;
  study: number;
  clean: boolean;
  area: boolean;
  skill: boolean;
  card: boolean;
};
type Tab = "Home" | "Reports" | "Syllabus" | "Profile";
const today = () => new Date().toISOString().slice(0, 10),
  blank = (date: string): E => ({
    date,
    wake: "04:30",
    bed: "22:00",
    rest: 60,
    japa: "09:00",
    reading: 0,
    hearing: 0,
    morning: Array(6).fill("absent"),
    shiksha: "absent",
    study: 0,
    clean: false,
    area: false,
    skill: false,
    card: true,
  });
const read = (userId: string): E[] => {
  try {
    const key = `sadhana.entries.${userId}`;
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
    // One-time migration of the old single-device prototype data to the first signed-in account.
    const legacy = localStorage.getItem("sadhana.entries");
    return legacy ? JSON.parse(legacy) : [];
  } catch {
    return [];
  }
};
const activities = [
  "Mangal Arati",
  "Narasimha Arati",
  "Tulasi Arati",
  "Sikshashtakam",
  "Japa Talk",
  "Morning SB Class",
];
const timeScore = (v: string, limits: [number, number][], fallback = -5) => {
  const [h, m] = v.split(":").map(Number),
    t = h * 60 + m;
  for (const [mins, score] of limits) if (t <= mins) return score;
  return fallback;
};
function score(e: E) {
  const wake = timeScore(e.wake, [
      [235, 25],
      [240, 20],
      [245, 15],
      [250, 10],
      [255, 5],
      [260, 0],
    ]),
    bed = timeScore(e.bed, [
      [1290, 25],
      [1305, 20],
      [1320, 15],
      [1335, 5],
      [1340, 0],
      [1350, -5],
    ]),
    rest =
      e.rest < 30
        ? 25
        : e.rest <= 60
          ? 20
          : e.rest <= 70
            ? 15
            : e.rest <= 80
              ? 10
              : e.rest <= 90
                ? 5
                : e.rest <= 100
                  ? 0
                  : -5,
    japa = timeScore(e.japa, [
      [390, 25],
      [600, 20],
      [780, 15],
      [900, 10],
      [1080, 5],
      [1260, 0],
      [1439, -5],
    ]),
    att = e.morning.reduce(
      (s, x) => s + (x === "ontime" ? 5 : x === "late" ? 2 : 0),
      0,
    ),
    sh = e.shiksha === "ontime" ? 5 : e.shiksha === "late" ? 0 : -5,
    study =
      Math.max(0, 55 - Math.max(0, 30 - e.study * 7) * 5) +
      (e.clean ? 35 : 0) +
      (e.area ? 35 : 0) +
      (e.skill ? 10 : 0) +
      (e.card ? 5 : 0);
  return {
    body: wake + bed + rest,
    soul:
      japa +
      Math.min(120, (e.reading / 270) * 120) +
      Math.min(30, (e.hearing / 180) * 30) +
      att +
      sh,
    study,
  };
}
export default function TrackerApp({ profile, onLogout }: { profile: { id: string; full_name: string; category: string; email: string; role: string }; onLogout: () => void }) {
  const [entries, setEntries] = useState<E[]>(() => read(profile.id)),
    [tab, setTab] = useState<Tab>("Home"),
    [editing, setEditing] = useState(false),
    [draft, setDraft] = useState<E>(blank(today())),
    [name, setName] = useState(
      profile.full_name || "Your Name",
    ),
    [level, setLevel] = useState(
      profile.category || "Arjun",
    ),
    [toast, setToast] = useState("");
  useEffect(
    () => localStorage.setItem(`sadhana.entries.${profile.id}`, JSON.stringify(entries)),
    [entries, profile.id],
  );
  useEffect(() => {
    setName(profile.full_name || "Your Name");
    setLevel(profile.category || "Arjun");
    localStorage.setItem("sadhana.name", profile.full_name || "Your Name");
    localStorage.setItem("sadhana.level", profile.category || "Arjun");
  }, [profile.full_name, profile.category]);
  const days = useMemo(() => {
    const d = new Date(),
      s = new Date(d);
    s.setDate(d.getDate() - d.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const x = new Date(s);
      x.setDate(s.getDate() + i);
      return x.toISOString().slice(0, 10);
    });
  }, []);
  const week = days
      .map((d) => entries.find((e) => e.date === d))
      .filter(Boolean) as E[],
    target =
      level === "Arjun"
        ? { r: 270, h: 180 }
        : level === "Bhim"
          ? { r: 300, h: 210 }
          : { r: 330, h: 240 };
  const sum = week.reduce(
    (a, e) => {
      const s = score(e);
      return {
        body: a.body + s.body,
        soul: a.soul + s.soul,
        study: a.study + s.study,
        read: a.read + e.reading,
        hear: a.hear + e.hearing,
      };
    },
    { body: 0, soul: 0, study: 0, read: 0, hear: 0 },
  );
  function open(d = today()) {
    const e = entries.find((x) => x.date === d);
    setDraft(e ? { ...e } : blank(d));
    setEditing(true);
  }
  function save() {
    setEntries((a) =>
      [...a.filter((x) => x.date !== draft.date), draft].sort((x, y) =>
        x.date.localeCompare(y.date),
      ),
    );
    setEditing(false);
    setToast("Daily entry saved");
    setTimeout(() => setToast(""), 2400);
  }
  function exportCsv() {
    const rows = [
      [
        "Date",
        "Wake",
        "Bed",
        "Rest",
        "Japa time",
        "Reading minutes",
        "Hearing minutes",
        "Morning statuses",
        "Shiksha",
        "Study hours",
      ],
      ...entries.map((e) => [
        e.date,
        e.wake,
        e.bed,
        e.rest,
        e.japa,
        e.reading,
        e.hearing,
        e.morning.join("|"),
        e.shiksha,
        e.study,
      ]),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }),
    );
    a.download = "sadhana-report.csv";
    a.click();
  }
  const nav = [
    ["Home", Home],
    ["Reports", BarChart3],
    ["Syllabus", BookOpen],
    ["Profile", UserRound],
  ] as const;
  const field = (label: string, node: React.ReactNode) => (
    <label className="field">
      {label}
      {node}
    </label>
  );
  return (
    <div className="app">
      <header>
        <b className="om">ॐ</b>
        <div>
          <b>SĀDHANA TRACKER</b>
          <small>Daily spiritual practice</small>
        </div>
      </header>
      <main>
        {editing ? (
          <>
            <div className="title">
              <button onClick={() => setEditing(false)}>←</button>
              <div>
                <h1>Daily Sādhana Entry</h1>
                <small>Record your daily practice</small>
              </div>
            </div>
            <section className="card">
              {field(
                "Date",
                <input
                  type="date"
                  max={today()}
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />,
              )}
            </section>
            <h2>Soul Score</h2>
            <section className="card">
              <h3>Morning Program</h3>
              {activities.map((a, i) => (
                <label className="check" key={a}>
                  {a}
                  <select
                    value={draft.morning[i]}
                    onChange={(e) => {
                      const m = [...draft.morning];
                      m[i] = e.target.value;
                      setDraft({ ...draft, morning: m });
                    }}
                  >
                    <option value="ontime">On time</option>
                    <option value="late">Late</option>
                    <option value="absent">Absent</option>
                  </select>
                </label>
              ))}
              <h3>Chanting</h3>
              {field(
                "Japa completion time",
                <input
                  type="time"
                  value={draft.japa}
                  onChange={(e) => setDraft({ ...draft, japa: e.target.value })}
                />,
              )}
              <h3>Book Reading</h3>
              {field(
                "Śrīla Prabhupāda book reading (minutes)",
                <input
                  type="number"
                  min="0"
                  value={draft.reading}
                  onChange={(e) =>
                    setDraft({ ...draft, reading: +e.target.value })
                  }
                />,
              )}
              <h3>Hearing</h3>
              {field(
                "Prescribed lecture hearing (minutes)",
                <input
                  type="number"
                  min="0"
                  value={draft.hearing}
                  onChange={(e) =>
                    setDraft({ ...draft, hearing: +e.target.value })
                  }
                />,
              )}
              <h3>Shikshashtakam Reporting</h3>
              <select
                value={draft.shiksha}
                onChange={(e) =>
                  setDraft({ ...draft, shiksha: e.target.value })
                }
              >
                <option value="ontime">On time</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
              </select>
            </section>
            <h2>Body Score</h2>
            <section className="card two">
              {field(
                "Wake up time",
                <input
                  type="time"
                  value={draft.wake}
                  onChange={(e) => setDraft({ ...draft, wake: e.target.value })}
                />,
              )}
              {field(
                "To bed time",
                <input
                  type="time"
                  value={draft.bed}
                  onChange={(e) => setDraft({ ...draft, bed: e.target.value })}
                />,
              )}
              {field(
                "Day rest (minutes)",
                <input
                  type="number"
                  value={draft.rest}
                  onChange={(e) =>
                    setDraft({ ...draft, rest: +e.target.value })
                  }
                />,
              )}
            </section>
            <h2>Studies & Cleanliness</h2>
            <section className="card">
              {field(
                "Study hours today",
                <input
                  type="number"
                  step=".5"
                  value={draft.study}
                  onChange={(e) =>
                    setDraft({ ...draft, study: +e.target.value })
                  }
                />,
              )}
              {(
                [
                  ["Cleanliness", draft.clean, "clean"],
                  ["Cleaning allotted area", draft.area, "area"],
                  ["Skill learning", draft.skill, "skill"],
                  ["Filling Sādhana Card", draft.card, "card"],
                ] as const
              ).map(([label, val, key]) => (
                <label className="check" key={key}>
                  {label}
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) =>
                      setDraft({ ...draft, [key]: e.target.checked })
                    }
                  />
                </label>
              ))}
            </section>
            <button className="primary" onClick={save}>
              <Save /> Save daily entry
            </button>
          </>
        ) : tab === "Home" ? (
          <>
            <section className="hero">
              <small>Hare Krishna!</small>
              <h1>{name}</h1>
              <p>Your spiritual journey, one day at a time.</p>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </section>
            <button className="primary" onClick={() => open()}>
              <Plus /> Fill Your Sādhana Scores!
            </button>
            <section className="card">
              <h3>Weekly Progress</h3>
              <div className="days">
                {days.map((d) => (
                  <button
                    key={d}
                    className={entries.some((e) => e.date === d) ? "done" : ""}
                    onClick={() => open(d)}
                  >
                    <small>
                      {new Date(d + "T12:00:00")
                        .toLocaleDateString(undefined, { weekday: "short" })
                        .slice(0, 1)}
                    </small>
                    <b>{new Date(d + "T12:00:00").getDate()}</b>
                  </button>
                ))}
              </div>
              <small>{week.length} of 7 days recorded</small>
            </section>
            <div className="stats">
              <section className="card">
                <Flame />
                <b>{entries.reduce((s, e) => s + e.reading * 0, 0)}</b>
                <small>
                  Japa rounds (round count can be added once confirmed)
                </small>
              </section>
              <section className="card">
                <BookOpen />
                <b>
                  {entries.reduce((s, e) => s + e.reading + e.hearing, 0)} min
                </b>
                <small>Reading + hearing</small>
              </section>
            </div>
            <section className="card">
              <h3>Recent entries</h3>
              {[...entries]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 5)
                .map((e) => (
                  <button
                    className="recent"
                    key={e.date}
                    onClick={() => open(e.date)}
                  >
                    {e.date}
                    <span>
                      {(score(e).body + score(e).soul + score(e).study).toFixed(
                        1,
                      )}{" "}
                      marks
                    </span>
                    <ChevronRight />
                  </button>
                ))}
            </section>
          </>
        ) : tab === "Reports" ? (
          <>
            <div className="title">
              <div>
                <h1>Weekly Report</h1>
                <small>Daily marks and weekly totals</small>
              </div>
              <button onClick={exportCsv}>
                <Download />
              </button>
            </div>
            <section className="card">
              {field(
                "Devotee category",
                <select
                  value={level}
                  onChange={(e) => {
                    setLevel(e.target.value);
                    localStorage.setItem("sadhana.level", e.target.value);
                  }}
                >
                  <option>Arjun</option>
                  <option>Bhim</option>
                  <option>Yud</option>
                </select>,
              )}
              <small>
                {days[0]} — {days[6]}
              </small>
              <div className="total">
                {(sum.body + sum.soul + sum.study).toFixed(1)} / 1125{" "}
                <span>
                  {(((sum.body + sum.soul + sum.study) / 1125) * 100).toFixed(
                    1,
                  )}
                  %
                </span>
              </div>
            </section>
            <ReportGroup
              title="BODY"
              rows={["Wake up", "Day Rest", "To Bed"]}
              values={[sum.body.toFixed(1), "Max 525"]}
            />
            <ReportGroup
              title="SOUL"
              rows={[
                "Japa",
                "Book Reading",
                "Lecture Hearing",
                "Mangal Arati + NA + TA",
                "Morning Class",
                "Shikshashtakam Reporting",
              ]}
              values={[
                `Reading ${sum.read}/${target.r} min`,
                `Hearing ${sum.hear}/${target.h} min`,
                `Score ${sum.soul.toFixed(1)}/430`,
              ]}
            />
            <ReportGroup
              title="STUDIES AND CLEANLINESS"
              rows={[
                "Study Target",
                "Cleanliness",
                "Cleaning Allotted Area",
                "Skill Learning",
                "Filling Sādhana Card",
              ]}
              values={[`Score ${sum.study.toFixed(1)}/170`]}
            />
            <button className="secondary" onClick={exportCsv}>
              <Download /> Export weekly CSV
            </button>
          </>
        ) : tab === "Syllabus" ? (
          <>
            <h1>Vani Syllabus</h1>
            <section className="card">
              Syllabus content and completion rules will be added when confirmed
              from the reference application.
            </section>
          </>
        ) : (
          <>
            <h1>Profile</h1>
            <section className="card">
              {field(
                "Display name",
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    localStorage.setItem("sadhana.name", e.target.value);
                  }}
                />,
              )}
              {field(
                "Devotee category",
                <select
                  value={level}
                  onChange={(e) => {
                    setLevel(e.target.value);
                    localStorage.setItem("sadhana.level", e.target.value);
                  }}
                >
                  <option>Arjun</option>
                  <option>Bhim</option>
                  <option>Yud</option>
                </select>,
              )}
              <div className="account-meta">
                <span>Signed in as</span>
                <strong>{profile.email}</strong>
                <span>Account type: {profile.role === "admin" ? "Super Admin" : "User"}</span>
              </div>
              <small>
                Your Sādhana entries are currently stored in this browser. Cloud
                synchronization will be connected separately.
              </small>
              <button className="logout-button" onClick={onLogout}>Sign out</button>
            </section>
          </>
        )}
      </main>
      <nav>
        {nav.map(([n, I]) => (
          <button
            className={tab === n ? "active" : ""}
            key={n}
            onClick={() => setTab(n)}
          >
            <I />
            <small>{n}</small>
          </button>
        ))}
      </nav>
      {toast && (
        <div className="toast">
          <CheckCircle2 />
          {toast}
        </div>
      )}
    </div>
  );
}
function ReportGroup({
  title,
  rows,
  values,
}: {
  title: string;
  rows: string[];
  values: string[];
}) {
  return (
    <section className="card">
      <h3>{title}</h3>
      {rows.map((r) => (
        <div className="reportrow" key={r}>
          {r}
          <span>{values[rows.indexOf(r)] || "See daily entries"}</span>
        </div>
      ))}
    </section>
  );
}
