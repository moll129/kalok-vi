import React, { useEffect, useState } from "react";

const BUCKET = "mission-evidence";
const MAX_SIZE = 10 * 1024 * 1024;

export async function uploadEvidence(supabase, playerId, missionId, file) {
  if (!file) return null;

  const extensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensions[file.type];

  if (!extension) {
    throw new Error("Please choose a JPG, PNG or WebP photo.");
  }

  if (file.size > MAX_SIZE) {
    throw new Error("Photo must be smaller than 10 MB.");
  }

  const path = `${playerId}/${missionId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) throw error;

  return path;
}

export function EvidencePicker({ file, onChange, required, disabled }) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectPhoto(e) {
    const selected = e.target.files?.[0];

    if (!selected) return;

    setError("");

    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      e.target.value = "";
      return;
    }

    if (selected.size > MAX_SIZE) {
      setError("Photo must be smaller than 10 MB.");
      e.target.value = "";
      return;
    }

    onChange(selected);
    e.target.value = "";
  }

  return (
    <div style={{
      border: "1px dashed #ec4899",
      borderRadius: "12px",
      padding: "16px",
      margin: "16px 0",
      textAlign: "center"
    }}>
      <h3 style={{ color: "#f472b6" }}>
        📸 MISSION EVIDENCE
      </h3>

      <p className="muted">
        {required
          ? "Photographic evidence required."
          : "Optional photographic evidence."}
      </p>

      {preview && (
        <img
          src={preview}
          alt="Selected mission evidence"
          style={{
            width: "100%",
            maxHeight: "350px",
            objectFit: "contain",
            borderRadius: "10px",
            marginBottom: "12px"
          }}
        />
      )}

      <label style={{
        display: "block",
        padding: "14px",
        margin: "10px 0",
        borderRadius: "8px",
        background: "#432044",
        color: "#ffffff",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1
      }}>
        📷 {file ? "CHANGE PHOTO" : "CHOOSE PHOTO"}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled}
          onChange={selectPhoto}
          style={{ display: "none" }}
        />
      </label>

      {file && (
        <button
          type="button"
          className="primary wide"
          disabled={disabled}
          onClick={() => onChange(null)}
        >
          REMOVE PHOTO
        </button>
      )}

      {error && <p className="notice">{error}</p>}

      <p className="muted" style={{ fontSize: "12px" }}>
        PRIVATE EVIDENCE · MAX 10 MB
      </p>
    </div>
  );
}

export function EvidenceViewer({ supabase, path }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    setUrl("");
    setError("");

    if (!path) return;

    async function loadPhoto() {
      try {
        const { data, error } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(path, 300);

        if (error) throw error;

        if (!cancelled) setUrl(data.signedUrl);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load photo.");
        }
      }
    }

    loadPhoto();

    return () => {
      cancelled = true;
    };
  }, [supabase, path]);

  if (!path) {
    return <p className="muted">No photographic evidence submitted.</p>;
  }

  return (
    <div style={{
      border: "1px solid #ec4899",
      borderRadius: "12px",
      padding: "12px",
      margin: "12px 0",
      width: "100%",
      boxSizing: "border-box"
    }}>
      <h3 style={{ color: "#f472b6" }}>
        📁 CLASSIFIED EVIDENCE
      </h3>

      {error && <p className="notice">{error}</p>}

      {!url && !error && (
        <p className="muted">Loading evidence...</p>
      )}

      {url && (
        <>
          <img
            src={url}
            alt="Submitted mission evidence"
            style={{
              width: "100%",
              maxHeight: "400px",
              objectFit: "contain",
              borderRadius: "8px"
            }}
          />

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "block",
              textAlign: "center",
              color: "#f472b6",
              marginTop: "12px"
            }}
          >
            VIEW FULL PHOTO
          </a>
        </>
      )}
    </div>
  );
}
