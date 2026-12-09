import React, { useEffect, useState } from "react";

export default function BlackMarket({
  supabase, isAdmin, earned, onChange
}) {
  const [rewards, setRewards] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState(100);
  const [emoji, setEmoji] = useState("🎁");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);

  async function load() {
    const [r, d] = await Promise.all([
      supabase.from("rewards")
        .select("*")
        .order("cost"),
      supabase.from("reward_redemptions")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (r.error || d.error) {
      setError(r.error?.message || d.error?.message);
      setReady(false);
      return;
    }

    setRewards(r.data || []);
    setRedemptions(d.data || []);
    setReady(true);
  }

  useEffect(() => {
    load();
  }, [supabase, isAdmin, earned]);

  const spent = redemptions
    .filter(r => r.status !== "cancelled")
    .reduce((sum, r) => sum + r.cost, 0);

  const available = Math.max(0, earned - spent);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCost(100);
    setEmoji("🎁");
    setEditing(null);
  }

  async function action(run, message) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await run();

      if (result.error) throw result.error;

      setNotice(message);
      await load();
      if (onChange) await onChange();
      return true;
    } catch (e) {
      setError(e.message || "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveReward(e) {
    e.preventDefault();

    const values = {
      title: title.trim(),
      description,
      cost: Number(cost),
      emoji: emoji || "🎁"
    };

    const ok = await action(
      () => editing
        ? supabase.from("rewards")
            .update(values).eq("id", editing)
        : supabase.from("rewards")
            .insert({ ...values, active: true }),
      editing ? "Reward updated!" : "Reward created!"
    );

    if (ok) resetForm();
  }

  function editReward(r) {
    setEditing(r.id);
    setTitle(r.title);
    setDescription(r.description);
    setCost(r.cost);
    setEmoji(r.emoji);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function redeem(r) {
    if (!window.confirm(
      `Redeem ${r.title} for ${r.cost} XP?`
    )) return;

    await action(
      () => supabase.rpc("redeem_reward", {
        p_reward_id: r.id
      }),
      "Reward purchased! Awaiting Moll."
    );
  }

  async function review(id, status) {
    if (!window.confirm(
      status === "cancelled"
        ? "Cancel this reward and refund the XP?"
        : "Mark this reward as fulfilled?"
    )) return;

    await action(
      () => supabase.rpc("review_reward", {
        p_redemption_id: id,
        p_status: status
      }),
      status === "cancelled"
        ? "Reward cancelled. XP refunded!"
        : "Reward fulfilled!"
    );
  }

  return (
    <section className="panel">
      <p className="eyebrow">EXCLUSIVE PLAYER ACCESS</p>
      <h2>🛍️ MOLL'S BLACK MARKET</h2>
      <p className="muted">
        Earn XP. Spend wisely. Enjoy your girlfriend perks.
      </p>

      {error && <p className="notice">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <section className="stats">
        <div>
          <span>AVAILABLE XP</span>
          <b className="pink">{ready ? available : "—"}</b>
        </div>
        <div>
          <span>LIFETIME XP</span>
          <b>{earned}</b>
        </div>
        <div>
          <span>XP SPENT</span>
          <b>{ready ? spent : "—"}</b>
        </div>
      </section>

      {isAdmin && (
        <form className="mission-form" onSubmit={saveReward}>
          <h2>
            {editing ? "EDIT REWARD" : "CREATE REWARD"}
          </h2>

          <label>Reward name</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="10 kisses"
            required
          />

          <label>Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
          />

          <label>Emoji</label>
          <input
            value={emoji}
            onChange={e => setEmoji(e.target.value)}
            placeholder="💋"
          />

          <label>XP price</label>
          <input
            type="number"
            min="1"
            step="1"
            value={cost}
            onChange={e => setCost(e.target.value)}
            required
          />

          <button className="primary wide" disabled={busy}>
            {editing ? "SAVE CHANGES" : "CREATE REWARD"}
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
      )}

      <h2>{isAdmin ? "MANAGE REWARDS" : "AVAILABLE REWARDS"}</h2>

      {rewards.filter(r => isAdmin || r.active).map(r => (
        <article className="mission" key={r.id}>
          <div className="mission-meta">
            <span>{r.active ? "AVAILABLE" : "INACTIVE"}</span>
            <b>{r.cost} XP</b>
          </div>

          <h3>{r.emoji} {r.title}</h3>
          <p>{r.description}</p>

          {isAdmin ? (
            <>
              <button
                className="primary wide"
                disabled={busy}
                onClick={() => editReward(r)}
              >
                EDIT REWARD
              </button>
              <p/>
              <button
                className="primary wide"
                disabled={busy}
                onClick={() => action(
                  () => supabase.from("rewards")
                    .update({ active: !r.active })
                    .eq("id", r.id),
                  r.active ? "Reward deactivated" : "Reward activated"
                )}
              >
                {r.active ? "DEACTIVATE" : "REACTIVATE"}
              </button>
            </>
          ) : (
            <button
              className="primary wide"
              disabled={busy || !ready || available < r.cost}
              onClick={() => redeem(r)}
            >
              {available < r.cost
                ? "🔒 NOT ENOUGH XP"
                : "REDEEM REWARD"}
            </button>
          )}
        </article>
      ))}

      {ready && !rewards.some(r => isAdmin || r.active) && (
        <p className="muted">
          Moll is stocking the Black Market...
        </p>
      )}

      <h2>
        {isAdmin ? "REDEMPTION REQUESTS" : "MY PURCHASES"}
      </h2>

      {redemptions.map(d => {
        const reward = rewards.find(r => r.id === d.reward_id);

        return (
          <article className="mission" key={d.id}>
            <div className="mission-meta">
              <span>{d.status.toUpperCase()}</span>
              <b>{d.cost} XP</b>
            </div>

            <h3>
              {reward?.emoji || "🎁"} {reward?.title || "Reward"}
            </h3>

            <p className="muted">
              {new Date(d.created_at).toLocaleDateString("en-GB")}
            </p>

            {d.status === "pending" && !isAdmin && (
              <p>Awaiting Moll's delivery 💕</p>
            )}

            {d.status === "cancelled" && (
              <p>XP refunded</p>
            )}

            {isAdmin && d.status === "pending" && (
              <div className="review">
                <button
                  disabled={busy}
                  onClick={() => review(d.id, "fulfilled")}
                >
                  Fulfil
                </button>
                <button
                  className="reject"
                  disabled={busy}
                  onClick={() => review(d.id, "cancelled")}
                >
                  Cancel & refund
                </button>
              </div>
            )}
          </article>
        );
      })}

      {ready && redemptions.length === 0 && (
        <p className="muted">No purchases yet.</p>
      )}
    </section>
  );
}
