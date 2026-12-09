
import React, { useEffect, useState } from "react";

export default function Kiki({
  supabase,
  playerId,
  isAdmin,
  onChange
}) {
  const [pet, setPet] = useState(null);
  const [care, setCare] = useState(null);
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(null);
  const [clock, setClock] = useState(new Date());

  const pink = "#ff49b6";
  const green = "#39ff88";

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(clock);

  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).format(clock).split(":").map(Number);

  const remaining = 86400 -
    (timeParts[0] * 3600 +
     timeParts[1] * 60 +
     timeParts[2]);

  const countdown = [
    Math.floor(remaining / 3600),
    Math.floor((remaining % 3600) / 60),
    remaining % 60
  ].map(n => String(n).padStart(2, "0")).join(":");

  async function load() {
    try {
      let target = playerId;

      if (isAdmin) {
        const { data, error } = await supabase
          .from("kiki_pets")
          .select("player_id")
          .limit(1)
          .maybeSingle();

        if (error) throw error;
        target = data?.player_id;
      }

      if (!target) {
        setPet(null);
        return;
      }

      const sync = await supabase.rpc("kiki_refresh", {
        p_player: target
      });

      if (sync.error) throw sync.error;

      const [p, c, h] = await Promise.all([
        supabase.from("kiki_pets")
          .select("*")
          .eq("player_id", target)
          .maybeSingle(),

        supabase.from("kiki_daily_care")
          .select("*")
          .eq("player_id", target)
          .eq("care_date", today)
          .maybeSingle(),

        supabase.from("kiki_xp_history")
          .select("*")
          .eq("player_id", target)
          .order("care_date", { ascending: false })
      ]);

      if (p.error) throw p.error;
      if (c.error) throw c.error;
      if (h.error) throw h.error;

      setPet(p.data);
      setCare(c.data);
      setHistory(h.data || []);
      setDraft(p.data ? { ...p.data } : null);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [playerId, isAdmin, today]);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  async function action(name) {
    if (busy || isAdmin) return;

    setBusy(true);

    try {
      const { data, error } = await supabase.rpc(
        "kiki_action",
        { p_action: name }
      );

      if (error) throw error;

      setMessage(data);
      await load();
      await onChange?.();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAdmin() {
    if (!draft || busy) return;

    setBusy(true);

    try {
      const { error } = await supabase.rpc(
        "kiki_admin_update",
        {
          p_player: pet.player_id,
          p_fullness: Number(draft.fullness),
          p_happiness: Number(draft.happiness),
          p_energy: Number(draft.energy),
          p_cleanliness: Number(draft.cleanliness),
          p_mood: draft.mood,
          p_message: draft.custom_message,
          p_holiday: draft.holiday_mode
        }
      );

      if (error) throw error;

      setMessage("Kiki's settings saved!");
      await load();
      await onChange?.();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function forgive(date) {
    if (busy) return;

    setBusy(true);

    try {
      const { error } = await supabase.rpc(
        "kiki_forgive",
        {
          p_player: pet.player_id,
          p_date: date
        }
      );

      if (error) throw error;

      setMessage("Penalty forgiven by Moll!");
      await load();
      await onChange?.();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const panel = {
    background: "#171020",
    border: "1px solid #66304f",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    color: "#fff"
  };

  const button = {
    background: "#28172f",
    color: "#fff",
    border: "1px solid #ff49b6",
    borderRadius: 12,
    padding: "14px 8px",
    fontWeight: "bold",
    cursor: "pointer"
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: 10,
    background: "#25172d",
    color: "#fff",
    border: "1px solid #66304f",
    borderRadius: 8,
    marginBottom: 10
  };

  if (loading) {
    return <div style={panel}>Loading Kiki...</div>;
  }

  if (!pet) {
    return (
      <div style={panel}>
        <h2>🐾 Kiki's Hideout</h2>
        <p>{message || "Kiki is not activated yet."}</p>
        <button style={button} onClick={load}>
          Refresh
        </button>
      </div>
    );
  }

  const complete =
    care?.fed && care?.played && care?.stroked;

  const totalXP = history.reduce(
    (sum, item) => sum + Number(item.xp), 0
  );

  let streak = 0;
  const successfulDays = new Set(
    history.filter(h => h.xp === 100)
      .map(h => h.care_date)
  );

  const streakDate = new Date(today + "T12:00:00Z");

  if (!successfulDays.has(today)) {
    streakDate.setUTCDate(streakDate.getUTCDate() - 1);
  }

  while (
    successfulDays.has(
      streakDate.toISOString().slice(0, 10)
    )
  ) {
    streak++;
    streakDate.setUTCDate(streakDate.getUTCDate() - 1);
  }

  const stats = [
    ["🍗 Fullness", "fullness", "#ffb347"],
    ["💗 Happiness", "happiness", pink],
    ["⚡ Energy", "energy", "#faff57"],
    ["🧼 Cleanliness", "cleanliness", "#4ddfff"]
  ];

  return (
    <div style={{ color: "#fff" }}>

      <div style={{
        ...panel,
        textAlign: "center",
        background: "linear-gradient(160deg,#35152e,#10101e)",
        border: "1px solid #ff49b6"
      }}>
        <h1 style={{ color: pink, marginBottom: 4 }}>
          🐾 KIKI'S HIDEOUT
        </h1>

        <p style={{ color: "#c9a5ce", fontSize: 12 }}>
          MOLL MAFIA'S MOST DANGEROUS CAT
        </p>

        <img
          src="/kiki.png"
          alt="Kiki"
          style={{
            width: "85%",
            maxWidth: 260,
            height: 230,
            objectFit: "contain",
            imageRendering: "pixelated"
          }}
          onError={e => {
            e.currentTarget.style.visibility = "hidden";
          }}
        />

        <h2 style={{ color: pink }}>
          {pet.mood === "Angry" ? "😾" :
           pet.mood === "Happy" ? "😻" :
           pet.mood === "Sleepy" ? "😴" :
           "🐈‍⬛"} {pet.mood}
        </h2>

        <div style={{
          background: "#2c1937",
          padding: 14,
          borderRadius: 14,
          border: "1px solid #75416b"
        }}>
          💬 "{pet.custom_message}"
        </div>

        {pet.holiday_mode && (
          <p style={{ color: green }}>
            🏖️ Holiday mode active
          </p>
        )}
      </div>

      <div style={panel}>
        <h3 style={{ color: pink }}>KIKI'S STATS</h3>

        {stats.map(([label, key, colour]) => (
          <div key={key} style={{ marginBottom: 14 }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 6
            }}>
              <span>{label}</span>
              <b>{pet[key]}%</b>
            </div>

            <div style={{
              background: "#35283d",
              height: 12,
              borderRadius: 10,
              overflow: "hidden"
            }}>
              <div style={{
                background: colour,
                width: `${pet[key]}%`,
                height: "100%",
                borderRadius: 10,
                transition: "width 0.4s",
                boxShadow: `0 0 10px ${colour}`
              }} />
            </div>
          </div>
        ))}
      </div>

      <div style={panel}>
        <h3 style={{ color: pink }}>DAILY CARE</h3>

        <p style={{ color: complete ? green : "#ffb347" }}>
          {complete
            ? "✅ Daily care complete! +100 XP"
            : "⚠️ Complete all three tasks to avoid losing 100 XP"}
        </p>

        <p>{care?.fed ? "✅" : "⬜"} Feed Kiki</p>
        <p>{care?.played ? "✅" : "⬜"} Play with Kiki</p>
        <p>{care?.stroked ? "✅" : "⬜"} Stroke Kiki</p>

        <div style={{
          textAlign: "center",
          background: "#25172d",
          padding: 12,
          borderRadius: 12
        }}>
          <small>DAILY RESET IN</small>
          <h2 style={{ color: pink, margin: 6 }}>
            {countdown}
          </h2>
          <div>🔥 {streak} day care streak</div>
        </div>
      </div>

      {!isAdmin && (
        <div style={panel}>
          <h3 style={{ color: pink }}>LOOK AFTER KIKI</h3>

          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10
          }}>
            {[
              ["feed", "🍗 Feed"],
              ["stroke", "🫳 Stroke"],
              ["play", "🧶 Play"],
              ["sleep", "💤 Sleep"],
              ["groom", "🧼 Groom"],
              ["talk", "💬 Talk"]
            ].map(([key, label]) => (
              <button
                key={key}
                disabled={busy}
                style={{
                  ...button,
                  opacity: busy ? 0.5 : 1
                }}
                onClick={() => action(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <p style={{
            color: "#c9a5ce",
            fontSize: 12
          }}>
            Warning: Kiki may scratch you.
            Moll Mafia accepts no responsibility.
          </p>
        </div>
      )}

      {message && (
        <div style={{
          ...panel,
          color: green
        }}>
          {message}
        </div>
      )}

      {isAdmin && draft && (
        <div style={panel}>
          <h3 style={{ color: pink }}>
            👑 MOLL'S KIKI CONTROLS
          </h3>

          {stats.map(([label, key]) => (
            <div key={key}>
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
                  accentColor: pink,
                  marginBottom: 16
                }}
                onChange={e => setDraft({
                  ...draft,
                  [key]: Number(e.target.value)
                })}
              />
            </div>
          ))}

          <label>Kiki's mood</label>

          <select
            style={inputStyle}
            value={draft.mood}
            onChange={e => setDraft({
              ...draft,
              mood: e.target.value
            })}
          >
            {[
              "Happy",
              "Hungry",
              "Sleepy",
              "Angry",
              "Judgmental"
            ].map(mood => (
              <option key={mood}>{mood}</option>
            ))}
          </select>

          <label>Custom message from Kiki</label>

          <textarea
            style={inputStyle}
            value={draft.custom_message}
            onChange={e => setDraft({
              ...draft,
              custom_message: e.target.value
            })}
          />

          <label style={{
            display: "block",
            marginBottom: 16
          }}>
            <input
              type="checkbox"
              checked={draft.holiday_mode}
              onChange={e => setDraft({
                ...draft,
                holiday_mode: e.target.checked
              })}
            />
            {" "}🏖️ Holiday mode (pause penalties)
          </label>

          <button
            style={{ ...button, width: "100%" }}
            disabled={busy}
            onClick={saveAdmin}
          >
            SAVE KIKI SETTINGS
          </button>
        </div>
      )}

      <div style={panel}>
        <h3 style={{ color: pink }}>
          📋 KIKI'S CRIMINAL RECORD
        </h3>

        <div style={{
          textAlign: "center",
          padding: 14
        }}>
          <small>NET KIKI XP</small>

          <h1 style={{
            color: totalXP < 0 ? "#ff5555" : green
          }}>
            {totalXP > 0 ? "+" : ""}{totalXP} XP
          </h1>
        </div>

        {history.length === 0 && (
          <p>No care records yet.</p>
        )}

        {history.map(item => (
          <div key={item.id} style={{
            padding: 12,
            background: "#25172d",
            borderRadius: 10,
            marginBottom: 8
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between"
            }}>
              <b>{item.care_date}</b>

              <b style={{
                color: item.xp < 0 ? "#ff5555" : green
              }}>
                {item.xp > 0 ? "+" : ""}
                {item.xp} XP
              </b>
            </div>

            <p style={{ fontSize: 13 }}>
              {item.reason}
            </p>

            {isAdmin && item.xp === -100 && (
              <button
                style={button}
                disabled={busy}
                onClick={() => forgive(item.care_date)}
              >
                ⚖️ Forgive penalty
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
