import { useState, useEffect } from "react";
import { brandFor } from "@/lib/vtu";

/*
  Shows a logo from public/vtu/ using these file names:
    mtn.webp, airtel.webp, glo.webp, 9mobile.webp, fibreX.webp
  With a variant, it tries that file first, then falls back to the plain one:
    variant="data"  -> mtndata.webp, airteldata.webp, glodata.webp, 9mobiledata.webp
    variant="awoof" -> mtnawoof.webp, airtelawoof.webp, gloawoof.webp
  If no file is found, shows a coloured badge with the network's initials.
*/

// Matches the network name to the start of your file names
const logoKey = (name) => {
  const n = String(name || "").toLowerCase();
  if (n.includes("mtn")) return "mtn";
  if (n.includes("airtel")) return "airtel";
  if (n.includes("glo")) return "glo";
  if (n.includes("9mobile") || n.includes("etisalat")) return "9mobile";
  if (n.includes("fibre")) return "fibreX"; // matches fibreX.webp exactly
  return null;
};

export default function NetworkLogo({ name, size = 48, variant = "", className = "" }) {
  const [stage, setStage] = useState(0); // 0 = variant file, 1 = plain file, 2 = badge
  const brand = brandFor(name);
  const key = logoKey(name);
  const initials = String(name || "?").replace(/\s+/g, "").slice(0, 3).toUpperCase();

  // Start over if the network or variant changes
  useEffect(() => setStage(0), [name, variant]);

  if (stage === 2 || !key) {
    return (
      <div
        aria-hidden="true"
        className={`rounded-full flex items-center justify-center font-extrabold flex-shrink-0 ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: brand.color,
          color: brand.text,
          fontSize: Math.max(10, size * 0.28),
        }}
      >
        {initials}
      </div>
    );
  }

  const file = stage === 0 && variant ? `${key}${variant}` : key;

  return (
    <img
      src={`/vtu/${file}.webp`}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setStage(stage === 0 && variant ? 1 : 2)}
      className={`rounded-full object-contain flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}