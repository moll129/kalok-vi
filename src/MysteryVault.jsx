import React, { useState, useEffect } from "react";

export default function MysteryVault({ supabase, isAdmin, onRefresh }) {
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState("");
  const [photos, setPhotos] = useState([]);
  const [revealed, setRevealed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
      (data || []).map(async (photo) => {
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
  }, [supabase, isAdmin]);

  async function uploadPhoto() {
    if (!file || busy) return;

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
          caption: caption,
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
    }
  }

  async function openBox() {
    if (busy) return;

    setBusy(true);
    setMessage("");
    setRevealed(null);

    try {
      const { data: photoId, error } = await supabase
        .rpc("open_mystery_box");

      if (error) throw error;

      if (onRefresh) await onRefresh();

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

      setRevealed({
        ...photo,
        url: signed.signedUrl
      });

      setMessage("MYSTERY PHOTO UNLOCKED!");
      await loadPhotos();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const buttonStyle = {
    background: "#e6b94e",
    color: "#111",
    border: "none",
    borderRadius: 10,
    padding: 15,
    width: "100%",
    fontWeight: "bold",
    marginTop: 12
  };

  const imageStyle = {
    width: "100%",
    borderRadius: 12,
    marginTop: 10
  };

  return (
    <section style={{
      background: "#141414",
      border: "1px solid #e6b94e",
      borderRadius: 16,
      padding: 20,
      margin: "16px 0",
      color: "#fff",
      textAlign: "center"
    }}>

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
          <div style={{
            fontSize: 90,
            filter: "drop-shadow(0 0 18px #b88b35)",
            padding: 15
          }}>
            🎁
          </div>

          <p>Unlock a secret photo from your girlfriend.</p>

          <button
            style={buttonStyle}
            disabled={busy}
            onClick={openBox}
          >
            {busy ? "OPENING..." : "OPEN BOX — 250 XP"}
          </button>

          <p style={{ color: "#999", fontSize: 12 }}>
            Secret photos • No duplicates
          </p>
        </>
      )}

      {message && (
        <p style={{ color: "#e6b94e" }}>{message}</p>
      )}

      {revealed && (
        <div style={{
          border: "2px solid #e6b94e",
          padding: 12,
          borderRadius: 12,
          marginTop: 15
        }}>
          <h3>✨ REWARD UNLOCKED ✨</h3>
          <img
            src={revealed.url}
            alt="Unlocked reward"
            style={imageStyle}
          />
          <p>{revealed.caption}</p>
        </div>
      )}

      <h3 style={{ color: "#e6b94e", marginTop: 25 }}>
        {isAdmin ? "YOUR SECRET PHOTOS" : "UNLOCKED COLLECTION"}
      </h3>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 10
      }}>
        {photos.map(photo => (
          <div key={photo.id}>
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
