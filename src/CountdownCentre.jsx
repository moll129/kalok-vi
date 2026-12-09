
import React, { useEffect, useState } from "react";

const zone = "Europe/London";

function ukParts(date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date).map(p => [p.type, p.value])
  );
}

function ukDate(date, time = "00:00") {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min, s = 0] = time.split(":").map(Number);
  const target = Date.UTC(y, m - 1, d, h, min, s);
  let result = target;

  for (let i = 0; i < 3; i++) {
    const p = ukParts(new Date(result));
    const local = Date.UTC(
      Number(p.year),
      Number(p.month) - 1,
      Number(p.day),
      Number(p.hour),
      Number(p.minute),
      Number(p.second)
    );
    result += target - local;
  }

  return new Date(result);
}

function nextEvent(event, now) {
  let date = event.event_date;

  if (event.repeat_yearly) {
    let year = Math.max(
      Number(ukParts(now).year),
      Number(date.slice(0, 4))
    );

    function annualDate(y) {
      const month = Number(date.slice(5, 7));
      const day = Math.min(
        Number(date.slice(8, 10)),
        new Date(Date.UTC(y, month, 0)).getUTCDate()
      );

      return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    let target = ukDate(
      annualDate(year),
      event.event_time
    );

    const today = ukParts(now);
    const targetParts = ukParts(target);

    const sameDay =
      today.year === targetParts.year &&
      today.month === targetParts.month &&
      today.day === targetParts.day;

    if (target < now && !sameDay) {
      target = ukDate(
        annualDate(year + 1),
        event.event_time
      );
    }

    return target;
  }

  return ukDate(date, event.event_time);
}

function Timer({ milliseconds }) {
  const seconds = Math.max(
    0,
    Math.floor(milliseconds / 1000)
  );

  const values = [
    ["DAYS", Math.floor(seconds / 86400)],
    ["HOURS", Math.floor(seconds / 3600) % 24],
    ["MINS", Math.floor(seconds / 60) % 60],
    ["SECS", seconds % 60]
  ];

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(4,minmax(0,1fr))",
      gap: 6,
      margin: "18px 0"
    }}>
      {values.map(([label, value]) => (
        <div key={label} style={{
          background: "#301b39",
          border: "1px solid #75416b",
          borderRadius: 10,
          padding: "12px 2px",
          textAlign: "center"
        }}>
          <div style={{
            color: "#ff49b6",
            fontSize: 24,
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums"
          }}>
            {String(value).padStart(2, "0")}
          </div>
          <div style={{
            fontSize: 10,
            color: "#c9a5ce",
            marginTop: 5
          }}>
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

const empty = {
  title: "",
  emoji: "💗",
  message: "",
  event_date: "",
  event_time: "00:00",
  repeat_yearly: false
};

export default function CountdownCentre({
  supabase,
  isAdmin
}) {
  const [events, setEvents] = useState([]);
  const [now, setNow] = useState(new Date());
  const [draft, setDraft] = useState({ ...empty });
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const pink = "#ff49b6";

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

  async function load() {
    const { data, error } = await supabase
      .from("couple_countdowns")
      .select("*")
      .order("event_date");

    if (error) {
      setNotice(error.message);
    } else {
      setEvents(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();

    const clock = setInterval(
      () => setNow(new Date()), 1000
    );

    const refresh = setInterval(load, 15000);

    return () => {
      clearInterval(clock);
      clearInterval(refresh);
    };
  }, [supabase]);

  function change(key, value) {
    setDraft(previous => ({
      ...previous,
      [key]: value
    }));
  }

  function reset() {
    setDraft({ ...empty });
    setEditing(null);
  }

  function edit(event) {
    setEditing(event.id);
    setDraft({
      title: event.title,
      emoji: event.emoji,
      message: event.message,
      event_date: event.event_date,
      event_time: event.event_time.slice(0, 5),
      repeat_yearly: event.repeat_yearly
    });
  }

  async function save(e) {
    e.preventDefault();

    if (!isAdmin || busy) return;

    if (!draft.title.trim() || !draft.event_date) {
      setNotice("Please enter a title and date.");
      return;
    }

    setBusy(true);
    setNotice("");

    const values = {
      ...draft,
      title: draft.title.trim(),
      emoji: draft.emoji.trim() || "💗"
    };

    const query = supabase.from("couple_countdowns");

    const { error } = editing
      ? await query.update(values).eq("id", editing)
      : await query.insert(values);

    if (error) {
      setNotice(error.message);
    } else {
      reset();
      setNotice("Countdown saved! 💗");
      await load();
    }

    setBusy(false);
  }

  async function remove(event) {
    if (!isAdmin || busy) return;

    if (!window.confirm(
      `Delete ${event.title}?`
    )) return;

    setBusy(true);

    const { error } = await supabase
      .from("couple_countdowns")
      .delete()
      .eq("id", event.id);

    if (error) {
      setNotice(error.message);
    } else {
      if (editing === event.id) reset();
      setNotice("Countdown deleted.");
      await load();
    }

    setBusy(false);
  }

  const together = ukDate("2026-05-23");

  const sorted = events.map(event => ({
    ...event,
    target: nextEvent(event, now)
  })).sort((a, b) => {
    const aPast = a.target < now;
    const bPast = b.target < now;

    if (aPast !== bPast) return aPast ? 1 : -1;

    return a.target - b.target;
  });

  return (
    <div>

      <div style={{
        ...panel,
        textAlign: "center",
        background: "linear-gradient(145deg,#39152f,#151020)"
      }}>

        <div style={{ fontSize: 52 }}>⏳</div>

        <h1 style={{ color: pink }}>
          MOLLOK COUNTDOWN HQ
        </h1>

        <p style={{
          color: "#c9a5ce",
          fontSize: 12
        }}>
          EVERY SECOND CLOSER TO YOU
        </p>

      </div>

      <div style={{
        ...panel,
        textAlign: "center"
      }}>

        <div style={{ fontSize: 44 }}>💑</div>

        <h2 style={{ color: pink }}>
          TOGETHER SINCE
        </h2>

        <p>23 May 2026</p>

        <Timer milliseconds={now - together} />

        <p style={{ color: "#ff9bd5" }}>
          And counting forever... ♡
        </p>

      </div>

      <h2 style={{ color: pink }}>
        UPCOMING MEMORIES
      </h2>

      {loading && <p>Loading countdowns...</p>}

      {!loading && sorted.length === 0 && (
        <div style={panel}>
          No countdowns yet.
        </div>
      )}

      {sorted.map(event => {
        const remaining = event.target - now;
        const p = ukParts(now);
        const t = ukParts(event.target);

        const isToday =
          p.year === t.year &&
          p.month === t.month &&
          p.day === t.day;

        return (
          <div key={event.id} style={{
            ...panel,
            textAlign: "center"
          }}>

            <div style={{ fontSize: 42 }}>
              {event.emoji}
            </div>

            <h2 style={{ color: pink }}>
              {event.title}
            </h2>

            <p style={{ color: "#c9a5ce" }}>
              {event.target.toLocaleDateString(
                "en-GB",
                {
                  timeZone: zone,
                  day: "numeric",
                  month: "long",
                  year: "numeric"
                }
              )}
              {event.event_time.slice(0, 5) !== "00:00"
                ? ` • ${event.event_time.slice(0, 5)}`
                : ""}
            </p>

            {remaining > 0 ? (
              <Timer milliseconds={remaining} />
            ) : (
              <h2 style={{ color: pink }}>
                {isToday
                  ? "🎉 IT'S TODAY!"
                  : "💗 A MEMORY MADE"}
              </h2>
            )}

            {event.message && (
              <p style={{
                background: "#2c1937",
                padding: 12,
                borderRadius: 10,
                overflowWrap: "anywhere"
              }}>
                {event.message}
              </p>
            )}

            {event.repeat_yearly && (
              <p style={{
                color: "#c9a5ce",
                fontSize: 11
              }}>
                🔁 Repeats every year
              </p>
            )}

            {isAdmin && (
              <div style={{
                display: "flex",
                gap: 8,
                justifyContent: "center"
              }}>
                <button
                  disabled={busy}
                  onClick={() => edit(event)}
                >
                  ✏️ Edit
                </button>

                <button
                  disabled={busy}
                  onClick={() => remove(event)}
                >
                  🗑️ Delete
                </button>
              </div>
            )}

          </div>
        );
      })}

      {isAdmin && (
        <div style={panel}>

          <h2 style={{ color: pink }}>
            👑 MOLL'S CONTROL PANEL
          </h2>

          <h3>
            {editing
              ? "Edit countdown"
              : "Add new countdown"}
          </h3>

          <form onSubmit={save}>

            <label>Event name</label>

            <input
              style={input}
              required
              maxLength={100}
              value={draft.title}
              placeholder="Our next date night..."
              onChange={e => change(
                "title", e.target.value
              )}
            />

            <label>Emoji</label>

            <input
              style={input}
              maxLength={16}
              value={draft.emoji}
              onChange={e => change(
                "emoji", e.target.value
              )}
            />

            <label>Event date</label>

            <input
              type="date"
              style={input}
              required
              value={draft.event_date}
              onChange={e => change(
                "event_date", e.target.value
              )}
            />

            <label>Event time (UK time)</label>

            <input
              type="time"
              style={input}
              required
              value={draft.event_time}
              onChange={e => change(
                "event_time", e.target.value
              )}
            />

            <label>Personal message</label>

            <textarea
              style={input}
              rows={4}
              maxLength={1000}
              value={draft.message}
              placeholder="Something cute for Kalok..."
              onChange={e => change(
                "message", e.target.value
              )}
            />

            <label style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 18
            }}>
              <input
                type="checkbox"
                checked={draft.repeat_yearly}
                onChange={e => change(
                  "repeat_yearly", e.target.checked
                )}
              />
              Repeat every year
            </label>

            <button
              type="submit"
              className="primary wide"
              disabled={busy}
            >
              {busy
                ? "SAVING..."
                : editing
                  ? "💗 SAVE CHANGES"
                  : "💗 ADD COUNTDOWN"}
            </button>

            {editing && (
              <button
                type="button"
                className="wide"
                onClick={reset}
                disabled={busy}
              >
                Cancel editing
              </button>
            )}

          </form>

        </div>
      )}

      {notice && (
        <div style={panel}>{notice}</div>
      )}

      <p style={{
        textAlign: "center",
        color: "#c9a5ce",
        fontSize: 12
      }}>
        TWO HEARTS • ONE ADVENTURE ♡
      </p>

    </div>
  );
}
