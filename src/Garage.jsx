import React, { useEffect, useState } from "react";

const rarities = {
  Common: "#a1a1aa",
  Rare: "#38bdf8",
  Epic: "#c084fc",
  Legendary: "#facc15",
  Exclusive: "#fb7185",
  Mythical: "#f472b6"
};

const emptyCar = {
  name: "",
  rarity: "Common",
  unlock_type: "free",
  required_xp: 0,
  price: 0,
  active: true
};

const number = n => Number(n || 0).toLocaleString();

function CarPhoto({ supabase, path }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    let alive = true;
    setUrl("");

    if (path) {
      supabase.storage
        .from("garage-photos")
        .createSignedUrl(path, 3600)
        .then(({ data }) => {
          if (alive) setUrl(data?.signedUrl || "");
        });
    }

    return () => { alive = false; };
  }, [supabase, path]);

  return (
    <div style={{
      height: 180,
      background: "linear-gradient(135deg,#240c36,#080812)",
      borderRadius: 12,
      display: "grid",
      placeItems: "center",
      overflow: "hidden"
    }}>
      {url ? (
        <img
          src={url}
          alt="Garage vehicle"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover"
          }}
        />
      ) : (
        <span style={{ fontSize: 65 }}>🏎️</span>
      )}
    </div>
  );
}

