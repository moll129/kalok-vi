import React, { useEffect, useState } from "react";

const ranks = [
  [0, "🐀 Untrained Boyfriend"],
  [500, "🐕 Certified Good Boy"],
  [1500, "🦶 Professional Simp"],
  [3000, "🧎 Down Bad Criminal"],
  [5000, "🏴‍☠️ Captain of the Moll Mafia"],
  [10000, "💳 Girlfriend's Financial Victim"],
  [20000, "🚨 Wanted for Excessive Simping"],
  [35000, "💍 Legally Husband Material"],
  [50000, "⛓️ Serving a Life Sentence with Moll"],
  [100000, "👑 Supreme Leader of Mollok"]
];

export default function BoyfriendLicence({
  supabase,
  playerId,
  earned = 0,
  completed = 0,
  isAdmin = false
}) {
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const xp = Math.max(0, Number(earned) || 0);

  let level = 0;

  ranks.forEach((rank, i) => {
    if (xp >= rank[0]) level = i;
  });

  const stars = Math.ceil((level + 1) / 2);
  const gold = xp >= 35000;
  const accent = gold ? "#facc15" : "#f472b6";

  useEffect(() => {
    let active = true;

    async function loadPhoto() {
      setPhoto("");

      if (!playerId) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("licence_photo_path")
        .eq("id", playerId)
        .single();

      if (!active) return;

      if (error) {
        setMessage(error.message);
        return;
      }

      if (data?.licence_photo_path) {
        const result = await supabase.storage
          .from("licence-photos")
          .createSignedUrl(data.licence_photo_path, 3600);

        if (!active) return;

        if (result.error) {
          setMessage(result.error.message);
        } else {
          setPhoto(result.data.signedUrl);
        }
      }
    }

    loadPhoto();

    const timer = setInterval(loadPhoto, 3300000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [supabase, playerId]);

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || !isAdmin || !playerId || busy) return;

    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp"
    };

    if (!extensions[file.type]) {
      setMessage("Please choose a JPG, PNG or WEBP photo.");
      return;
    }

    if (file.size > 10485760) {
      setMessage("Photo must be smaller than 10MB.");
      return;
    }

    setBusy(true);
    setMessage("");

    let path = "";
    let saved = false;

    try {
      const old = await supabase
        .from("profiles")
        .select("licence_photo_path")
        .eq("id", playerId)
        .single();

      if (old.error) throw old.error;

      path = `${playerId}/${crypto.randomUUID()}.${extensions[file.type]}`;

      const upload = await supabase.storage
        .from("licence-photos")
        .upload(path, file, {
          contentType: file.type
        });

      if (upload.error) throw upload.error;

      const update = await supabase.rpc(
        "set_licence_photo",
        {
          p_player_id: playerId,
          p_path: path
        }
      );

      if (update.error) throw update.error;

      saved = true;

      const signed = await supabase.storage
        .from("licence-photos")
        .createSignedUrl(path, 3600);

      if (signed.error) throw signed.error;

      setPhoto(signed.data.signedUrl);

      if (old.data?.licence_photo_path) {
        const cleanup = await supabase.storage
          .from("licence-photos")
          .remove([old.data.licence_photo_path]);

        if (cleanup.error) {
          setMessage("Mugshot saved. Old photo cleanup failed.");
          return;
        }
      }

      setMessage("MUGSHOT SUCCESSFULLY REGISTERED ❤️");
    } catch (error) {
      if (path && !saved) {
        await supabase.storage
          .from("licence-photos")
          .remove([path]);
      }

      setMessage(
        saved
          ? "Photo saved. Refresh to view it."
          : error.message || "Photo upload failed."
      );
    } finally {
      setBusy(false);
    }
  }

  const label = {
    fontSize: "10px",
    letterSpacing: "2px",
    color: "#c4b5d4",
    margin: "10px 0 3px"
  };

  const field = {
    fontWeight: "bold",
    margin: "0",
    overflowWrap: "anywhere"
  };

  return (
    <section className="panel">
      <p className="eyebrow">
        OFFICIAL PLAYER IDENTIFICATION
      </p>

      <div style={{
        background: "linear-gradient(145deg, #291638, #110d20)",
        border: `2px solid ${accent}`,
        borderRadius: "18px",
        padding: "16px",
        color: "#ffffff",
        boxShadow: `0 0 25px ${accent}35`
      }}>

        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "35px" }}>🛡️</div>

          <p style={{
            color: accent,
            fontSize: "11px",
            letterSpacing: "3px"
          }}>
            MOLL MAFIA GOVERNMENT
          </p>

          <h2 style={{
            color: accent,
            margin: "8px 0"
          }}>
            BOYFRIEND LICENCE
          </h2>

          <p style={{ fontSize: "10px" }}>
            DEPARTMENT OF ROMANTIC CRIMES
          </p>
        </div>

        <hr style={{ borderColor: accent, opacity: 0.4 }}/>

        <div style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)",
          gap: "12px",
          alignItems: "center"
        }}>

          <div>
            <div style={{
              aspectRatio: "3 / 4",
              border: `1px solid ${accent}`,
              borderRadius: "8px",
              overflow: "hidden",
              background: "repeating-linear-gradient(0deg, #302638 0px, #302638 28px, #65546b 29px, #302638 30px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              {photo ? (
                <img
                  src={photo}
                  alt="Kalok's official mugshot"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover"
                  }}
                />
              ) : (
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "45px" }}>👤</div>
                  <small>MUGSHOT PENDING</small>
                </div>
              )}
            </div>

            <p style={{
              background: "#09090b",
              padding: "7px",
              textAlign: "center",
              fontFamily: "monospace",
              color: "#ffffff",
              fontSize: "13px",
              letterSpacing: "2px"
            }}>
              MOLL-6969
            </p>
          </div>

          <div>
            <p style={label}>LICENCE HOLDER</p>
            <h2 style={{ margin: 0 }}>KALOK</h2>

            <p style={label}>LICENCE NUMBER</p>
            <p style={{ ...field, color: accent }}>
              MOLL-6969
            </p>

            <p style={label}>ISSUED BY</p>
            <p style={field}>Moll Mafia HQ</p>

            <p style={label}>ISSUE DATE</p>
            <p style={field}>23 MAY</p>

            <p style={label}>EXPIRY DATE</p>
            <p style={field}>NEVER ♡</p>
          </div>
        </div>

        <hr style={{ borderColor: accent, opacity: 0.4 }}/>

        <p style={label}>CURRENT RANK</p>
        <h3 style={{ color: accent, margin: "5px 0" }}>
          {ranks[level][1]}
        </h3>

        <p style={label}>WANTED LEVEL</p>

        <div style={{
          color: "#facc15",
          fontSize: "26px",
          letterSpacing: "5px"
        }}>
          {"★".repeat(stars)}
          <span style={{ opacity: 0.2 }}>
            {"★".repeat(5 - stars)}
          </span>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px"
        }}>
          <div>
            <p style={label}>LIFETIME XP</p>
            <p style={field}>{xp.toLocaleString()}</p>
          </div>

          <div>
            <p style={label}>MISSIONS COMPLETED</p>
            <p style={field}>{completed}</p>
          </div>

          <div>
            <p style={label}>RELATIONSHIP STATUS</p>
            <p style={field}>Happily taken ❤️</p>
          </div>

          <div>
            <p style={label}>LICENCE STATUS</p>
            <p style={{ ...field, color: "#4ade80" }}>
              ✓ VALID
            </p>
          </div>
        </div>

        <div style={{
          border: `1px solid ${accent}`,
          borderRadius: "10px",
          padding: "12px",
          marginTop: "18px"
        }}>
          <p style={{
            color: accent,
            fontSize: "11px",
            letterSpacing: "2px"
          }}>
            AUTHORISED ACTIVITIES
          </p>

          <p style={{ fontSize: "13px" }}>
            Kissing Moll, unlimited consensual cuddles,
            snack deliveries and girlfriend worship.
          </p>
        </div>

        <div style={{ marginTop: "20px" }}>
          <div style={{
            fontFamily: "cursive",
            fontStyle: "italic",
            color: accent,
            fontSize: "30px"
          }}>
            Moll ♡
          </div>

          <p style={label}>AUTHORISING SIGNATURE</p>
        </div>

        <p style={{
          textAlign: "center",
          fontSize: "9px",
          letterSpacing: "2px",
          opacity: 0.6,
          marginTop: "20px"
        }}>
          GRAND THEFT MOLLOK • FICTIONAL ID
        </p>
      </div>

      {isAdmin && (
        <div style={{ marginTop: "18px" }}>
          <p className="eyebrow">
            MOLL HQ — LICENCE MANAGEMENT
          </p>

          <label
            className="primary wide"
            style={{
              display: "block",
              textAlign: "center",
              padding: "14px",
              borderRadius: "10px",
              cursor: busy || !playerId ? "default" : "pointer",
              opacity: busy || !playerId ? 0.5 : 1
            }}
          >
            {busy
              ? "REGISTERING MUGSHOT..."
              : photo
                ? "📸 CHANGE MUGSHOT"
                : "📸 UPLOAD MUGSHOT"}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={uploadPhoto}
              disabled={busy || !playerId}
              style={{ display: "none" }}
            />
          </label>
        </div>
      )}

      {message && (
        <p className="notice">{message}</p>
      )}
    </section>
  );
          }
