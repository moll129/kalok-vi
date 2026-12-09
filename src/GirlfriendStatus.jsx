
import React, { useEffect, useState } from "react";

export default function GirlfriendStatus({ supabase, isAdmin }) {
  const [status, setStatus] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const pink = "#ff49b6";

  async function load() {
    const { data, error } = await supabase
      .from("girlfriend_status")
      .select("*")
      .eq("id", 1)
      .single();

    if (error) {
      setMessage(error.message);
      return;
    }

    setStatus(data);
    setDraft(previous => previous || { ...data });
  }

  useEffect(() => {
    load();

    const timer = setInterval(load, 10000);

    return () => clearInterval(timer);
  }, [supabase]);

  async function save() {
    if (!isAdmin || busy || !draft) return;

    setBusy(true);
    setMessage("");

    const { error } = await supabase
      .from("girlfriend_status")
      .update({
        mood: draft.mood,
        availability: draft.availability,
        threat_level: draft.threat_level,
        cuddles: draft.cuddles,
        hunger: draft.hunger,
        affection: draft.affection,
        annoyance: draft.annoyance,
        message: draft.message,
        updated_at: new Date().toISOString()
      })
      .eq("id", 1);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Girlfriend status updated! 💗");
      await load();
    }

    setBusy(false);
  }

  const panel = {
    background: "#171020",
    border: "1px solid #ff49b6",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    color: "#fff"
  };

  const input = {
    width: "100%",
    boxSizing: "border-box",
    background: "#28172f",
    color: "#fff",
    border: "1px solid #75416b",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14
  };

  const stats = [
    ["🥰 Cuddle requirement", "cuddles", "#ff49b6"],
    ["🍔 Hunger level", "hunger", "#ffb347"],
    ["💋 Affection required", "affection", "#ff6688"],
    ["😤 Annoyance level", "annoyance", "#a78bfa"]
  ];

  const moods = [
    "🥺 Needy princess",
    "🥰 Loved up",
    "😴 Sleepy baby",
    "😈 Feeling naughty",
    "😤 Annoyed",
    "😭 Emotional",
    "🍔 Hungry",
    "👑 Princess mode",
    "💗 Missing Kalok",
    "😇 Innocent angel",
    "🤪 Chaotic",
    "😌 Happy and relaxed",
    "🤒 Not feeling well",
    "🥺 Needs reassurance"
  ];

  const availability = [
    "Available",
    "Busy",
    "At work",
    "Sleeping",
    "Needs attention",
    "Missing boyfriend",
    "Do not disturb"
  ];

  const threats = [
    "Low",
    "Moderate",
    "High",
    "Dangerous",
    "Extreme",
    "RUN KALOK"
  ];

  function change(key, value) {
    setDraft(previous => ({
      ...previous,
      [key]: value
    }));
  }

  if (!status) {
    return (
      <div style={panel}>
        {message || "Loading girlfriend status..."}
        <button className="primary wide" onClick={load}>
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div>

      <div style={{
        ...panel,
        background: "linear-gradient(145deg,#39152f,#151020)",
        textAlign: "center"
      }}>

        <div style={{ fontSize: 55 }}>💗</div>

        <h1 style={{ color: pink }}>
          MOLL'S LIVE STATUS
        </h1>

        <p style={{ color: "#c9a5ce", fontSize: 12 }}>
          CLASSIFIED • BOYFRIEND ACCESS ONLY
        </p>

        <div style={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 10
        }}>
          <span style={{
            background: "#263b30",
            color: "#65ff9b",
            borderRadius: 20,
            padding: "8px 12px"
          }}>
            ● {status.availability}
          </span>

          <span style={{
            background: "#472033",
            color: "#ff7799",
            borderRadius: 20,
            padding: "8px 12px"
          }}>
            🚨 Threat: {status.threat_level}
          </span>
        </div>

        <p style={{ color: "#c9a5ce", marginTop: 24 }}>
          CURRENT MOOD
        </p>

        <h2 style={{ color: pink }}>
          {status.mood}
        </h2>

        <div style={{
          background: "#2c1937",
          borderRadius: 14,
          padding: 16,
          border: "1px solid #75416b"
        }}>
          💬 "{status.message}"
        </div>

      </div>

      <div style={panel}>

        <h3 style={{ color: pink }}>
          GIRLFRIEND MONITORING SYSTEM
        </h3>

        {stats.map(([label, key, colour]) => (
          <div key={key} style={{ marginBottom: 20 }}>

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8
            }}>
              <span>{label}</span>
              <b>{status[key]}%</b>
            </div>

            <div style={{
              height: 13,
              background: "#35283d",
              borderRadius: 10,
              overflow: "hidden"
            }}>
              <div style={{
                height: "100%",
                width: `${status[key]}%`,
                background: colour,
                borderRadius: 10,
                transition: "width 0.5s"
              }} />
            </div>

          </div>
        ))}

        <p style={{
          color: "#c9a5ce",
          fontSize: 12,
          textAlign: "center"
        }}>
          Last updated: {
            new Date(status.updated_at).toLocaleString(
              "en-GB",
              { timeZone: "Europe/London" }
            )
          }
        </p>

        <button className="primary wide" onClick={load}>
          🔄 REFRESH STATUS
        </button>

      </div>

      {isAdmin && draft && (
        <div style={panel}>

          <h2 style={{ color: pink }}>
            👑 MOLL'S CONTROL PANEL
          </h2>

          <label>Current mood</label>

          <select
            style={input}
            value={draft.mood}
            onChange={e => change("mood", e.target.value)}
          >
            {[...new Set([draft.mood, ...moods])].map(m => (
              <option key={m}>{m}</option>
            ))}
          </select>

          <label>Availability</label>

          <select
            style={input}
            value={draft.availability}
            onChange={e => change("availability", e.target.value)}
          >
            {availability.map(a => (
              <option key={a}>{a}</option>
            ))}
          </select>

          <label>Threat level</label>

          <select
            style={input}
            value={draft.threat_level}
            onChange={e => change("threat_level", e.target.value)}
          >
            {threats.map(t => (
              <option key={t}>{t}</option>
            ))}
          </select>

          {stats.map(([label, key, colour]) => (
            <div key={key} style={{ marginBottom: 20 }}>

              <label>
                {label}: {draft[key]}%
              </label>

              <input
                type="range"
                min="0"
                max="100"
                value={draft[key]}
                style={{
                  width: "100%",
                  accentColor: colour
                }}
                onChange={e => change(
                  key, Number(e.target.value)
                )}
              />

            </div>
          ))}

          <label>Custom message for Kalok</label>

          <textarea
            style={input}
            rows={4}
            value={draft.message}
            onChange={e => change("message", e.target.value)}
            placeholder="Your girlfriend demands cuddles..."
          />

          <button
            className="primary wide"
            disabled={busy}
            onClick={save}
          >
            {busy ? "SAVING..." : "💗 UPDATE MY STATUS"}
          </button>

        </div>
      )}

      {message && (
        <div style={panel}>{message}</div>
      )}

      <p style={{
        textAlign: "center",
        color: "#c9a5ce",
        fontSize: 12
      }}>
        PROPERTY OF MOLL MAFIA HQ
      </p>

    </div>
  );
}