export default function Garage({
  supabase,
  playerId,
  isAdmin,
  earned = 0,
  available = 0,
  onChange
}) {
  const [cars, setCars] = useState([]);
  const [owned, setOwned] = useState([]);
  const [players, setPlayers] = useState([]);
  const [target, setTarget] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCar);
  const [custom, setCustom] = useState(null);
  const [colour, setColour] = useState("");
  const [plate, setPlate] = useState("");

  async function load() {
    const [catalogue, ownership] = await Promise.all([
      supabase.from("garage_cars")
        .select("*").order("created_at"),
      supabase.from("garage_owned")
        .select("*").order("acquired_at")
    ]);

    if (catalogue.error || ownership.error) {
      setMessage(
        catalogue.error?.message ||
        ownership.error?.message
      );
      setLoading(false);
      return;
    }

    setCars(catalogue.data || []);
    setOwned(ownership.data || []);

    if (isAdmin) {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,display_name")
        .eq("role", "player");

      if (error) {
        setMessage(error.message);
      } else {
        setPlayers(data || []);
        setTarget(old => old || data?.[0]?.id || "");
      }
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [playerId, isAdmin]);

  async function perform(action, success) {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      await action();
      await load();
      if (onChange) await onChange();
      setMessage(success);
    } catch (error) {
      setMessage(error.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function rpc(name, args) {
    const { error } = await supabase.rpc(name, args);
    if (error) throw error;
  }

  const currentPlayer = isAdmin ? target : playerId;

  const collection = owned.filter(
    item => item.player_id === currentPlayer
  );

  const selected = collection.find(
    item => item.is_selected
  );

  const activeCar = cars.find(
    car => car.id === selected?.car_id
  );

  const spent = collection.reduce(
    (sum, item) => sum + Number(item.cost || 0), 0
  );

  const visible = cars.filter(car => {
    const hasCar = collection.some(
      item => item.car_id === car.id
    );

    if (!isAdmin && !car.active && !hasCar) return false;
    if (filter === "owned") return hasCar;
    if (filter === "locked") return !hasCar;
    return true;
  });

  function claim(car) {
    if (
      car.unlock_type === "purchase" &&
      !window.confirm(
        `Buy ${car.name} for ${number(car.price)} XP?`
      )
    ) return;

    perform(
      () => rpc("claim_garage_car", {
        p_car_id: car.id
      }),
      `🏁 ${car.name} added to your garage!`
    );
  }

  function editCar(car) {
    setEditing(car.id);
    setForm({
      name: car.name,
      rarity: car.rarity,
      unlock_type: car.unlock_type,
      required_xp: car.required_xp,
      price: car.price,
      active: car.active
    });
  }

  function saveCar(event) {
    event.preventDefault();

    perform(async () => {
      const payload = {
        ...form,
        name: form.name.trim(),
        required_xp: form.unlock_type === "rank"
          ? Number(form.required_xp) : 0,
        price: form.unlock_type === "purchase"
          ? Number(form.price) : 0
      };

      if (!payload.name) {
        throw new Error("Enter a vehicle name");
      }

      if (
        payload.unlock_type === "purchase" &&
        payload.price <= 0
      ) {
        throw new Error("Enter a positive XP price");
      }

      const result = editing
        ? await supabase.from("garage_cars")
            .update(payload).eq("id", editing)
        : await supabase.from("garage_cars")
            .insert(payload);

      if (result.error) throw result.error;

      setEditing(null);
      setForm({ ...emptyCar });
    }, "Vehicle saved!");
  }

  function uploadPhoto(car, file) {
    if (!file) return;

    perform(async () => {
      const extensions = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
      };

      if (!extensions[file.type]) {
        throw new Error("Use JPG, PNG or WebP");
      }

      if (file.size > 10485760) {
        throw new Error("Maximum photo size is 10 MB");
      }

      const path =
        `${car.id}/${crypto.randomUUID()}.${extensions[file.type]}`;

      const upload = await supabase.storage
        .from("garage-photos")
        .upload(path, file);

      if (upload.error) throw upload.error;

      const update = await supabase
        .from("garage_cars")
        .update({ image_url: path })
        .eq("id", car.id);

      if (update.error) {
        await supabase.storage
          .from("garage-photos").remove([path]);
        throw update.error;
      }

      if (car.image_url) {
        await supabase.storage
          .from("garage-photos")
          .remove([car.image_url]);
      }
    }, "📸 Vehicle photo updated!");
  }

  const field = {
    width: "100%",
    padding: 10,
    margin: "6px 0",
    boxSizing: "border-box",
    background: "#171020",
    color: "#fff",
    border: "1px solid #704080",
    borderRadius: 8
  };

  const panel = {
    padding: 14,
    margin: "12px 0",
    border: "1px solid #633675",
    borderRadius: 14,
    background: "#100b19"
  };

  return (
    <section style={{
      color: "#fff",
      background: "linear-gradient(160deg,#180b26,#080812)",
      padding: 12,
      borderRadius: 16
    }}>

      <header style={{
        textAlign: "center",
        padding: "20px 0",
        borderBottom: "2px solid #ec4899"
      }}>
        <div style={{
          color: "#f472b6",
          fontSize: 28,
          fontWeight: 900,
          textShadow: "0 0 16px #ec4899"
        }}>
          MOLLOK CUSTOMS
        </div>
        <div style={{ color: "#c084fc" }}>
          モロックカスタムズ
        </div>
        <small>🇯🇵 TOKYO UNDERGROUND GARAGE</small>
      </header>

      {message && (
        <div className="notice" role="status">
          {message}
        </div>
      )}

      {isAdmin && (
        <div style={panel}>
          <strong>👑 MOLL MAFIA MANAGEMENT</strong>

          <select
            style={field}
            value={target}
            onChange={e => setTarget(e.target.value)}
          >
            <option value="">Select player</option>
            {players.map(player => (
              <option key={player.id} value={player.id}>
                {player.display_name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div style={{
        ...panel,
        display: "grid",
        gridTemplateColumns: "repeat(2,1fr)",
        gap: 14,
        textAlign: "center"
      }}>
        <div>
          <small>VEHICLES OWNED</small>
          <h2>{collection.length}/{cars.length}</h2>
        </div>
        <div>
          <small>GARAGE XP SPENT</small>
          <h2>{number(spent)}</h2>
        </div>

        {!isAdmin && <>
          <div>
            <small>LIFETIME XP</small>
            <h2>{number(earned)}</h2>
          </div>
          <div>
            <small>AVAILABLE XP</small>
            <h2 style={{ color: "#4ade80" }}>
              {number(available)}
            </h2>
          </div>
        </>}
      </div>

      {activeCar && (
        <div style={{
          ...panel,
          borderColor: "#ec4899"
        }}>
          <strong style={{ color: "#f472b6" }}>
            🔑 ACTIVE VEHICLE
          </strong>

          <CarPhoto
            supabase={supabase}
            path={activeCar.image_url}
          />

          <h2>{activeCar.name}</h2>
          <p>Colour: {selected.colour}</p>
          <div style={{
            background: "#eee",
            color: "#173c2b",
            borderRadius: 6,
            padding: 8,
            textAlign: "center",
            fontWeight: 900,
            letterSpacing: 3
          }}>
            {selected.number_plate}
          </div>
        </div>
      )}

      <div style={{
        display: "flex",
        gap: 6,
        margin: "15px 0"
      }}>
        {["all", "owned", "locked"].map(item => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 8,
              border: "1px solid #ec4899",
              background: filter === item
                ? "#be185d" : "#21132d",
              color: "#fff"
            }}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>

      {loading && <p>Loading garage...</p>}

      {!loading && visible.length === 0 && (
        <p>No vehicles in this section yet.</p>
      )}

      {visible.map(car => {
        const ownership = collection.find(
          item => item.car_id === car.id
        );

        const rarityColour =
          rarities[car.rarity] || "#fff";

        const canClaim =
          car.unlock_type === "free" ||
          (car.unlock_type === "rank" &&
            earned >= car.required_xp) ||
          (car.unlock_type === "purchase" &&
            available >= car.price);

        const requirement =
          car.unlock_type === "free"
            ? "FREE STARTER VEHICLE"
            : car.unlock_type === "rank"
              ? `${number(car.required_xp)} LIFETIME XP`
              : car.unlock_type === "purchase"
                ? `${number(car.price)} XP`
                : "EXCLUSIVE MOLL MAFIA REWARD";

        return (
          <article key={car.id} style={{
            ...panel,
            borderColor: rarityColour
          }}>

            <div style={{
              color: rarityColour,
              fontWeight: 900,
              letterSpacing: 2
            }}>
              {car.rarity.toUpperCase()}
            </div>

            <CarPhoto
              supabase={supabase}
              path={car.image_url}
            />

            <h2>{car.name}</h2>

            <p style={{ color: rarityColour }}>
              {ownership
                ? "✓ OWNED"
                : `🔒 ${requirement}`}
            </p>

            {!car.active && <p>INACTIVE VEHICLE</p>}

            {ownership && (
              <>
                <p>🎨 {ownership.colour}</p>
                <p>🔢 {ownership.number_plate}</p>

                {!isAdmin && (
                  <>
                    <button
                      className="primary wide"
                      disabled={busy || ownership.is_selected}
                      onClick={() => perform(
                        () => rpc("select_garage_car", {
                          p_owned_id: ownership.id
                        }),
                        "🔑 Active vehicle changed!"
                      )}
                    >
                      {ownership.is_selected
                        ? "ACTIVE VEHICLE"
                        : "SELECT VEHICLE"}
                    </button>

                    <button
                      className="wide"
                      disabled={busy}
                      onClick={() => {
                        setCustom(ownership.id);
                        setColour(ownership.colour);
                        setPlate(ownership.number_plate);
                      }}
                    >
                      🎨 CUSTOMISE
                    </button>

                    {custom === ownership.id && (
                      <form onSubmit={e => {
                        e.preventDefault();
                        perform(async () => {
                          await rpc("customise_garage_car", {
                            p_owned_id: ownership.id,
                            p_colour: colour,
                            p_number_plate: plate
                          });
                          setCustom(null);
                        }, "Customisation saved!");
                      }}>
                        <input
                          style={field}
                          value={colour}
                          maxLength={40}
                          required
                          placeholder="Car colour"
                          onChange={e => setColour(e.target.value)}
                        />
                        <input
                          style={field}
                          value={plate}
                          maxLength={12}
                          required
                          placeholder="Number plate"
                          onChange={e => setPlate(
                            e.target.value.toUpperCase()
                          )}
                        />
                        <button
                          className="primary wide"
                          disabled={busy}
                        >
                          SAVE CUSTOMISATION
                        </button>
                      </form>
                    )}
                  </>
                )}
              </>
            )}

            {!isAdmin && !ownership && (
              <button
                className="primary wide"
                disabled={busy || !canClaim || !car.active}
                onClick={() => claim(car)}
              >
                {!canClaim
                  ? "🔒 LOCKED"
                  : car.unlock_type === "purchase"
                    ? `BUY FOR ${number(car.price)} XP`
                    : "CLAIM VEHICLE"}
              </button>
            )}

            {isAdmin && (
              <>
                <button
                  className="wide"
                  disabled={busy}
                  onClick={() => editCar(car)}
                >
                  ✏️ EDIT VEHICLE
                </button>

                <label style={{
                  display: "block",
                  marginTop: 10
                }}>
                  📸 Upload vehicle photo
                  <input
                    style={field}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={e => {
                      uploadPhoto(car, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  className="primary wide"
                  disabled={
                    busy || !target ||
                    !!ownership || !car.active
                  }
                  onClick={() => perform(
                    () => rpc("award_garage_car", {
                      p_player_id: target,
                      p_car_id: car.id
                    }),
                    "🎁 Vehicle awarded for free!"
                  )}
                >
                  {ownership
                    ? "ALREADY OWNED"
                    : "🎁 AWARD VEHICLE"}
                </button>
              </>
            )}
          </article>
        );
      })}

      {isAdmin && (
        <form style={panel} onSubmit={saveCar}>
          <h2>
            {editing ? "✏️ Edit vehicle" : "➕ Add vehicle"}
          </h2>

          <input
            style={field}
            required
            placeholder="Vehicle name"
            value={form.name}
            onChange={e => setForm({
              ...form, name: e.target.value
            })}
          />

          <label>Rarity</label>
          <select
            style={field}
            value={form.rarity}
            onChange={e => setForm({
              ...form, rarity: e.target.value
            })}
          >
            {Object.keys(rarities).map(rarity => (
              <option key={rarity}>{rarity}</option>
            ))}
          </select>

          <label>Unlock method</label>
          <select
            style={field}
            value={form.unlock_type}
            onChange={e => setForm({
              ...form, unlock_type: e.target.value
            })}
          >
            <option value="free">Free</option>
            <option value="rank">Lifetime XP</option>
            <option value="purchase">XP purchase</option>
            <option value="special">Exclusive reward</option>
          </select>

          {form.unlock_type === "rank" && (
            <>
              <label>Required lifetime XP</label>
              <input
                style={field}
                type="number"
                min="0"
                required
                value={form.required_xp}
                onChange={e => setForm({
                  ...form, required_xp: e.target.value
                })}
              />
            </>
          )}

          {form.unlock_type === "purchase" && (
            <>
              <label>Purchase price</label>
              <input
                style={field}
                type="number"
                min="1"
                required
                value={form.price}
                onChange={e => setForm({
                  ...form, price: e.target.value
                })}
              />
            </>
          )}

          <label>
            <input
              type="checkbox"
              checked={form.active}
              onChange={e => setForm({
                ...form, active: e.target.checked
              })}
            />
            {" "}Active vehicle
          </label>

          <button
            className="primary wide"
            disabled={busy}
          >
            SAVE VEHICLE
          </button>

          {editing && (
            <button
              type="button"
              className="wide"
              onClick={() => {
                setEditing(null);
                setForm({ ...emptyCar });
              }}
            >
              CANCEL EDIT
            </button>
          )}
        </form>
      )}

      <p style={{
        textAlign: "center",
        color: "#a78bfa",
        fontSize: 12,
        letterSpacing: 2
      }}>
        EST. 23 MAY • MOLL MAFIA
      </p>
    </section>
  );
}
