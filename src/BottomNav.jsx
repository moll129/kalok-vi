
import React, { useState, useEffect } from "react";
import GameIcon from "./GameIcons";
import { playSound, soundEnabled, setSoundEnabled } from "./GameSounds";

export default function BottomNav({
  tab,
  setTab,
  isAdmin,
  unreadChat = 0,
  unreadStatus = 0
}) {
  const [more, setMore] = useState(false);
  const [soundOn, setSoundOn] = useState(soundEnabled());

  const mainItems = [
    ["⌂", "Home", "home"],
    ["🎯", "Missions", "missions"],
    ["🗺️", "Map", "map"],
    ["🛍️", "Shop", "shop"],
    ["☰", "More", "more"]
  ];

  const extraItems = [
  ["🐈‍⬛", "Kiki", "kiki"],
  ["🎰", "Casino", "casino"],
  ["🪪", "Licence", "licence"],
  ["📜", "Boyfriend Contract", "contract"],
  ["💗", "Girlfriend Status", "status"],
    ["📱", "Burner Phone", "chat"],
  ["⏳", "Countdown", "countdown"],
  ["🚨", "Complaints", "complaints"]
];

  if (isAdmin) {
    extraItems.push(["👑", "Moll HQ", "admin"]);
  }

  useEffect(() => {
    setMore(false);
  }, [tab]);

  function navigate(page) {
    playSound("click");
    setMore(false);
    setTab(page);
    window.scrollTo(0, 0);
  }

  const moreActive = extraItems.some(
    item => item[2] === tab
  );

  return (
    <>
      <div style={{
        height: "calc(90px + env(safe-area-inset-bottom, 0px))"
      }} />

      {more && (
        <div
          onClick={() => setMore(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "#0009",
            zIndex: 8998
          }}
        />
      )}

      {more && (
        <div style={{
          position: "fixed",
          bottom: "calc(84px + env(safe-area-inset-bottom, 0px))",
          left: "50%",
          transform: "translateX(-50%)",
          width: "calc(100% - 24px)",
          maxWidth: 500,
          maxHeight: "65vh",
          overflowY: "auto",
          boxSizing: "border-box",
          background: "#1b1125",
          border: "1px solid #ff49b6",
          borderRadius: 20,
          padding: 16,
          zIndex: 8999,
          boxShadow: "0 0 30px #ff49b644"
        }}>

          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16
          }}>
            <strong style={{
              color: "#ff49b6",
              letterSpacing: 2
            }}>
              GAME MENU
            </strong>
            <button
  type="button"
  onClick={() => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playSound("click");
  }}
  style={{
    background: "#38213f",
    color: "#ff49b6",
    border: "1px solid #ff49b6",
    borderRadius: 10,
    padding: "8px 12px",
    fontSize: 12
  }}
>
  {soundOn ? "🔊 ON" : "🔇 OFF"}
</button>

            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMore(false)}
              style={{
                background: "#38213f",
                color: "#ff49b6",
                border: 0,
                borderRadius: 10,
                padding: "8px 12px"
              }}
            >
              ✕
            </button>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,minmax(0,1fr))",
            gap: 10
          }}>

            {extraItems.map(([emoji, label, page]) => (
              <button
                type="button"
                key={page}
                onClick={() => navigate(page)}
                style={{
                  background: tab === page
                    ? "#492044"
                    : "#291c35",
                  border: tab === page
                    ? "1px solid #ff49b6"
                    : "1px solid #49304e",
                  borderRadius: 14,
                  padding: "16px 8px",
                  color: "#fff",
                  textAlign: "center",
                  cursor: "pointer"
                }}
              >
                <div style={{display:"flex", justifyContent:"center", marginBottom:6}}>
  <GameIcon
    name={page}
    size={32}
    active={tab === page}
  />
</div>

      <div style={{
  fontSize: 12,
  fontWeight: 700
}}>
  {label}

  {((page === "chat" && unreadChat > 0) ||
    (page === "status" && unreadStatus > 0)) && (
    <span style={{
      display: "inline-block",
      background: "#ef4444",
      color: "#fff",
      borderRadius: 20,
      minWidth: 20,
      padding: "3px 6px",
      marginLeft: 6,
      fontSize: 11,
      fontWeight: 900
    }}>
      {Math.min(
        page === "chat" ? unreadChat : unreadStatus,
        99
      )}
      {(page === "chat" ? unreadChat : unreadStatus) > 99
        ? "+" : ""}
    </span>
  )}
</div>
              </button>
            ))}

          </div>
        </div>
      )}

      <nav
        aria-label="Main navigation"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: "#170e20",
          borderTop: "1px solid #ff49b6",
          boxShadow: "0 -4px 25px #ff49b622",
          padding: "6px 4px",
          paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
          zIndex: 9000
        }}
      >

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(5,minmax(0,1fr))",
          maxWidth: 600,
          margin: "0 auto"
        }}>

          {mainItems.map(([emoji, label, page]) => {
            const active = page === "more"
              ? more || moreActive
              : tab === page;

            return (
              <button
                type="button"
                key={page}
                aria-current={tab === page ? "page" : undefined}
                aria-expanded={page === "more" ? more : undefined}
                onClick={() => page === "more"
                  ? (playSound(more ? "close" : "open"), setMore(!more))
                  : navigate(page)
                }
                style={{
                  background: "transparent",
                  border: 0,
                  color: active ? "#ff49b6" : "#bba4c8",
                  padding: "5px 0",
                  minWidth: 0,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4
                }}
              >

                <div style={{
                  width: 26,
                  height: 3,
                  borderRadius: 5,
                  background: active
                    ? "#ff49b6"
                    : "transparent",
                  boxShadow: active
                    ? "0 0 10px #ff49b6"
                    : "none"
                }} />

                <GameIcon
  name={page}
  size={28}
  active={active}
/>

                <span style={{
  fontSize: 10,
  fontWeight: active ? 800 : 500
}}>
  {label}

  {page === "more" &&
    unreadChat + unreadStatus > 0 && (
      <span style={{
        background: "#ef4444",
        color: "#fff",
        borderRadius: 20,
        padding: "2px 5px",
        marginLeft: 4,
        fontSize: 10,
        fontWeight: 900
      }}>
        {Math.min(unreadChat + unreadStatus, 99)}
        {unreadChat + unreadStatus > 99 ? "+" : ""}
      </span>
  )}
</span>

              </button>
            );
          })}

        </div>
      </nav>
    </>
  );
}
