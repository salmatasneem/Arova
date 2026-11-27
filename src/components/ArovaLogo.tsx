interface ArovaLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom healthcare & pharmacy-inspired AROVA emblem combining a rounded
 * medical cross with a heart silhouette and integrated pulse waveform.
 */
export function ArovaLogo({ size = 40, className = "" }: ArovaLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Soft clinical badge container */}
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="12"
        fill="#EAF6EF"
        stroke="#16834A"
        strokeWidth="1.5"
      />
      {/* Subtle pharmacy cross silhouette */}
      <path
        d="M20.5 9.5C20.5 8.67157 21.1716 8 22 8H26C26.8284 8 27.5 8.67157 27.5 9.5V20.5H38.5C39.3284 20.5 40 21.1716 40 22V26C40 26.8284 39.3284 27.5 38.5 27.5H27.5V38.5C27.5 39.3284 26.8284 40 26 40H22C21.1716 40 20.5 39.3284 20.5 38.5V27.5H9.5C8.67157 27.5 8 26.8284 8 26V22C8 21.1716 8.67157 20.5 9.5 20.5H20.5V9.5Z"
        fill="#D3EBDD"
      />
      {/* Primary healthcare green heart */}
      <path
        d="M24 35.2C24 35.2 13.5 28.6 13.5 20.7C13.5 16.95 16.4 14.2 19.75 14.2C21.85 14.2 23.35 15.25 24 16.45C24.65 15.25 26.15 14.2 28.25 14.2C31.6 14.2 34.5 16.95 34.5 20.7C34.5 28.6 24 35.2 24 35.2Z"
        fill="#16834A"
      />
      {/* Integrated pulse line */}
      <path
        d="M15.8 22.8H19.4L21.1 19.2L23.5 26.6L25.8 20.8L27.3 22.8H32.2"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ArovaBrandLockupProps {
  variant?: "hero" | "hero-dark" | "sidebar";
}

export function ArovaBrandLockup({ variant = "hero" }: ArovaBrandLockupProps) {
  if (variant === "sidebar") {
    return (
      <div className="flex items-center gap-3">
        <ArovaLogo size={38} />
        <div className="min-w-0">
          <div className="font-arova-script text-[28px] font-bold tracking-wide text-[#163D2B] leading-none">
            AROVA
          </div>
          <div className="text-[11px] font-medium text-arova-muted mt-0.5 tracking-tight whitespace-nowrap">
            Intelligent Elderly Care
          </div>
        </div>
      </div>
    );
  }

  if (variant === "hero-dark") {
    return (
      <div className="flex items-center gap-3.5">
        <ArovaLogo size={46} className="shadow-[0_6px_18px_-4px_rgba(82,183,136,0.35)] rounded-[12px]" />
        <div className="min-w-0">
          <div className="font-arova-script text-3xl sm:text-4xl font-bold tracking-wide text-white leading-none">
            AROVA
          </div>
          <div className="text-xs font-medium text-[#A7DFC1] mt-1 tracking-tight">
            Intelligent Elderly Care
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3.5">
      <ArovaLogo size={48} />
      <div className="min-w-0">
        <div className="font-arova-script text-4xl sm:text-[42px] font-bold tracking-wide text-[#163D2B] leading-none">
          AROVA
        </div>
        <div className="text-xs sm:text-[13px] font-medium text-arova-muted mt-1 tracking-tight">
          Intelligent Elderly Care
        </div>
      </div>
    </div>
  );
}
