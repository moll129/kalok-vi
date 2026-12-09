
import React from "react";

export default function GameIcon({
  name,
  size = 28,
  active = false
}) {
  const icons = {
    home: (
      <>
        <path d="M3 10L12 3L21 10V21H3Z"/>
        <path d="M9 21V14H15V21"/>
      </>
    ),

    missions: (
      <>
        <circle cx="12" cy="12" r="8"/>
        <circle cx="12" cy="12" r="4"/>
        <path d="M12 1V6M12 18V23M1 12H6M18 12H23"/>
      </>
    ),

    map: (
      <>
        <path d="M3 5L9 2L15 5L21 2V19L15 22L9 19L3 22Z"/>
        <path d="M9 2V19M15 5V22"/>
      </>
    ),

    shop: (
      <>
        <rect x="3" y="7" width="18" height="15" rx="3"/>
        <path d="M8 9V6A4 4 0 0 1 16 6V9"/>
        <path d="M9 14L12 17L15 14"/>
      </>
    ),

    more: (
      <>
        <path d="M3 5H21M3 12H21M3 19H21"/>
      </>
    ),

    kiki: (
      <>
        <path d="M4 11L3 3L10 7H14L21 3L20 11"/>
        <path d="M4 11C0 23 24 23 20 11"/>
        <path d="M7 13H8M16 13H17M11 16H13"/>
        <path d="M12 16V18M2 15L6 16M18 16L22 15"/>
      </>
    ),

    casino: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="4"/>
        <circle cx="7" cy="7" r="1"/>
        <circle cx="17" cy="7" r="1"/>
        <circle cx="12" cy="12" r="1"/>
        <circle cx="7" cy="17" r="1"/>
        <circle cx="17" cy="17" r="1"/>
      </>
    ),

    licence: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="3"/>
        <circle cx="8" cy="10" r="2.5"/>
        <path d="M4 17C4 12 12 12 12 17"/>
        <path d="M15 8H19M15 12H19M15 16H19"/>
      </>
    ),
contract: (
  <>
    <rect x="4" y="2" width="16" height="20" rx="2"/>
    <path d="M8 6H16M8 10H16M8 14H13"/>
    <path d="M8 18L10 16L12 19L16 16"/>
  </>
),
    chat: (
  <>
    <rect x="6" y="2" width="12" height="20" rx="3"/>
    <path d="M10 5H14"/>
    <path d="M10 19H14"/>
    <path d="M8 8H16V13H12L9 16V13H8Z"/>
  </>
),
    status: (
      <>
        <path d="M12 21L4 13C-3 5 7-1 12 7C17-1 27 5 20 13Z"/>
        <path d="M4 12H8L10 9L13 15L15 12H20"/>
      </>
    ),

    countdown: (
      <>
        <circle cx="12" cy="13" r="9"/>
        <path d="M12 8V13L16 16M9 1H15M12 1V4"/>
      </>
    ),

    complaints: (
      <>
        <path d="M6 18V10A6 6 0 0 1 18 10V18"/>
        <rect x="3" y="18" width="18" height="4" rx="1"/>
        <path d="M12 1V3M2 5L4 7M22 5L20 7"/>
        <path d="M12 8V12M12 15H12.1"/>
      </>
    ),

    admin: (
      <>
        <path d="M2 5L7 10L12 3L17 10L22 5L19 19H5Z"/>
        <path d="M5 15H19"/>
        <circle cx="12" cy="12" r="1"/>
      </>
    )
  };

  const colour = active ? "#ff49b6" : "#b48acb";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colour}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        display: "block",
        flexShrink: 0,
        filter: active
          ? "drop-shadow(0 0 5px #ff49b6)"
          : "drop-shadow(0 0 2px #a855f766)",
        transition: "filter 0.2s, stroke 0.2s"
      }}
    >
      {icons[name] || icons.more}
    </svg>
  );
}
