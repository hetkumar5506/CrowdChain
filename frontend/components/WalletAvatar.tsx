"use client";

import React, { useMemo } from "react";

interface WalletAvatarProps {
  address: string;
  size?: number;
  className?: string;
}

// 16 carefully curated high-contrast, beautiful duotone palettes (MetaMask inspired)
const PALETTES = [
  { bg: "#D0E2FF", fg: "#002D9C", accent: "#0F62FE" }, // Baby Blue / Cobalt
  { bg: "#D1E7DD", fg: "#0F5132", accent: "#198754" }, // Mint / Pine
  { bg: "#F8D7DA", fg: "#842029", accent: "#DC3545" }, // Blush / Deep Crimson
  { bg: "#E2D9F3", fg: "#3B1B75", accent: "#6F42C1" }, // Soft Lavender / Royal Purple
  { bg: "#FFF3CD", fg: "#664D03", accent: "#D97706" }, // Butter / Warm Ochre
  { bg: "#CFF4FC", fg: "#055160", accent: "#0DCAF0" }, // Soft Cyan / Deep Teal
  { bg: "#FCE7F3", fg: "#831843", accent: "#DB2777" }, // Soft Rose / Deep Magenta
  { bg: "#E0E7FF", fg: "#312E81", accent: "#4F46E5" }, // Ice Blue / Indigo
  { bg: "#FEF3C7", fg: "#78350F", accent: "#B45309" }, // Honey / Amber
  { bg: "#D1FAE5", fg: "#064E3B", accent: "#059669" }, // Sage / Emerald
  { bg: "#064E3B", fg: "#A7F3D0", accent: "#34D399" }, // Dark Forest / Light Mint
  { bg: "#1E1B4B", fg: "#C7D2FE", accent: "#818CF8" }, // Midnight / Lavender
  { bg: "#4A044E", fg: "#FBCFE8", accent: "#F472B6" }, // Plum / Bubblegum
  { bg: "#0C4A6E", fg: "#BAE6FD", accent: "#38BDF8" }, // Deep Navy / Sky
  { bg: "#1F2937", fg: "#F3F4F6", accent: "#9CA3AF" }, // Charcoal / Slate
  { bg: "#CFFAFE", fg: "#164E63", accent: "#0891B2" }, // Aquamarine / Deep Cyan
];

/**
 * Pure deterministic byte derivation from an Ethereum address.
 * No mutable PRNG state or function closures — pure index-based hex parsing.
 */
function deriveAvatarParams(address: string) {
  // Normalize address (remove 0x, lowercase)
  const clean = (address || "").toLowerCase().replace(/^0x/, "").padEnd(40, "0");

  // Bytes 0-1: Palette selection (0..15)
  const byte0 = parseInt(clean.slice(0, 2), 16) || 0;
  const paletteIndex = byte0 % PALETTES.length;

  // Bytes 2-3: Shape archetype (0..5)
  const byte1 = parseInt(clean.slice(2, 4), 16) || 0;
  const shapeType = byte1 % 6;

  // Bytes 4-5: Rotation (0, 90, 180, 270 deg)
  const byte2 = parseInt(clean.slice(4, 6), 16) || 0;
  const rotation = (byte2 % 4) * 90;

  // Bytes 6-7: Shape scale / proportion offset (-2, 0, or +2)
  const byte3 = parseInt(clean.slice(6, 8), 16) || 0;
  const offset = (byte3 % 3) - 1; // -1, 0, or 1

  return {
    palette: PALETTES[paletteIndex],
    shapeType,
    rotation,
    offset,
  };
}

/**
 * Renders the chosen geometric vector archetype.
 */
function renderShape(shapeType: number, rotation: number, offset: number, fgColor: string, accentColor: string) {
  const d = offset * 2; // subtle variation

  let shapeContent: React.ReactNode;
  switch (shapeType) {
    case 0: // Bold Arrowhead / Triangle with complementary corner
      shapeContent = (
        <>
          <polygon points={`${12 + d},${12 + d} ${38 - d},${12 + d} ${38 - d},${38 - d}`} fill={fgColor} />
          <polygon points={`${12 + d},24 24,${12 + d} 24,24`} fill={accentColor} />
        </>
      );
      break;

    case 1: // Split Diamond / Origami Chevron
      shapeContent = (
        <>
          <polygon points={`25,${10 + d} ${40 - d},25 25,${40 - d}`} fill={fgColor} />
          <polygon points={`${10 + d},25 25,${10 + d} 25,${40 - d}`} fill={accentColor} />
        </>
      );
      break;

    case 2: // Minimalist L-Block with floating wedge (exact MetaMask style)
      shapeContent = (
        <>
          <path d={`M ${12 + d} ${12 + d} L 26 12 L 26 26 L 38 26 L 38 ${38 - d} L ${12 + d} ${38 - d} Z`} fill={fgColor} />
          <polygon points={`28,${12 + d} ${38 - d},${12 + d} 28,22`} fill={accentColor} />
        </>
      );
      break;

    case 3: // Modern Angular Wing / Arrow
      shapeContent = (
        <>
          <polygon points={`${14 + d},${14 + d} ${36 - d},25 ${14 + d},${36 - d} 21,25`} fill={fgColor} />
          <polygon points={`25,${18 + d} ${36 - d},25 25,${32 - d}`} fill={accentColor} />
        </>
      );
      break;

    case 4: // Stepped Architectural Blocks
      shapeContent = (
        <>
          <polygon points={`${14 + d},${14 + d} ${36 - d},${14 + d} ${36 - d},26 24,26 24,${36 - d} ${14 + d},${36 - d}`} fill={fgColor} />
          <polygon points={`26,26 ${36 - d},26 ${36 - d},${36 - d}`} fill={accentColor} />
        </>
      );
      break;

    case 5: // Diagonal Wedge with Triangular notch
    default:
      shapeContent = (
        <>
          <polygon points={`${12 + d},${12 + d} ${38 - d},${12 + d} ${38 - d},${38 - d} 25,${38 - d} 25,25 ${12 + d},25`} fill={fgColor} />
          <polygon points={`${12 + d},28 22,${38 - d} ${12 + d},${38 - d}`} fill={accentColor} />
        </>
      );
      break;
  }

  return <g transform={`rotate(${rotation} 25 25)`}>{shapeContent}</g>;
}

/**
 * @notice Generates a crisp, geometric vector identicon matching MetaMask's sharp aesthetic.
 * 100% deterministic (pure address slice mapping), vector-sharp on retina screens, zero external requests.
 */
export function WalletAvatar({ address, size = 36, className }: WalletAvatarProps) {
  const { palette, shapeType, rotation, offset } = useMemo(
    () => deriveAvatarParams(address),
    [address]
  );

  const cornerRadius = Math.max(6, Math.round(size * 0.24));

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 50 50"
      className={className}
      style={{
        borderRadius: cornerRadius,
        border: "1px solid var(--border)",
        flexShrink: 0,
        display: "block",
        overflow: "hidden",
        boxShadow: "0 1px 3px oklch(0 0 0 / 10%)",
      }}
      aria-hidden="true"
    >
      {/* Background canvas */}
      <rect width="50" height="50" fill={palette.bg} rx={cornerRadius} />

      {/* Sharp geometric vector shapes */}
      {renderShape(shapeType, rotation, offset, palette.fg, palette.accent)}
    </svg>
  );
}
