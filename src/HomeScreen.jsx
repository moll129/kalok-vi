
import React, { useEffect, useState } from "react";

const ranks = [
  [0, "Untrained Boyfriend", "🐀"],
  [500, "Certified Good Boy", "🐕"],
  [1500, "Professional Simp", "🦶"],
  [3000, "Down Bad Criminal", "🧎"],
  [5000, "Captain of the Moll Mafia", "🏴‍☠️"],
  [10000, "Girlfriend's Financial Victim", "💳"],
  [20000, "Wanted for Excessive Simping", "🚨"],
  [35000, "Legally Husband Material", "💍"],
  [50000, "Serving a Life Sentence with Moll", "⛓️"],
  [100000, "Supreme Leader of Mollok", "👑"]
];

const pink = "#ff49b6";

const panel = {
  background: "#171020",
  border: "1px solid #75416b",
  borderRadius: 16,
  padding: 16,
  marginBottom: 14,
  color: "#fff"
};

const small = {
  color: "#c9a5ce",
  fontSize: 12
};

function londonDay() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const p = Object.fromEntries(
    parts.map(x => [x.type, x.value])
  );

  return `${p.year}-${p.month}-${p.day}`;
}

export default function HomeScreen({
  supabase,
  isAdmin,
  playerId,
  earned = 0,
  setTab,
  pendingMissions = 0,
  pendingComplaints = 0
}) {
  const [girlfriend, setGirlfriend] = useState(null);
  const [pet, setPet] = useState(null);
  const [care, setCare] = useState(null);
  const [events, setEvents] = useState([]);
  const [today, setToday] = useState(londonDay());
  const [error, setError] = useState("");

  async function load() {
    const day = londonDay();

    setToday(day);

    const [g, k, c, e] = await Promise.all([
      supabase.from("girlfriend_status")
        .select("*").eq("id", 1).maybeSingle(),

      supabase.from("kiki_pets")
        .select("*").eq("player_id", playerId)
        .maybeSingle(),

      supabase.from("kiki_daily_care")
        .select("*").eq("player_id", playerId)
        .eq("care_date", day).maybeSingle(),

      supabase.from("couple_countdowns")
        .select("*")
    ]);

    if (!g.error) setGirlfriend(g.data);
    if (!k.error) setPet(k.data);
    if (!c.error) setCare(c.data);
    if (!e.error) setEvents(e.data || []);

    const problem = g.error || k.error ||
      c.error || e.error;

    setError(problem ? problem.message : "");
  }

  useEffect(() => {
    load();

    const timer = setInterval(load, 10000);

    return () => clearInterval(timer);
  }, [supabase, playerId]);

  let rankIndex = 0;

  ranks.forEach((rank, index) => {
    if (earned >= rank[0]) rankIndex = index;
  });

  const rank = ranks[rankIndex];
  const next = ranks[rankIndex + 1];

  const progress = next
    ? Math.max(0, Math.min(100,
        (earned - rank[0]) /
        (next[0] - rank[0]) * 100
      ))
    : 100;

  const stars = Math.ceil((rankIndex + 1) / 2);

  const completed = Boolean(
    care?.fed && care?.played && care?.stroked
  );

  const nextEvent = events.map(event => {
    let date = event.event_date;

    if (event.repeat_yearly) {
      let year = Math.max(
        Number(today.slice(0, 4)),
        Number(date.slice(0, 4))
      );

      function annual(y) {
        const month = Number(date.slice(5, 7));
        const day = Math.min(
          Number(date.slice(8, 10)),
          new Date(Date.UTC(y, month, 0)).getUTCDate()
        );

        return `${y}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
      }

      let candidate = annual(year);

      if (candidate < today) {
        candidate = annual(year + 1);
      }

      date = candidate;
    }

    return { ...event, date };
  }).filter(e => e.date >= today)
    .sort((a, b) =>
      `${a.date} ${a.event_time}`.localeCompare(
        `${b.date} ${b.event_time}`
      )
    )[0];

  const days = nextEvent
    ? Math.round((
        Date.parse(nextEvent.date) -
        Date.parse(today)
      ) / 86400000)
    : 0;

  const tiles = [
    ["🎯", "Missions", "Earn XP", "missions"],
    ["🗺️", "Map", "Explore", "map"],
    ["🛍️", "Black Market", "Spend XP", "shop"],
    ["🪪", "Licence", "Your identity", "licence"],
    ["🎰", "Casino", "Daily spin", "casino"],
    ["🐈‍⬛", "Kiki", "Pet care", "kiki"],
    ["💗", "Girlfriend", "Live status", "status"],
    ["⏳", "Countdown", "Our dates", "countdown"],
    ["🚨", "Complaints", "Report a crime", "complaints"]
  ];

  if (isAdmin) {
    tiles.push([
      "👑", "Moll HQ", "Mission control", "admin"
    ]);
  }

  return (
    <div>

      <div style={{
        ...panel,
        border: "1px solid #ff49b6",
        background: "linear-gradient(145deg,#492044,#171020)",
        textAlign: "center",
        padding: "28px 12px",
        boxShadow: "0 0 18px #ff49b622"
      }}>

        <div style={{
          ...small,
          letterSpacing: 3
        }}>
          WELCOME TO
        </div>

        <div style={{
          fontSize: 28,
          fontWeight: 1000,
          lineHeight: 1,
          textTransform: "lowercase",
          textShadow: "3px 3px #000",
          marginTop: 14
        }}>
          grand theft
        </div>

        <div style={{
          fontSize: 42,
          fontWeight: 1000,
          color: pink,
          lineHeight: 1.1,
          textShadow: "3px 3px #000"
        }}>
          MOLLOK VI
        </div>

        <p style={{
          ...small,
          letterSpacing: 2
        }}>
          THE GIRLFRIEND CHRONICLES
        </p>

        <div style={{
          color: "#65ff9b",
          fontSize: 11
        }}>
          ● {isAdmin
            ? "MISSION CONTROL ONLINE"
            : "PLAYER CONNECTED"}
        </div>

      </div>

      <div style={panel}>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 14
        }}>

          <img
  src={isAdmin ? "/moll.png" : "/kalok.png"}
  alt={isAdmin ? "Moll" : "Kalok"}
  style={{
    width: 110,
    height: 110,
    objectFit: "cover",
    borderRadius: 14,
    border: "2px solid #ff49b6",
    boxShadow: "0 0 18px #ff49b655",
    flexShrink: 0
  }}
/>

          <div>
            <div style={small}>
              {isAdmin
                ? "WELCOME BACK, BOSS"
                : "WELCOME BACK, PLAYER"}
            </div>

            <h2 style={{
              color: pink,
              margin: "4px 0"
            }}>
              {isAdmin ? "MOLL" : "KALOK"}
            </h2>

            <b>{isAdmin
              ? "Moll Mafia Commander"
              : rank[1]}</b>

            {!isAdmin && (
              <div style={{
                color: "#ffd166",
                fontSize: 23,
                letterSpacing: 3
              }}>
                {"★".repeat(stars)}
                {"☆".repeat(5 - stars)}
              </div>
            )}

          </div>

        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
          marginTop: 18
        }}>

          <div style={{
            background: "#2c1937",
            borderRadius: 10,
            padding: 12
          }}>
            <div style={small}>
              {isAdmin ? "PLAYER XP" : "LIFETIME XP"}
            </div>
            <h2 style={{
              color: pink,
              margin: "6px 0"
            }}>
              {earned.toLocaleString()}
            </h2>
          </div>

          <div style={{
            background: "#2c1937",
            borderRadius: 10,
            padding: 12
          }}>
            <div style={small}>PLAYER LEVEL</div>
            <h2 style={{
              color: pink,
              margin: "6px 0"
            }}>
              {rankIndex + 1} / 10
            </h2>
          </div>

        </div>

        <p style={small}>
          {next
            ? `Next rank: ${next[1]}`
            : "Maximum rank achieved!"}
        </p>

        <div style={{
          background: "#35283d",
          height: 12,
          borderRadius: 10,
          overflow: "hidden"
        }}>
          <div style={{
            background: "linear-gradient(90deg,#a855f7,#ff49b6)",
            height: "100%",
            width: `${progress}%`,
            borderRadius: 10
          }} />
        </div>

        <p style={small}>
          {next
            ? `${(next[0] - earned).toLocaleString()} XP until promotion`
            : "Supreme Leader status unlocked"}
        </p>

      </div>

      {isAdmin && (
        <div style={panel}>
          <h3 style={{ color: pink }}>
            👑 MISSION CONTROL
          </h3>

          <p>
            📸 Pending missions: {pendingMissions}
          </p>

          <p>
            🚨 Pending complaints: {pendingComplaints}
          </p>

          <button
            className="primary wide"
            onClick={() => setTab("admin")}
          >
            OPEN MOLL HQ
          </button>
        </div>
      )}

      <div style={panel}>

        <div style={small}>
          💗 LIVE GIRLFRIEND STATUS
        </div>

        {girlfriend ? (
          <>
            <h2 style={{ color: pink }}>
              {girlfriend.mood}
            </h2>

            <p>{girlfriend.message}</p>

            <p style={small}>
              Cuddle requirement: {girlfriend.cuddles}%
            </p>

            <div style={{
              background: "#35283d",
              borderRadius: 10,
              height: 10,
              overflow: "hidden"
            }}>
              <div style={{
                background: pink,
                height: "100%",
                width: `${girlfriend.cuddles}%`
              }} />
            </div>

            <p style={small}>
              🚨 Threat: {girlfriend.threat_level}
            </p>
          </>
        ) : (
          <p>Status unavailable</p>
        )}

        <button
          className="primary wide"
          onClick={() => setTab("status")}
        >
          {isAdmin ? "UPDATE MY STATUS" : "CHECK GIRLFRIEND"}
        </button>

      </div>

      <div style={panel}>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 14
        }}>

          <img
            src="/kiki.png"
            alt="Kiki"
            style={{
              width: 90,
              height: 90,
              objectFit: "contain",
              imageRendering: "pixelated"
            }}
          />

          <div>
            <div style={small}>KIKI'S HIDEOUT</div>

            <h3 style={{ color: pink }}>
              {!pet
                ? "Kiki"
                : completed
                  ? "Daily care complete!"
                  : "Kiki needs attention!"}
            </h3>

            {pet && (
              <p style={small}>
                Mood: {pet.mood}
              </p>
            )}

          </div>

        </div>

        {pet && (
          <>
            <p>
              {care?.fed ? "✅" : "⬜"} Feed
              {"  "}
              {care?.played ? "✅" : "⬜"} Play
              {"  "}
              {care?.stroked ? "✅" : "⬜"} Stroke
            </p>

            <p style={{ color: pink }}>
              {completed
                ? "Daily checklist complete"
                : pet.holiday_mode
                  ? "Holiday mode active"
                  : "Complete care for +100 XP"}
            </p>
          </>
        )}

        <button
          className="primary wide"
          onClick={() => setTab("kiki")}
        >
          VISIT KIKI
        </button>

      </div>

      <div style={panel}>

        <div style={small}>
          ⏳ NEXT UPCOMING MEMORY
        </div>

        {nextEvent ? (
          <>
            <h2 style={{ color: pink }}>
              {nextEvent.emoji} {nextEvent.title}
            </h2>

            <div style={{
              fontSize: 36,
              fontWeight: 900,
              color: pink
            }}>
              {days === 0
                ? "TODAY!"
                : `${days} DAYS`}
            </div>

            <p>{nextEvent.message}</p>
          </>
        ) : (
          <p>No upcoming events yet.</p>
        )}

        <button
          className="primary wide"
          onClick={() => setTab("countdown")}
        >
          VIEW COUNTDOWNS
        </button>

      </div>

      <h2 style={{ color: pink }}>
        GAME MENU
      </h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(3,minmax(0,1fr))",
        gap: 8
      }}>

        {tiles.map(([emoji, title, subtitle, tab]) => (
          <button
            key={tab}
            onClick={() => setTab(tab)}
            style={{
              background: "linear-gradient(145deg,#35203f,#171020)",
              border: "1px solid #75416b",
              borderRadius: 14,
              padding: "16px 4px",
              minWidth: 0,
              color: "#fff",
              cursor: "pointer",
              textAlign: "center"
            }}
          >

            <div style={{ fontSize: 29 }}>
              {emoji}
            </div>

            <div style={{
              fontSize: 12,
              fontWeight: 800,
              marginTop: 8,
              overflowWrap: "anywhere"
            }}>
              {title}
            </div>

            <div style={{
              ...small,
              fontSize: 10,
              marginTop: 4
            }}>
              {subtitle}
            </div>

          </button>
        ))}

      </div>

      {error && (
        <p style={{ color: "#ff9b9b" }}>
          Dashboard update: {error}
        </p>
      )}

      <p style={{
        ...small,
        textAlign: "center",
        marginTop: 24
      }}>
        PROPERTY OF MOLL MAFIA HQ
        <br />
        MADE WITH LOVE AND CHAOS ♡
      </p>

    </div>
  );
}
