import React, { useEffect, useState } from "react";

const colours = [
  "#be185d",
  "#7c3aed",
  "#b45309",
  "#db2777",
  "#9333ea",
  "#a16207"
];

function ukDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function countdown() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);

  const get = type =>
    Number(parts.find(p => p.type === type)?.value || 0);

  const remaining =
    86400 - get("hour") * 3600
    - get("minute") * 60
    - get("second");

  return [
    Math.floor(remaining / 3600),
    Math.floor((remaining % 3600) / 60),
    remaining % 60
  ].map(n => String(n).padStart(2, "0")).join(":");
}

export default function LuckyWheel({
  supabase,
  isAdmin = false,
  playerId,
  onChange
}) {
  const [prizes, setPrizes] = useState([]);
  const [history, setHistory] = useState([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [clock, setClock] = useState(countdown());
  const [today, setToday] = useState(ukDate());
  const [loading, setLoading] = useState(true);
  const [confetti, setConfetti] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("🎁");
  const [weight, setWeight] = useState(10);
  const [xp, setXp] = useState(0);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [p, h] = await Promise.all([
      supabase.from("casino_prizes")
        .select("*")
        .order("id"),
      supabase.from("casino_spins")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (p.error || h.error) {
      setMessage(
        p.error?.message || h.error?.message
      );
      return;
    }

    setPrizes(p.data || []);
    setHistory(h.data || []);
    setLoading(false);
  }

  useEffect(() => {
    load();

    const timer = setInterval(() => {
      setClock(countdown());
      setToday(ukDate());
    }, 1000);

    return () => clearInterval(timer);
  }, [supabase, playerId, isAdmin]);

  const active = prizes.filter(p => p.active);

  const totalWeight = active.reduce(
    (sum, p) => sum + p.weight, 0
  );

  let offset = 0;

  const segments = active.map((p, i) => {
    const start = offset;
    const size = p.weight / totalWeight * 360;

    offset += size;

    return {
      ...p,
      start,
      end: offset,
      middle: start + size / 2,
      colour: colours[i % colours.length]
    };
  });

  const todaySpin = history.find(
    s => s.player_id === playerId &&
      s.spin_date === today
  );

  const gradient = segments.length
    ? `conic-gradient(${segments.map(s =>
        `${s.colour} ${s.start}deg ${s.end}deg`
      ).join(",")})`
    : "#30263c";

  async function spin() {
    if (
      spinning || todaySpin || isAdmin ||
      loading || !active.length
    ) return;

    setSpinning(true);
    setMessage("");
    setResult(null);
    setConfetti(false);

    try {
      const { data, error } = await supabase
        .rpc("spin_casino");

      if (error) throw error;

      const won = Array.isArray(data)
        ? data[0] : data;

      if (!won) {
        throw new Error("Unable to read spin result.");
      }

      const segment = segments.find(
        s => s.id === won.prize_id
      );

      if (segment) {
        const target = (360 - segment.middle) % 360;
        const current = ((rotation % 360) + 360) % 360;
        const distance = (target - current + 360) % 360;

        setRotation(rotation + 2160 + distance);

        await new Promise(resolve =>
          setTimeout(resolve, 4500)
        );
      }

      setResult(won);
      setConfetti(won.prize_title !== "Try again tomorrow");

      await load();

      if (onChange) await onChange();

    } catch (error) {
      setMessage(error.message || "Spin failed.");
      await load();
    } finally {
      setSpinning(false);
    }
  }

  function resetForm() {
    setEditing(null);
    setTitle("");
    setEmoji("🎁");
    setWeight(10);
    setXp(0);
  }

  function editPrize(prize) {
    setEditing(prize.id);
    setTitle(prize.title);
    setEmoji(prize.emoji);
    setWeight(prize.weight);
    setXp(prize.xp);
  }

  async function savePrize(event) {
    event.preventDefault();

    if (!isAdmin || saving) return;

    setSaving(true);
    setMessage("");

    const values = {
      title: title.trim(),
      emoji,
      weight: Number(weight),
      xp: Number(xp)
    };

    const response = editing
      ? await supabase.from("casino_prizes")
          .update(values).eq("id", editing)
      : await supabase.from("casino_prizes")
          .insert({ ...values, active: true });

    if (response.error) {
      setMessage(response.error.message);
    } else {
      resetForm();
      await load();
    }

    setSaving(false);
  }

  async function togglePrize(prize) {
    if (!isAdmin || saving) return;

    setSaving(true);

    const { error } = await supabase
      .from("casino_prizes")
      .update({ active: !prize.active })
      .eq("id", prize.id);

    if (error) setMessage(error.message);
    else await load();

    setSaving(false);
  }

  const displayedResult = result || todaySpin;

  return (
    <section className="panel">

      <style>{`
        @keyframes casinoGlow {
          0%,100% {
            box-shadow: 0 0 15px #ec4899;
          }
          50% {
            box-shadow: 0 0 35px #facc15;
          }
        }

        @keyframes casinoConfetti {
          from {
            transform: translateY(-40px) rotate(0deg);
            opacity: 1;
          }
          to {
            transform: translateY(380px) rotate(720deg);
            opacity: 0;
          }
        }
      `}</style>

      <div style={{ textAlign: "center" }}>
        <p className="eyebrow">
          MOLL MAFIA ENTERTAINMENT
        </p>

        <div style={{ fontSize: "45px" }}>🎰</div>

        <h2 style={{ color: "#facc15" }}>
          MOLL'S NAUGHTY CASINO
        </h2>

        <p className="muted">
          One free spin. Every single day.
        </p>
      </div>

      <div style={{
        position: "relative",
        width: "100%",
        maxWidth: "340px",
        margin: "35px auto 20px",
        padding: "5px",
        boxSizing: "border-box"
      }}>

        <div style={{
          position: "absolute",
          top: "-18px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 5,
          color: "#facc15",
          fontSize: "42px",
          lineHeight: 1,
          filter: "drop-shadow(0 2px 4px #000)"
        }}>
          ▼
        </div>

        <div style={{
          position: "relative",
          width: "100%",
          aspectRatio: "1",
          borderRadius: "50%",
          background: gradient,
          border: "6px solid #facc15",
          boxSizing: "border-box",
          transform: `rotate(${rotation}deg)`,
          transition: spinning
            ? "transform 4.5s cubic-bezier(0.12,0.65,0.12,1)"
            : "none",
          animation: "casinoGlow 2s infinite",
          overflow: "hidden"
        }}>

          {segments.map(s => (
            <React.Fragment key={s.id}>

              <div style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "1px",
                height: "50%",
                background: "#ffffff88",
                transformOrigin: "top center",
                transform: `rotate(${s.start + 180}deg)`
              }}/>

              <div style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "50%",
                height: "40px",
                transformOrigin: "0 50%",
                transform:
                  `translateY(-50%) rotate(${s.middle - 90}deg)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                paddingRight: "9px",
                boxSizing: "border-box",
                color: "#ffffff"
              }}>

                <div style={{
                  width: "66%",
                  textAlign: "center",
                  fontSize: "10px",
                  fontWeight: "bold",
                  lineHeight: "1.1",
                  overflowWrap: "anywhere"
                }}>
                  <div style={{ fontSize: "21px" }}>
                    {s.emoji}
                  </div>

                  {s.title}
                </div>
              </div>

            </React.Fragment>
          ))}

        </div>

        <div style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%,-50%)",
          width: "23%",
          aspectRatio: "1",
          borderRadius: "50%",
          background: "#211329",
          border: "3px solid #facc15",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          fontSize: "11px",
          fontWeight: "bold",
          color: "#f472b6"
        }}>
          MOLL<br/>MAFIA
        </div>

      </div>

      {!isAdmin && (
        <button
          className="primary wide"
          disabled={
            spinning || !!todaySpin ||
            loading || !active.length
          }
          onClick={spin}
        >
          {spinning
            ? "🎰 SPINNING..."
            : todaySpin
              ? "🔒 DAILY SPIN USED"
              : "🎡 SPIN THE WHEEL"}
        </button>
      )}

      <div style={{
        textAlign: "center",
        marginTop: "15px"
      }}>
        <p className="eyebrow">
          NEXT DAILY RESET
        </p>

        <h2 style={{
          color: "#facc15",
          fontFamily: "monospace"
        }}>
          {clock}
        </h2>

        <p className="muted">
          Resets at midnight UK time
        </p>
      </div>

      {displayedResult && !spinning && (
        <div style={{
          position: "relative",
          overflow: "hidden",
          textAlign: "center",
          padding: "20px",
          margin: "20px 0",
          border: "2px solid #facc15",
          borderRadius: "15px",
          background: "#25152e"
        }}>

          {confetti && Array.from(
            { length: 35 }, (_, i) => (
              <span key={i} style={{
                position: "absolute",
                top: 0,
                left: `${(i * 37) % 100}%`,
                width: "7px",
                height: "12px",
                background: colours[i % colours.length],
                animation:
                  `casinoConfetti ${2 + i % 3}s ease-out forwards`,
                animationDelay: `${i % 7 * 0.08}s`,
                pointerEvents: "none"
              }}/>
            )
          )}

          <h2 style={{ color: "#facc15" }}>
            {displayedResult.prize_title === "Try again tomorrow"
              ? "BETTER LUCK NEXT TIME!"
              : "🎉 YOU WON!"}
          </h2>

          <div style={{ fontSize: "55px" }}>
            {displayedResult.prize_emoji}
          </div>

          <h2 style={{ color: "#f472b6" }}>
            {displayedResult.prize_title}
          </h2>

          {displayedResult.xp > 0 && (
            <h3 style={{ color: "#facc15" }}>
              +{displayedResult.xp} XP
            </h3>
          )}

          <p className="muted">
            Your prize has been recorded.
          </p>
        </div>
      )}

      {message && (
        <p className="notice">{message}</p>
      )}

      <details style={{ margin: "20px 0" }}>
        <summary style={{
          color: "#f472b6",
          fontWeight: "bold",
          cursor: "pointer"
        }}>
          🎁 VIEW PRIZES AND ODDS
        </summary>

        {active.map(p => (
          <article className="mission" key={p.id}>
            <div className="mission-meta">
              <span>{p.emoji} {p.title}</span>
              <b>
                {(p.weight / totalWeight * 100)
                  .toFixed(1)}%
              </b>
            </div>
          </article>
        ))}
      </details>

      <p className="muted" style={{
        textAlign: "center",
        fontSize: "12px"
      }}>
        All personal rewards are subject to mutual
        consent. No money or XP is wagered.
      </p>

      {isAdmin && (
        <section style={{ marginTop: "25px" }}>

          <h2 style={{ color: "#f472b6" }}>
            👑 CASINO MANAGEMENT
          </h2>

          <form
            className="mission-form"
            onSubmit={savePrize}
          >
            <h3>
              {editing ? "EDIT PRIZE" : "ADD NEW PRIZE"}
            </h3>

            <label>Prize name</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />

            <label>Emoji</label>
            <input
              value={emoji}
              onChange={e => setEmoji(e.target.value)}
              required
            />

            <label>Chance weight</label>
            <input
              type="number"
              min="1"
              max="10000"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              required
            />

            <p className="muted">
              Higher weight means a greater chance
              of winning. Percentages are calculated
              automatically.
            </p>

            <label>XP reward (0 for personal prizes)</label>
            <input
              type="number"
              min="0"
              max="100000"
              value={xp}
              onChange={e => setXp(e.target.value)}
              required
            />

            <button
              className="primary wide"
              disabled={saving}
            >
              {editing ? "SAVE PRIZE" : "CREATE PRIZE"}
            </button>

            {editing && (
              <button
                type="button"
                className="primary wide"
                onClick={resetForm}
              >
                CANCEL EDIT
              </button>
            )}
          </form>

          {prizes.map(p => (
            <article className="mission" key={p.id}>

              <div className="mission-meta">
                <span>
                  {p.active ? "ACTIVE" : "INACTIVE"}
                </span>
                <b>{p.xp} XP</b>
              </div>

              <h3>{p.emoji} {p.title}</h3>

              <p>Weight: {p.weight}</p>

              <button
                className="primary wide"
                disabled={saving}
                onClick={() => editPrize(p)}
              >
                EDIT PRIZE
              </button>

              <p/>

              <button
                className="primary wide"
                disabled={saving}
                onClick={() => togglePrize(p)}
              >
                {p.active ? "DEACTIVATE" : "REACTIVATE"}
              </button>

            </article>
          ))}

        </section>
      )}

      <h2 style={{ marginTop: "25px" }}>
        📜 PRIZE HISTORY
      </h2>

      {!history.length && (
        <p className="muted">
          No casino spins yet.
        </p>
      )}

      {history.map(s => (
        <article className="mission" key={s.id}>

          <div className="mission-meta">
            <span>{s.spin_date}</span>
            <b>{s.xp > 0 ? `+${s.xp} XP` : "PRIZE"}</b>
          </div>

          <h3>{s.prize_emoji} {s.prize_title}</h3>

        </article>
      ))}

    </section>
  );
          }
