
import React, {
  useEffect,
  useRef,
  useState
} from "react";
import { playSound } from "./GameSounds";

export default function MollokMessages({
  supabase,
  playerId,
  isAdmin,
  channel = "chat"
}) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const chatBox = useRef(null);
  const pink = "#ff49b6";
  const statusMode = channel === "status";

  useEffect(() => {
    let active = true;
    let fetching = false;

    setMessages([]);
    setLoading(true);
    setError("");
    setDraft("");

    async function refresh() {
      if (fetching || !playerId) return;
      fetching = true;

      try {
        const { data, error } = await supabase
          .from("mollok_messages")
          .select("*")
          .eq("channel", channel)
          .order("created_at", { ascending: false })
          .limit(100);

        if (error) throw error;
        if (!active) return;

        const rows = [...(data || [])].reverse();

        setMessages(rows);
        setLoading(false);

        const unread = rows.filter(
          m => m.recipient_id === playerId && !m.read_at
        );

        if (
          unread.length &&
          document.visibilityState === "visible"
        ) {
          const { error: readError } = await supabase.rpc(
            "read_mollok_messages",
            {
              p_message_ids: unread.map(m => m.id)
            }
          );

          if (readError) throw readError;
        }

      } catch (err) {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      } finally {
        fetching = false;
      }
    }

    refresh();

    const timer = setInterval(refresh, 3000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [supabase, playerId, channel]);

  const lastMessageId =
    messages[messages.length - 1]?.id;

  useEffect(() => {
    if (chatBox.current) {
      chatBox.current.scrollTop =
        chatBox.current.scrollHeight;
    }
  }, [lastMessageId, channel]);

  async function send(e) {
    e.preventDefault();

    const text = draft.trim();

    if (!text || busy) return;

    setBusy(true);
    setError("");

    try {
      const { data, error } = await supabase.rpc(
        "send_mollok_message",
        {
          p_channel: channel,
          p_message: text
        }
      );

      if (error) throw error;

      setDraft("");
      playSound("success");
      supabase.functions.invoke("send-push", {
  body: { message_id: data }
}).then(({ error }) => {
  if (error) {
    console.warn("Push notification failed:", error);
  }
}).catch(error => {
  console.warn("Push notification failed:", error);
});

      const result = await supabase
        .from("mollok_messages")
        .select("*")
        .eq("id", data)
        .single();

      if (!result.error && result.data) {
        setMessages(old =>
          [...old.filter(m => m.id !== data), result.data]
            .sort((a, b) =>
              a.created_at.localeCompare(b.created_at)
            )
        );
      }

    } catch (err) {
      setError(err.message);
      playSound("error");
    } finally {
      setBusy(false);
    }
  }

  function formatTime(date) {
    return new Date(date).toLocaleTimeString(
      "en-GB",
      {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/London"
      }
    );
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString(
      "en-GB",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Europe/London"
      }
    );
  }

  return (
    <section style={{
      background: "#140c20",
      border: `1px solid ${pink}`,
      borderRadius: 20,
      overflow: "hidden",
      margin: "16px 0",
      color: "#fff",
      boxShadow: "0 0 20px #ff49b622"
    }}>

      <div style={{
        padding: 16,
        background: "linear-gradient(135deg,#492044,#21152d)",
        borderBottom: "1px solid #59304e",
        display: "flex",
        alignItems: "center",
        gap: 12
      }}>

        <img
          src={isAdmin ? "/kalok.png" : "/moll.png"}
          alt={isAdmin ? "Kalok" : "Moll"}
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            objectFit: "cover",
            border: `2px solid ${pink}`
          }}
        />

        <div style={{flex: 1}}>
          <strong style={{
            color: pink,
            letterSpacing: 1,
            fontSize: 17
          }}>
            {statusMode
              ? "💗 STATUS REPLIES"
              : "📱 MOLLOK BURNER"}
          </strong>

          <div style={{
            color: "#c8b3cf",
            fontSize: 12,
            marginTop: 4
          }}>
            {isAdmin ? "KALOK" : "MOLL"}
            {" • PRIVATE CHANNEL"}
          </div>
        </div>

        <span style={{
          color: pink,
          fontSize: 22
        }}>
          ▂▄▆
        </span>
      </div>

      <div style={{
        padding: "8px 12px",
        background: "#21152d",
        color: "#bda5c7",
        fontSize: 10,
        textAlign: "center",
        letterSpacing: 1
      }}>
        🔒 MOLL MAFIA COMMUNICATIONS
      </div>

      <div
        ref={chatBox}
        style={{
          height: statusMode ? 300 : 420,
          maxHeight: "52vh",
          overflowY: "auto",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 10
        }}
      >

        {loading && (
          <p style={{
            textAlign: "center",
            color: "#bda5c7"
          }}>
            Connecting to Moll Mafia HQ...
          </p>
        )}

        {!loading && messages.length === 0 && (
          <div style={{
            textAlign: "center",
            margin: "auto",
            color: "#bda5c7"
          }}>
            <div style={{fontSize: 42}}>
              {statusMode ? "💗" : "📱"}
            </div>

            <h3 style={{color: pink}}>
              NO MESSAGES YET
            </h3>

            <p style={{fontSize: 13}}>
              {statusMode
                ? "Leave a little message about the girlfriend status."
                : "Start your secret Mollok conversation."}
            </p>
          </div>
        )}

        {messages.map((m, i) => {
          const mine = m.sender_id === playerId;

          const showDate =
            i === 0 ||
            formatDate(messages[i - 1].created_at) !==
            formatDate(m.created_at);

          return (
            <React.Fragment key={m.id}>

              {showDate && (
                <div style={{
                  textAlign: "center",
                  color: "#a68ab2",
                  fontSize: 11,
                  padding: "8px 0"
                }}>
                  {formatDate(m.created_at)}
                </div>
              )}

              <div style={{
                display: "flex",
                justifyContent: mine
                  ? "flex-end"
                  : "flex-start"
              }}>

                <div style={{
                  maxWidth: "82%",
                  minWidth: 75,
                  background: mine
                    ? "#82225e"
                    : "#38213f",
                  border: mine
                    ? "1px solid #ff49b655"
                    : "1px solid #59304e",
                  borderRadius: mine
                    ? "16px 16px 4px 16px"
                    : "16px 16px 16px 4px",
                  padding: "10px 12px",
                  overflowWrap: "anywhere"
                }}>

                  <div style={{
                    color: mine ? "#ffc5e9" : pink,
                    fontSize: 10,
                    fontWeight: 800,
                    marginBottom: 4
                  }}>
                    {mine
                      ? "YOU"
                      : isAdmin ? "KALOK" : "MOLL"}
                  </div>

                  <div style={{
                    fontSize: 14,
                    lineHeight: 1.5,
                    whiteSpace: "pre-wrap"
                  }}>
                    {m.message}
                  </div>

                  <div style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    gap: 6,
                    marginTop: 6,
                    fontSize: 10,
                    color: "#e0bcd7"
                  }}>

                    {formatTime(m.created_at)}

                    {mine && (
                      <span
                        title={m.read_at ? "Read" : "Sent"}
                        style={{
                          color: m.read_at
                            ? "#7dd3fc"
                            : "#e0bcd7",
                          fontWeight: 800
                        }}
                      >
                        {m.read_at ? "✓✓" : "✓"}
                      </span>
                    )}

                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {error && (
        <div style={{
          padding: 10,
          color: "#ff8fa3",
          fontSize: 12,
          textAlign: "center"
        }}>
          {error}
        </div>
      )}

      <form
        onSubmit={send}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: 12,
          background: "#21152d",
          borderTop: "1px solid #59304e"
        }}
      >

        <textarea
          value={draft}
          disabled={busy}
          maxLength={2000}
          rows={2}
          onChange={e => setDraft(e.target.value)}
          placeholder={statusMode
            ? "Write a reply..."
            : "Type a message..."}
          style={{
            flex: 1,
            minWidth: 0,
            resize: "none",
            background: "#100918",
            color: "#fff",
            border: "1px solid #59304e",
            borderRadius: 16,
            padding: 12,
            fontSize: 16,
            boxSizing: "border-box"
          }}
        />

        <button
          type="submit"
          disabled={busy || !draft.trim()}
          style={{
            background: "#a82275",
            color: "#fff",
            border: `1px solid ${pink}`,
            borderRadius: 16,
            width: 50,
            height: 50,
            flexShrink: 0,
            fontSize: 23,
            opacity: busy || !draft.trim() ? 0.5 : 1,
            cursor: "pointer"
          }}
        >
          {busy ? "…" : "➤"}
        </button>

      </form>

      <div style={{
        padding: "8px 12px",
        textAlign: "center",
        fontSize: 10,
        color: "#a68ab2"
      }}>
        CLASSIFIED • MOLL MAFIA PROPERTY ♡
      </div>

    </section>
  );
}
