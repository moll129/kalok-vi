import React, { useEffect, useState } from "react";

const offences = [
  ["Taking ages to reply", 50],
  ["Stealing my food", 75],
  ["Being annoying", 100],
  ["Being late", 150],
  ["Forgetting something important", 200],
  ["Cancelling plans", 250],
  ["Upsetting me", 500],
  ["Major girlfriend offence", 1000],
  ["Other crime", 100]
];

export default function GirlfriendComplaints({
  supabase,
  playerId,
  isAdmin,
  onChange
}) {
  const [complaints, setComplaints] = useState([]);
  const [offence, setOffence] = useState(offences[0][0]);
  const [description, setDescription] = useState("");
  const [requested, setRequested] = useState(50);
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    let query = supabase
      .from("girlfriend_complaints")
      .select("*")
      .order("created_at", { ascending: false });

    if (!isAdmin) {
      query = query.eq("player_id", playerId);
    }

    const { data, error } = await query;

    if (error) {
      setMessage(error.message);
    } else {
      setComplaints(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [playerId, isAdmin]);

  async function submit(e) {
    e.preventDefault();
    if (busy || isAdmin) return;

    const xp = Number(requested);

    if (
      !description.trim() ||
      !Number.isInteger(xp) ||
      xp < 0 ||
      xp > 10000
    ) {
      setMessage("Enter a complaint and valid XP amount.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } = await supabase
        .from("girlfriend_complaints")
        .insert({
          player_id: playerId,
          offence,
          description: description.trim(),
          requested_xp: xp
        });

      if (error) throw error;

      setDescription("");
      setMessage(
        "🚨 Complaint filed! Moll is awaiting trial."
      );
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function review(complaint, approved) {
    if (busy || !isAdmin) return;

    const draft = drafts[complaint.id] || {};
    const xp = approved
      ? Number(draft.xp ?? complaint.requested_xp)
      : 0;

    if (
      !Number.isInteger(xp) ||
      xp < 0 ||
      xp > 10000
    ) {
      setMessage("Enter a valid XP amount.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("girlfriend_complaints")
        .update({
          status: approved ? "approved" : "rejected",
          awarded_xp: xp,
          admin_response: draft.response || "",
          reviewed_at: new Date().toISOString()
        })
        .eq("id", complaint.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setMessage("This complaint has already been reviewed.");
        await load();
        return;
      }

      setMessage(
        approved
          ? `⚖️ Moll found guilty! ${xp} XP awarded.`
          : "😂 Case dismissed. Moll is innocent!"
      );

      await load();
      if (onChange) await onChange();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  function updateDraft(id, field, value) {
    setDrafts(previous => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value
      }
    }));
  }

  const pending = complaints.filter(
    c => c.status === "pending"
  );

  const history = complaints.filter(
    c => c.status !== "pending"
  );

  const guilty = complaints.filter(
    c => c.status === "approved"
  );

  const totalXP = guilty.reduce(
    (total, c) => total + c.awarded_xp,
    0
  );

  const fieldStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    margin: "8px 0 14px",
    borderRadius: "10px",
    background: "#170e24",
    color: "#ffffff",
    border: "1px solid #a83b82",
    fontSize: "16px"
  };

  function complaintCard(c) {
    const draft = drafts[c.id] || {};

    return (
      <div className="mission" key={c.id}>
        <h3>🚨 {c.offence}</h3>

        <p style={{ whiteSpace: "pre-wrap" }}>
          {c.description}
        </p>

        <p className="muted">
          Filed: {new Date(c.created_at).toLocaleDateString("en-GB")}
        </p>

        <p>Requested compensation: {c.requested_xp} XP</p>

        {c.status === "pending" && (
          <p style={{ color: "#ffd166" }}>
            ⏳ Awaiting verdict
          </p>
        )}

        {c.status === "approved" && (
          <p style={{ color: "#65ef9a" }}>
            ⚖️ MOLL FOUND GUILTY — +{c.awarded_xp} XP
          </p>
        )}

        {c.status === "rejected" && (
          <p style={{ color: "#ff729f" }}>
            😂 CASE DISMISSED — 0 XP
          </p>
        )}

        {c.admin_response && (
          <div>
            <strong>Official response from Moll:</strong>
            <p style={{ whiteSpace: "pre-wrap" }}>
              {c.admin_response}
            </p>
          </div>
        )}

        {isAdmin && c.status === "pending" && (
          <div>
            <label>Compensation to award</label>

            <input
              style={fieldStyle}
              type="number"
              min="0"
              max="10000"
              step="1"
              value={draft.xp ?? c.requested_xp}
              onChange={e =>
                updateDraft(c.id, "xp", e.target.value)
              }
            />

            <label>Your official defence or apology</label>

            <textarea
              style={fieldStyle}
              rows="3"
              maxLength={2000}
              placeholder="I plead innocent..."
              value={draft.response || ""}
              onChange={e =>
                updateDraft(c.id, "response", e.target.value)
              }
            />

            <button
              className="primary wide"
              disabled={busy}
              onClick={() => review(c, true)}
            >
              ⚖️ GUILTY — AWARD XP
            </button>

            <button
              className="reject wide"
              disabled={busy}
              style={{ marginTop: "10px" }}
              onClick={() => review(c, false)}
            >
              😂 NOT GUILTY — DISMISS CASE
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="panel">
      <div
        style={{
          textAlign: "center",
          padding: "20px 10px",
          border: "1px solid #ff438c",
          borderRadius: "16px",
          background:
            "linear-gradient(135deg, #30102d, #130d26)",
          boxShadow: "0 0 18px #ff438c33",
          marginBottom: "20px"
        }}
      >
        <div style={{ fontSize: "42px" }}>🚨</div>

        <h2 style={{ color: "#ff70bd" }}>
          REPORT YOUR GIRLFRIEND
        </h2>

        <p>MOLL MAFIA COMPLAINTS DEPARTMENT</p>

        <p className="muted">
          No girlfriend is above the law.
          Except Moll. Probably.
        </p>
      </div>

      <div className="mission">
        <h3>📋 Girlfriend Criminal Record</h3>
        <p>Complaints filed: {complaints.length}</p>
        <p>Awaiting trial: {pending.length}</p>
        <p>Guilty verdicts: {guilty.length}</p>

        <h2 style={{ color: "#ffd166" }}>
          {totalXP} XP
        </h2>

        <p className="muted">
          Total compensation awarded
        </p>
      </div>

      {message && (
        <div className="notice" role="status">
          {message}
        </div>
      )}

      {!isAdmin && (
        <form className="mission" onSubmit={submit}>
          <h3>📝 File a criminal complaint</h3>

          <label>Nature of offence</label>

          <select
            style={fieldStyle}
            value={offence}
            onChange={e => {
              setOffence(e.target.value);
              const selected = offences.find(
                o => o[0] === e.target.value
              );
              setRequested(selected?.[1] ?? 100);
            }}
          >
            {offences.map(([name, xp]) => (
              <option key={name} value={name}>
                {name} — {xp} XP
              </option>
            ))}
          </select>

          <label>What did Moll do?</label>

          <textarea
            style={fieldStyle}
            rows="5"
            required
            maxLength={2000}
            placeholder="Describe the girlfriend crime..."
            value={description}
            onChange={e =>
              setDescription(e.target.value)
            }
          />

          <label>Requested XP compensation</label>

          <input
            style={fieldStyle}
            type="number"
            min="0"
            max="10000"
            step="1"
            required
            value={requested}
            onChange={e =>
              setRequested(e.target.value)
            }
          />

          <button
            className="primary wide"
            disabled={busy || loading}
            type="submit"
          >
            🚨 SUBMIT CRIMINAL COMPLAINT
          </button>

          <p className="muted">
            All claims are investigated by the accused herself.
          </p>
        </form>
      )}

      <h3>⏳ Awaiting Verdict</h3>

      {loading ? (
        <p>Loading complaints...</p>
      ) : pending.length ? (
        pending.map(complaintCard)
      ) : (
        <p className="muted">
          No pending complaints. Moll is behaving!
        </p>
      )}

      <h3>📁 Previous Cases</h3>

      {history.length ? (
        history.map(complaintCard)
      ) : (
        <p className="muted">
          No previous criminal cases.
        </p>
      )}

      <p
        className="muted"
        style={{ textAlign: "center", marginTop: "20px" }}
      >
        For fun only. Real relationship concerns deserve
        a proper conversation.
      </p>
    </div>
  );
}
