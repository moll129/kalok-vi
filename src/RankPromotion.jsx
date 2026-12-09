
import React, { useEffect, useState } from "react";
import { playSound } from "./GameSounds";
const ranks = [
  [0, "Untrained Boyfriend"],
  [500, "Certified Good Boy"],
  [1500, "Professional Simp"],
  [3000, "Down Bad Criminal"],
  [5000, "Captain of the Moll Mafia"],
  [10000, "Girlfriend's Financial Victim"],
  [20000, "Wanted for Excessive Simping"],
  [35000, "Legally Husband Material"],
  [50000, "Serving a Life Sentence with Moll"],
  [100000, "Supreme Leader of Mollok"]
];

export default function RankPromotion({
  earned = 0,
  playerId,
  isAdmin,
  loaded
}) {
  const [promotion, setPromotion] = useState(null);

  let level = 0;

  ranks.forEach((rank, index) => {
    if (earned >= rank[0]) level = index;
  });

  useEffect(() => {
    if (!loaded || !playerId || isAdmin) return;

    const key = `mollok-promotion-${playerId}`;

    try {
      const saved = localStorage.getItem(key);

      if (saved === null) {
        localStorage.setItem(key, String(level));
        return;
      }

      const previous = Number(saved);

      if (level > previous) {
        setPromotion(level);
        localStorage.setItem(key, String(level));
      }
    } catch (error) {
      console.warn("Rank history unavailable", error);
    }
  }, [level, playerId, isAdmin, loaded]);

  useEffect(() => {
    setPromotion(null);
  }, [playerId, isAdmin]);
useEffect(() => {
  if (promotion !== null) {
    playSound("rankup");
  }
}, [promotion]);
  if (promotion === null) {
    return isAdmin ? (
      <button
        type="button"
        onClick={() => setPromotion(Math.min(level + 1, 9))}
        style={{
          width: "100%",
          margin: "12px 0",
          padding: 14,
          border: "1px solid #ff49b6",
          borderRadius: 12,
          background: "#29182f",
          color: "#ff49b6",
          fontWeight: 800
        }}
      >
        ⭐ PREVIEW RANK-UP ANIMATION
      </button>
    ) : null;
  }

  const stars = Math.ceil((promotion + 1) / 2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rank promotion"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99998,
        background: "radial-gradient(ellipse at center,#60234f,#100918 75%)",
        overflowY: "auto",
        color: "#fff",
        textAlign: "center"
      }}
    >

      <style>{`
        @keyframes mollRankPop {
          from { opacity: 0; transform: scale(.65); }
          to { opacity: 1; transform: scale(1); }
        }

        @keyframes mollRankGlow {
          0%,100% {
            text-shadow: 0 0 12px #ff49b6;
          }
          50% {
            text-shadow: 0 0 35px #ff49b6,
                         0 0 55px #a855f7;
          }
        }

        @keyframes mollStarPop {
          from {
            opacity: 0;
            transform: scale(0) rotate(-90deg);
          }
          to {
            opacity: 1;
            transform: scale(1) rotate(0deg);
          }
        }

        @keyframes mollConfetti {
          from {
            transform: translateY(-15vh) rotate(0deg);
          }
          to {
            transform: translateY(115vh) rotate(720deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .moll-rank-animation,
          .moll-rank-animation * {
            animation: none !important;
          }
        }
      `}</style>

      <div className="moll-rank-animation">

        <div style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden"
        }}>

          {Array.from({ length: 45 }, (_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${(i * 37) % 100}%`,
                top: "-15vh",
                width: 6 + i % 5,
                height: 10 + i % 7,
                background: [
                  "#ff49b6",
                  "#ffd166",
                  "#a855f7",
                  "#ffffff"
                ][i % 4],
                borderRadius: 2,
                animation: `mollConfetti ${3 + i % 4}s linear ${i * 0.07}s infinite`
              }}
            />
          ))}

        </div>

        <div style={{
          position: "relative",
          maxWidth: 480,
          margin: "0 auto",
          padding: "40px 20px",
          paddingBottom: "calc(40px + env(safe-area-inset-bottom, 0px))",
          animation: "mollRankPop .6s ease-out"
        }}>

          <p style={{
            color: "#ffd166",
            letterSpacing: 4,
            fontSize: 12,
            fontWeight: 800
          }}>
            {isAdmin ? "MISSION CONTROL PREVIEW" : "PROMOTION UNLOCKED"}
          </p>

          <h1 style={{
            fontSize: 56,
            lineHeight: 1,
            color: "#ff49b6",
            fontWeight: 1000,
            margin: "18px 0 24px",
            animation: "mollRankGlow 2s infinite"
          }}>
            RANK UP!
          </h1>

          <img
            src="/kalok.png"
            alt="Kalok character portrait"
            style={{
              width: "min(65vw,240px)",
              aspectRatio: "1",
              objectFit: "cover",
              borderRadius: 24,
              border: "3px solid #ffd166",
              boxShadow: "0 0 35px #ff49b688"
            }}
          />

          <p style={{
            color: "#ffd166",
            letterSpacing: 3,
            fontSize: 14,
            fontWeight: 800,
            marginTop: 24
          }}>
            LEVEL {promotion + 1} / 10
          </p>

          <h2 style={{
            fontSize: 30,
            color: "#ff49b6",
            fontWeight: 900,
            margin: "12px 0"
          }}>
            {ranks[promotion][1]}
          </h2>

          <div style={{
            display: "flex",
            justifyContent: "center",
            gap: 8,
            margin: "24px 0"
          }}>

            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                style={{
                  fontSize: 38,
                  color: "#ffd166",
                  textShadow: i < stars
                    ? "0 0 15px #ffd166"
                    : "none",
                  animation: `mollStarPop .5s ${i * .18}s both`
                }}
              >
                {i < stars ? "★" : "☆"}
              </span>
            ))}

          </div>

          <p style={{
            color: "#dfbadc",
            fontSize: 15,
            lineHeight: 1.6
          }}>
            Congratulations, Kalok!
            <br />
            Your girlfriend is officially impressed.
          </p>

          <p style={{
            color: "#ffd166",
            fontSize: 13,
            letterSpacing: 2
          }}>
            APPROVED BY MOLL MAFIA HQ ♡
          </p>

          <button
            type="button"
            onClick={() => setPromotion(null)}
            style={{
              width: "100%",
              marginTop: 24,
              padding: 18,
              border: 0,
              borderRadius: 14,
              background: "linear-gradient(90deg,#ffae65,#ff49b6,#9333ea)",
              color: "#fff",
              fontSize: 15,
              fontWeight: 900,
              letterSpacing: 2,
              boxShadow: "0 0 25px #ff49b655"
            }}
          >
            {isAdmin ? "CLOSE PREVIEW" : "CONTINUE PLAYING"}
          </button>

        </div>
      </div>
    </div>
  );
}
