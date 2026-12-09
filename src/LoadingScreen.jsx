
import React, { useEffect, useState } from "react";
import { playSound } from "./GameSounds";
const messages = [
  "Connecting to Moll Mafia HQ...",
  "Checking boyfriend criminal record...",
  "Calculating girlfriend threat level...",
  "Loading Kiki's demands...",
  "Preparing relationship chaos...",
  "Welcome to Mollok VI..."
];

export default function LoadingScreen({ onFinish }) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    playSound("startup");
    const start = Date.now();

    const timer = setInterval(() => {
      const percent = Math.min(
        100,
        Math.floor((Date.now() - start) / 35)
      );

      setProgress(percent);

      if (percent === 100) {
        clearInterval(timer);
        setFading(true);
      }
    }, 35);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!fading) return;

    const timer = setTimeout(onFinish, 500);

    return () => clearTimeout(timer);
  }, [fading, onFinish]);

  const messageIndex = Math.min(
    messages.length - 1,
    Math.floor(progress / 18)
  );

  return (
    <div
      role="status"
      aria-label="Loading Grand Theft Mollok"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "#100918",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        opacity: fading ? 0 : 1,
        transition: "opacity 0.5s ease",
        overflow: "hidden"
      }}
    >

      <div style={{
        position: "relative",
        width: "100%",
        height: "100%",
        maxWidth: 600,
        overflow: "hidden"
      }}>

        <img
          src="/loading.png"
          alt="Grand Theft Mollok VI"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "top center"
          }}
        />

        <div style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          minHeight: "28%",
          boxSizing: "border-box",
          padding: "24px 20px",
          paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))",
          background: "#100918",
          color: "#fff"
        }}>

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 20,
            marginBottom: 12
          }}>

            <span style={{
              color: "#ff49b6",
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: 3
            }}>
              LOADING...
            </span>

            <span style={{
              color: "#ff49b6",
              fontSize: 24,
              fontWeight: 900,
              fontVariantNumeric: "tabular-nums"
            }}>
              {progress}%
            </span>

          </div>

          <div style={{
            height: 12,
            background: "#35203f",
            border: "1px solid #ff49b6",
            borderRadius: 20,
            overflow: "hidden"
          }}>

            <div style={{
              width: `${progress}%`,
              height: "100%",
              background: "linear-gradient(90deg,#a855f7,#ff49b6,#ffb347)",
              borderRadius: 20,
              transition: "width 0.1s linear",
              boxShadow: "0 0 15px #ff49b6"
            }} />

          </div>

          <p style={{
            textAlign: "center",
            color: "#ff9bd5",
            fontSize: 12,
            minHeight: 32,
            marginTop: 15
          }}>
            {messages[messageIndex]}
          </p>

          <p style={{
            textAlign: "center",
            color: "#c9a5ce",
            fontSize: 10,
            letterSpacing: 2
          }}>
            PROPERTY OF MOLL MAFIA HQ ♡
          </p>

        </div>

      </div>

    </div>
  );
}
