
import React, { useEffect, useRef, useState } from "react";
import { playSound } from "./GameSounds";

export default function BoyfriendContract({
  supabase,
  isAdmin,
  playerId
}) {
  const [contract, setContract] = useState(null);
  const [signatures, setSignatures] = useState([]);
  const [rules, setRules] = useState([]);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasInk, setHasInk] = useState(false);

  const canvas = useRef(null);
  const drawing = useRef(false);

  const pink = "#ff49b6";
  const gold = "#ffd166";

  const panel = {
    background: "#21152d",
    border: "1px solid #59304e",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14
  };

  const button = {
    background: "#38213f",
    color: pink,
    border: "1px solid #ff49b6",
    borderRadius: 10,
    padding: "12px 14px",
    fontWeight: 800,
    cursor: "pointer"
  };

  async function load() {
    const [c, s] = await Promise.all([
      supabase.from("boyfriend_contract")
        .select("*").eq("id", 1).single(),
      supabase.from("contract_signatures")
        .select("*")
    ]);

    if (c.error || s.error) {
      setMessage((c.error || s.error).message);
      return;
    }

    setContract(c.data);
    setSignatures(s.data || []);
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [playerId]);

  const valid = signatures.filter(
    s => s.contract_version === contract?.version
  );

  const own = valid.find(
    s => s.user_id === playerId
  );

  const other = valid.find(
    s => s.user_id !== playerId
  );

  const moll = isAdmin ? own : other;
  const kalok = isAdmin ? other : own;
  const complete = Boolean(moll && kalok);

  useEffect(() => {
    clearSignature();
  }, [contract?.version, playerId]);

  function point(e) {
    const c = canvas.current;
    const rect = c.getBoundingClientRect();

    return {
      x: (e.clientX - rect.left) * c.width / rect.width,
      y: (e.clientY - rect.top) * c.height / rect.height
    };
  }

  function startDrawing(e) {
    if (busy) return;

    e.preventDefault();

    const c = canvas.current;
    c.setPointerCapture(e.pointerId);

    const ctx = c.getContext("2d");
    const p = point(e);

    ctx.strokeStyle = pink;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(p.x, p.y);

    drawing.current = true;
  }

  function draw(e) {
    if (!drawing.current || busy) return;

    e.preventDefault();

    const ctx = canvas.current.getContext("2d");
    const p = point(e);

    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    setHasInk(true);
  }

  function stopDrawing() {
    drawing.current = false;
  }

  function clearSignature() {
    drawing.current = false;

    const c = canvas.current;

    if (c) {
      c.getContext("2d").clearRect(
        0, 0, c.width, c.height
      );
    }

    setHasInk(false);
  }

  async function sign() {
    if (!hasInk || busy || !contract) return;

    setBusy(true);
    setMessage("");

    try {
      const signature = canvas.current.toDataURL(
        "image/png"
      );

      const { error } = await supabase.rpc(
        "sign_boyfriend_contract",
        {
          p_signature: signature,
          p_version: contract.version
        }
      );

      if (error) throw error;

      playSound("success");
      clearSignature();

      setMessage("Signature accepted! Officially taken.");
      await load();

    } catch (error) {
      playSound("error");
      setMessage(error.message);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function saveRules() {
    const clean = rules.map(r => r.trim()).filter(Boolean);

    if (!clean.length || busy) return;

    setBusy(true);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "update_boyfriend_contract",
        { p_rules: clean }
      );

      if (error) throw error;

      setEditing(false);
      playSound("success");

      setMessage(
        "Contract saved. Changed rules require new signatures."
      );

      await load();

    } catch (error) {
      playSound("error");
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  function signatureCard(name, data) {
    return (
      <div style={{
        ...panel,
        textAlign: "center",
        marginBottom: 0
      }}>
        <strong style={{color: pink}}>
          {name}
        </strong>

        {data ? (
          <>
            <img
              src={data.signature}
              alt={`${name}'s signature`}
              style={{
                width: "100%",
                height: 80,
                objectFit: "contain"
              }}
            />

            <div style={{
              color: gold,
              fontWeight: 800,
              fontSize: 12
            }}>
              ✓ SIGNED
            </div>

            <small style={{color: "#c8b3cf"}}>
              {new Date(data.signed_at).toLocaleString(
                "en-GB",
                {timeZone: "Europe/London"}
              )}
            </small>
          </>
        ) : (
          <p style={{color: "#bda5c7", fontSize: 12}}>
            Awaiting signature...
          </p>
        )}
      </div>
    );
  }

  if (!contract) {
    return (
      <div style={panel}>
        {message || "Retrieving classified contract..."}
      </div>
    );
  }

  return (
    <section style={{
      color: "#fff",
      paddingBottom: 20
    }}>

      <div style={{
        background: "linear-gradient(145deg,#321b40,#140c20)",
        border: `2px solid ${pink}`,
        borderRadius: 20,
        padding: 20,
        boxShadow: "0 0 24px #ff49b633",
        marginBottom: 16
      }}>

        <div style={{textAlign: "center"}}>
          <div style={{
            fontSize: 42,
            marginBottom: 8
          }}>
            📜
          </div>

          <small style={{
            color: pink,
            letterSpacing: 3,
            fontWeight: 900
          }}>
            MOLL MAFIA GOVERNMENT
          </small>

          <h1 style={{
            color: pink,
            fontSize: 27,
            margin: "12px 0",
            textShadow: "0 0 15px #ff49b666"
          }}>
            BOYFRIEND CONTRACT
          </h1>

          <p style={{
            color: "#c8b3cf",
            fontSize: 12
          }}>
            DEPARTMENT OF ROMANTIC AFFAIRS
          </p>

          <div style={{
            display: "inline-block",
            color: complete ? gold : pink,
            border: `2px solid ${complete ? gold : pink}`,
            borderRadius: 8,
            padding: "8px 14px",
            fontWeight: 900,
            letterSpacing: 2,
            transform: "rotate(-3deg)",
            margin: "10px 0 20px"
          }}>
            {complete
              ? "♡ OFFICIALLY TAKEN ♡"
              : "AWAITING SIGNATURES"}
          </div>
        </div>

        <div style={panel}>
          {[
            ["CONTRACT HOLDER", "Kalok Leung"],
            ["GIRLFRIEND", "Moll"],
            ["EFFECTIVE FROM", "23 May 2026"],
            ["EXPIRY DATE", "Forever ♡"],
            ["CONTRACT NO.", "MOLL-6969"],
            ["VERSION", contract.version]
          ].map(([label, value]) => (
            <div key={label} style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              padding: "9px 0",
              borderBottom: "1px solid #49304e"
            }}>
              <small style={{color: "#c8b3cf"}}>
                {label}
              </small>
              <strong style={{
                color: pink,
                textAlign: "right"
              }}>
                {value}
              </strong>
            </div>
          ))}
        </div>

        <h3 style={{
          color: pink,
          letterSpacing: 1
        }}>
          TERMS & CONDITIONS
        </h3>

        {contract.rules.map((rule, i) => (
          <div key={i} style={{
            display: "flex",
            gap: 12,
            padding: "12px 0",
            borderBottom: "1px solid #49304e",
            lineHeight: 1.5
          }}>
            <strong style={{color: pink}}>
              {String(i + 1).padStart(2, "0")}.
            </strong>

            <span>{rule}</span>
          </div>
        ))}

        <p style={{
          textAlign: "center",
          color: pink,
          fontStyle: "italic",
          marginTop: 22
        }}>
          Sentenced to a lifetime of love. ♡
        </p>

        <p style={{
          textAlign: "center",
          color: "#bda5c7",
          fontSize: 11
        }}>
          A playful agreement made with love.
          Not legally binding. All affection is voluntary.
        </p>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(2,minmax(0,1fr))",
        gap: 10,
        marginBottom: 16
      }}>
        {signatureCard("MOLL", moll)}
        {signatureCard("KALOK", kalok)}
      </div>

      {complete && (
        <div style={{
          ...panel,
          border: `2px solid ${gold}`,
          textAlign: "center",
          color: gold,
          boxShadow: "0 0 20px #ffd16633"
        }}>
          <h2>💍 CONTRACT APPROVED</h2>
          <p>Both parties have officially signed.</p>
          <strong>Lifetime boyfriend membership activated.</strong>
        </div>
      )}

      {!own && (
        <div style={panel}>
          <h3 style={{color: pink}}>
            ✍️ SIGN YOUR CONTRACT
          </h3>

          <p style={{
            color: "#c8b3cf",
            fontSize: 13
          }}>
            Draw your playful signature using your finger.
          </p>

          <canvas
            ref={canvas}
            width={600}
            height={220}
            onPointerDown={startDrawing}
            onPointerMove={draw}
            onPointerUp={stopDrawing}
            onPointerCancel={stopDrawing}
            onLostPointerCapture={stopDrawing}
            style={{
              width: "100%",
              height: 140,
              background: "#100918",
              border: `1px dashed ${pink}`,
              borderRadius: 12,
              touchAction: "none",
              display: "block",
              boxSizing: "border-box"
            }}
          />

          <div style={{
            display: "flex",
            gap: 10,
            marginTop: 12
          }}>
            <button
              type="button"
              disabled={busy}
              style={button}
              onClick={clearSignature}
            >
              CLEAR
            </button>

            <button
              type="button"
              disabled={!hasInk || busy}
              style={{
                ...button,
                flex: 1,
                opacity: hasInk && !busy ? 1 : 0.5
              }}
              onClick={sign}
            >
              {busy ? "SAVING..." : "♡ AGREE & SIGN"}
            </button>
          </div>
        </div>
      )}

      {isAdmin && (
        <div style={panel}>
          <h3 style={{color: pink}}>
            👑 MOLL HQ — CONTRACT CONTROL
          </h3>

          {!editing ? (
            <button
              type="button"
              style={{...button, width: "100%"}}
              onClick={() => {
                setRules([...contract.rules]);
                setEditing(true);
                playSound("open");
              }}
            >
              EDIT CONTRACT RULES
            </button>
          ) : (
            <>
              <p style={{
                color: gold,
                fontSize: 12
              }}>
                Changing the rules requires both parties
                to sign the new version.
              </p>

              {rules.map((rule, i) => (
                <div key={i} style={{
                  display: "flex",
                  gap: 8,
                  marginBottom: 10
                }}>
                  <textarea
                    value={rule}
                    disabled={busy}
                    onChange={e => setRules(old =>
                      old.map((r, n) =>
                        n === i ? e.target.value : r
                      )
                    )}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 65,
                      background: "#100918",
                      color: "#fff",
                      border: "1px solid #59304e",
                      borderRadius: 8,
                      padding: 10,
                      fontSize: 14
                    }}
                  />

                  <button
                    type="button"
                    disabled={busy}
                    style={button}
                    onClick={() => setRules(old =>
                      old.filter((_, n) => n !== i)
                    )}
                  >
                    ✕
                  </button>
                </div>
              ))}

              <button
                type="button"
                disabled={busy || rules.length >= 50}
                style={{
                  ...button,
                  width: "100%",
                  marginBottom: 10
                }}
                onClick={() => setRules(old => [...old, ""])}
              >
                + ADD NEW RULE
              </button>

              <div style={{display: "flex", gap: 10}}>
                <button
                  type="button"
                  disabled={busy}
                  style={button}
                  onClick={() => setEditing(false)}
                >
                  CANCEL
                </button>

                <button
                  type="button"
                  disabled={busy}
                  style={{...button, flex: 1}}
                  onClick={saveRules}
                >
                  SAVE CONTRACT
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {message && (
        <div style={{
          ...panel,
          color: pink,
          textAlign: "center"
        }}>
          {message}
        </div>
      )}

      <p style={{
        textAlign: "center",
        fontSize: 11,
        color: "#a68ab2",
        letterSpacing: 1
      }}>
        CLASSIFIED • MOLL MAFIA PROPERTY
      </p>
    </section>
  );
}
