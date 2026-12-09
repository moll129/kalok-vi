import React, { useEffect, useState, useRef } from "react";

const ranks = [
  { xp: 0, name: "Untrained Boyfriend", emoji: "🐀", color: "#94a3b8" },
  { xp: 500, name: "Certified Good Boy", emoji: "🐕", color: "#22c55e" },
  { xp: 1500, name: "Professional Simp", emoji: "🦶", color: "#60a5fa" },
  { xp: 3000, name: "Down Bad Criminal", emoji: "🧎", color: "#a78bfa" },
  { xp: 5000, name: "Captain of the Moll Mafia", emoji: "🏴‍☠️", color: "#f97316" },
  { xp: 10000, name: "Girlfriend's Financial Victim", emoji: "💳", color: "#ec4899" },
  { xp: 20000, name: "Wanted for Excessive Simping", emoji: "🚨", color: "#ef4444" },
  { xp: 35000, name: "Legally Husband Material", emoji: "💍", color: "#22d3ee" },
  { xp: 50000, name: "Serving a Life Sentence with Moll", emoji: "⛓️", color: "#c084fc" },
  { xp: 100000, name: "Supreme Leader of Mollok", emoji: "👑", color: "#facc15" }
];

export default function PlayerRank({ earned = 0, playerId }) {
  const xp = Math.max(0, Number(earned) || 0);

  let index = 0;

  ranks.forEach((rank, i) => {
    if (xp >= rank.xp) index = i;
  });

  const current = ranks[index];
  const next = ranks[index + 1];
  const level = index + 1;
  const stars = Math.ceil(level / 2);

  const progress = next
    ? Math.min(100, Math.max(0,
        ((xp - current.xp) / (next.xp - current.xp)) * 100
      ))
    : 100;

  const [promotion, setPromotion] = useState(false);
  const previous = useRef(null);

  useEffect(() => {
    if (!playerId) return;

    const key = `mollok-rank-${playerId}`;

    let oldLevel = previous.current?.id === playerId
      ? previous.current.level
      : null;

    try {
      const saved = localStorage.getItem(key);

      if (oldLevel === null && saved !== null) {
        oldLevel = Number(saved);
      }

      localStorage.setItem(key, String(level));
    } catch {}

    if (oldLevel !== null && level > oldLevel) {
      setPromotion(true);
    }

    previous.current = { id: playerId, level };
  }, [level, playerId]);

  return (
    <section
      className="panel"
      style={{
        border: `1px solid ${current.color}`,
        boxShadow: `0 0 18px ${current.color}30`,
        marginBottom: "16px"
      }}
    >
      <p className="eyebrow">PLAYER PROGRESSION</p>

      <div style={{
        textAlign: "center",
        fontSize: "28px",
        color: "#facc15",
        letterSpacing: "6px"
      }}>
        {"★".repeat(stars)}
        <span style={{ opacity: 0.2 }}>
          {"★".repeat(5 - stars)}
        </span>
      </div>

      <p style={{
        textAlign: "center",
        fontSize: "12px",
        letterSpacing: "3px"
      }}>
        WANTED LEVEL
      </p>

      <div style={{
        textAlign: "center",
        fontSize: "48px",
        marginTop: "12px"
      }}>
        {current.emoji}
      </div>

      <p style={{
        textAlign: "center",
        color: current.color,
        fontWeight: "bold",
        letterSpacing: "3px"
      }}>
        LEVEL {String(level).padStart(2, "0")}
      </p>

      <h2 style={{
        textAlign: "center",
        color: current.color,
        textTransform: "uppercase"
      }}>
        {current.name}
      </h2>

      <div style={{
        height: "12px",
        background: "#30263c",
        borderRadius: "20px",
        overflow: "hidden",
        marginTop: "20px"
      }}>
        <div style={{
          width: `${progress}%`,
          height: "100%",
          background: `linear-gradient(90deg, #ec4899, ${current.color})`,
          borderRadius: "20px",
          transition: "width 0.8s ease"
        }}/>
      </div>

      <p style={{
        textAlign: "center",
        fontSize: "13px"
      }}>
        {xp.toLocaleString()} / {next
          ? next.xp.toLocaleString()
          : "MAX"} XP
      </p>

      {next ? (
        <>
          <p className="muted" style={{ textAlign: "center" }}>
            NEXT RANK: {next.emoji} {next.name}
          </p>
          <p style={{ textAlign: "center", color: current.color }}>
            {(next.xp - xp).toLocaleString()} XP UNTIL PROMOTION
          </p>
        </>
      ) : (
        <h3 style={{ textAlign: "center", color: "#facc15" }}>
          MAXIMUM RANK ACHIEVED
        </h3>
      )}

      {promotion && (
        <div style={{
          border: "2px solid #facc15",
          borderRadius: "12px",
          padding: "20px",
          marginTop: "20px",
          textAlign: "center",
          background: "#25152e"
        }}>
          <h2 style={{ color: "#facc15" }}>
            🚨 PROMOTION UNLOCKED 🚨
          </h2>

          <h3>{current.emoji} {current.name}</h3>

          <p>
            Congratulations, Kalok. Your girlfriend obsession
            has reached a new criminal level.
          </p>

          <p>
            Recommended action: Kiss your girlfriend immediately.
            Resistance is futile.
          </p>

          <button
            className="primary wide"
            onClick={() => setPromotion(false)}
          >
            ACCEPT MY FATE
          </button>
        </div>
      )}

      <details style={{ marginTop: "20px" }}>
        <summary style={{
          cursor: "pointer",
          color: "#f472b6",
          fontWeight: "bold"
        }}>
          🏆 VIEW ALL RANKS
        </summary>

        {ranks.map((rank, i) => (
          <article
            className="mission"
            key={rank.xp}
            style={{
              opacity: xp >= rank.xp ? 1 : 0.5,
              borderColor: i === index ? rank.color : undefined,
              marginTop: "10px"
            }}
          >
            <div className="mission-meta">
              <span>
                LEVEL {i + 1} {xp >= rank.xp ? "✓" : "🔒"}
              </span>
              <b>{rank.xp.toLocaleString()} XP</b>
            </div>

            <h3 style={{ color: rank.color }}>
              {rank.emoji} {rank.name}
            </h3>

            {i === index && (
              <p style={{ color: "#f472b6" }}>
                CURRENT RANK
              </p>
            )}
          </article>
        ))}
      </details>
    </section>
  );
}
