import React from "react";
import { cn } from "@/lib/utils";

interface NexusLogoProps {
  size?: number;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Geometric Nexus interoperable mesh mark:
 * Three outer protocol nodes (Matrix, SIP/WebRTC, Email/Bridge) converging
 * at a single isolated terracotta hub node — representing open routing without silos.
 */
const NexusLogo: React.FC<NexusLogoProps> = ({
  size = 36,
  className = "",
  onClick,
  ariaLabel = "Nexus home",
}) => {
  const interactive = Boolean(onClick);
  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={interactive ? true : undefined}
    >
      <rect width="40" height="40" rx="10" fill="#0F5C6E" />
      <path
        d="M12 13L20 20M28 13L20 20M20 30L20 20M12 13L28 13M12 13L20 30M28 13L20 30"
        stroke="#EAF1F4"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.4" fill="#EAF1F4" />
      <circle cx="28" cy="13" r="3.4" fill="#EAF1F4" />
      <circle cx="20" cy="30" r="3.4" fill="#EAF1F4" />
      <circle cx="20" cy="20" r="4.2" fill="#F08A5D" stroke="#0F5C6E" strokeWidth="1.8" />
    </svg>
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex items-center justify-center rounded-[10px] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          className
        )}
        style={{ width: size, height: size }}
      >
        {svg}
      </button>
    );
  }

  return (
    <span
      className={cn("inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel}
    >
      {svg}
    </span>
  );
};

export default NexusLogo;
