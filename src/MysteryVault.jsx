import React, { useState, useEffect, useRef } from "react";

export default function MysteryVault({ supabase, isAdmin, onRefresh }) {
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState("");
  const [photos, setPhotos] = useState([]);
  const [revealed, setRevealed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [opening, setOpening] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const audioRef = useRef(null);
  const lock = useRef(false);

  function prepareSound() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audioRef.current) audioRef.current = new Audio();
      audioRef.current.resume().catch(() => {});
    } catch {}
  }

  function playRewardSound() {
    try {
      const audio = audioRef.current;
      if (!audio) return;

      [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const start = audio.currentTime + i * 0.13;

        oscillator.type = "triangle";
        oscillator.frequency.value = note;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.15, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);

        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.4);
      });
    } catch {}
  }

  async function loadPhotos() {
    const { data, error } = await supabase
      .from("mystery_photos")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    const items = await Promise.all(
      (data || []).map(async photo => {
        const { data: signed } = await supabase.storage
          .from("mystery-vault")
          .createSignedUrl(photo.storage_path, 300);

        return {
          ...photo,
          url: signed?.signedUrl
        };
      })
    );

    setPhotos(items);
  }

  useEffect(() => {
    loadPhotos();

    const timer = setInterval(loadPhotos, 240000);

    return () => clearInterval(timer);
  }, [supabase, isAdmin]);

  useEffect(() => {
    if (!celebrate) return;
    const timer = setTimeout(() => setCelebrate(false), 3500);
    return () => clearTimeout(timer);
  }, [celebrate]);

  async function uploadPhoto() {
    if (!file || lock.current) return;

    lock.current = true;
    setBusy(true);
    setMessage("");

    try {
      const path = crypto.randomUUID();

      const { error: uploadError } = await supabase.storage
        .from("mystery-vault")
        .upload(path, file);

      if (uploadError) throw uploadError;

      const { error } = await supabase
        .from("mystery_photos")
        .insert({
          storage_path: path,
          caption,
          active: true
        });

      if (error) throw error;

      setFile(null);
      setCaption("");
      setMessage("Secret photo added!");
      await loadPhotos();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  async function openBox() {
    if (lock.current) return;

    lock.current = true;
    prepareSound();
    setBusy(true);
    setOpening(true);
    setCelebrate(false);
    setRevealed(null);
    setMessage("");

    let purchased = false;

    try {
      const { data: photoId, error } = await supabase
        .rpc("open_mystery_box");

      if (error) throw error;

      purchased = true;

      const { data: photo, error: photoError } = await supabase
        .from("mystery_photos")
        .select("*")
        .eq("id", photoId)
        .single();

      if (photoError) throw photoError;

      const { data: signed, error: signedError } =
        await supabase.storage
          .from("mystery-vault")
          .createSignedUrl(photo.storage_path, 300);

      if (signedError) throw signedError;

      await new Promise(resolve => setTimeout(resolve, 2000));

      setOpening(false);

      setRevealed({
        ...photo,
        url: signed.signedUrl
      });

      setCelebrate(true);
      playRewardSound();

      if (navigator.vibrate) {
        navigator.vibrate([80, 50, 150]);
      }

      setMessage("MYSTERY PHOTO UNLOCKED!");

      await loadPhotos();

    } catch (error) {
      setMessage(
        purchased
          ? "Reward purchased! Refresh to view your unlocked collection."
          : error.message
      );
    } finally {
      setOpening(false);
      setBusy(false);
      lock.current = false;

      if (purchased && onRefresh) {
        try {
          await onRefresh();
        } catch {}
      }
    }
  }

  const buttonStyle = {
    background: "linear-gradient(135deg,#ffe7a0,#d4a437)",
    color: "#111",
    border: "none",
    borderRadius: 10,
    padding: 15,
    width: "100%",
    fontWeight: "bold",
    marginTop: 12,
    boxShadow: "0 0 15px #d4a43744"
  };

  const imageStyle = {
    width: "100%",
    borderRadius: 12,
    marginTop: 10
  };

  return (
    <section style={{
      position: "relative",
      overflow: "hidden",
      background: "linear-gradient(160deg,#201b10,#101010)",
      border: "1px solid #e6b94e",
      borderRadius: 16,
      padding: 20,
      margin: "16px 0",
      color: "#fff",
      textAlign: "center"
    }}>

      <style>{`
        @keyframes vaultShake {
          0%,100% { transform: rotate(0) scale(1); }
          25% { transform: rotate(-12deg) scale(1.12); }
          75% { transform: rotate(12deg) scale(1.12); }
        }

        @keyframes vaultGlow {
          from {
            filter: drop-shadow(0 0 10px gold);
          }
          to {
            filter: drop-shadow(0 0 40px gold) brightness(1.4);
          }
        }

        @keyframes vaultReveal {
          from {
            opacity: 0;
            transform: scale(0.65);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes vaultConfetti {
          0% {
            transform: translateY(-30px) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(750px) rotate(720deg);
            opacity: 0;
          }
        }

        @keyframes vaultPulse {
          0%,100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }

        @media (prefers-reduced-motion: reduce) {
          .vault-motion {
            animation: none !important;
          }
        }
      `}</style>

      {celebrate && (
        <div style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 10
        }}>
          {Array.from({ length: 55 }, (_, i) => (
            <span
              key={i}
              className="vault-motion"
              style={{
                position: "absolute",
                top: -20,
                left: `${(i * 37) % 100}%`,
                width: 6 + i % 7,
                height: 10 + i % 9,
                background: [
                  "#ffd700",
                  "#ffffff",
                  "#e6b94e",
                  "#ff69b4",
                  "#fff0a0"
                ][i % 5],
                borderRadius: i % 2 ? "50%" : "2px",
                animation: `vaultConfetti ${2 + (i % 8) / 10}s ease-out ${(i % 9) / 15}s both`
              }}
            />
          ))}
        </div>
      )}

      <p style={{
        color: "#b69a5a",
        letterSpacing: 3,
        fontSize: 10
      }}>
        CLASSIFIED REWARDS
      </p>

      <h2 style={{ color: "#e6b94e" }}>
        🔐 MYSTERY VAULT
      </h2>

      {isAdmin ? (
        <>
          <p>Upload secret photos for Kalok.</p>

          <input
            type="file"
            accept="image/*"
            onChange={e => setFile(e.target.files[0])}
            style={{ maxWidth: "100%" }}
          />

          <input
            value={caption}
            placeholder="Secret caption..."
            onChange={e => setCaption(e.target.value)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: 12,
              marginTop: 12
            }}
          />

          <button
            style={buttonStyle}
            disabled={busy || !file}
            onClick={uploadPhoto}
          >
            {busy ? "UPLOADING..." : "ADD SECRET PHOTO"}
          </button>
        </>
      ) : (
        <>
          <div
            className="vault-motion"
            style={{
              fontSize: 100,
              padding: 20,
              filter: "drop-shadow(0 0 18px #b88b35)",
              animation: opening
                ? "vaultShake 0.18s infinite, vaultGlow 0.5s infinite alternate"
                : "vaultPulse 2.5s infinite"
            }}
          >
            {celebrate ? "✨" : "🎁"}
          </div>

          <p style={{
            color: opening ? "#ffd700" : "#ddd",
            fontWeight: opening ? "bold" : "normal"
          }}>
            {opening
              ? "DECRYPTING SECRET REWARD..."
              : "Unlock a secret photo from your girlfriend."}
          </p>

          <button
            style={{
              ...buttonStyle,
              opacity: busy ? 0.6 : 1
            }}
            disabled={busy}
            onClick={openBox}
          >
            {busy ? "UNLOCKING..." : "OPEN BOX — 250 XP"}
          </button>

          <p style={{ color: "#999", fontSize: 12 }}>
            Secret photos • No duplicates
          </p>
        </>
      )}

      {message && (
        <p style={{
          color: "#e6b94e",
          fontWeight: "bold"
        }}>
          {message}
        </p>
      )}

      {revealed && (
        <div
          className="vault-motion"
          style={{
            border: "2px solid #ffd700",
            padding: 12,
            borderRadius: 12,
            marginTop: 15,
            background: "#211b0c",
            boxShadow: "0 0 25px #ffd70055",
            animation: "vaultReveal 0.65s ease-out"
          }}
        >
          <p style={{
            color: "#e6b94e",
            letterSpacing: 3,
            fontSize: 10
          }}>
            MISSION REWARD
          </p>

          <h3 style={{ color: "#ffd700" }}>
            ✨ REWARD UNLOCKED ✨
          </h3>

          <img
            src={revealed.url}
            alt="Unlocked reward"
            style={imageStyle}
          />

          <p>{revealed.caption}</p>
        </div>
      )}

      <h3 style={{
        color: "#e6b94e",
        marginTop: 25
      }}>
        {isAdmin
          ? "YOUR SECRET PHOTOS"
          : "UNLOCKED COLLECTION"}
      </h3>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 10
      }}>
        {photos.map(photo => (
          <div key={photo.id} style={{
            background: "#ffffff08",
            padding: 8,
            borderRadius: 10
          }}>
            {photo.url && (
              <img
                src={photo.url}
                alt="Mystery reward"
                style={imageStyle}
              />
            )}
            <p>{photo.caption}</p>
          </div>
        ))}
      </div>

      {!photos.length && (
        <p style={{ color: "#999" }}>
          No photos yet.
        </p>
      )}

    </section>
  );
}
