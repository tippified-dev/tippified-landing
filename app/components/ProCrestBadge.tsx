interface ProCrestBadgeProps {
  className?: string;
}

export default function ProCrestBadge({ className = "" }: ProCrestBadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      role="img"
      aria-label="Tippified Pro"
      title="Tippified Pro"
    >
      <svg
        width="38"
        height="42"
        viewBox="0 0 64 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="crestGold" x1="8" y1="4" x2="56" y2="68">
            <stop offset="0%" stopColor="#FFF1B8" />
            <stop offset="35%" stopColor="#D9A83F" />
            <stop offset="70%" stopColor="#A96F18" />
            <stop offset="100%" stopColor="#F5D77E" />
          </linearGradient>

          <linearGradient id="crestPurple" x1="10" y1="5" x2="54" y2="66">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="45%" stopColor="#5B21B6" />
            <stop offset="100%" stopColor="#321064" />
          </linearGradient>

          <linearGradient id="crestHighlight" x1="15" y1="8" x2="45" y2="48">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Outer gold crest */}
        <path
          d="M32 2L58 12V34C58 49 47 61 32 70C17 61 6 49 6 34V12L32 2Z"
          fill="url(#crestGold)"
        />

        {/* Inner purple shield */}
        <path
          d="M32 7L53 15V34C53 46 44 57 32 64C20 57 11 46 11 34V15L32 7Z"
          fill="url(#crestPurple)"
          stroke="#F8D98A"
          strokeWidth="1.2"
        />

        {/* Subtle inner highlight */}
        <path
          d="M32 10L50 17V33C50 43 43 52 32 59V10Z"
          fill="url(#crestHighlight)"
        />

        {/* Crown-like ornamental detail */}
        <path
          d="M22 20L26 24L32 17L38 24L42 20L40 28H24L22 20Z"
          fill="url(#crestGold)"
        />

        {/* Stylised Tippified T */}
        <path d="M21 31H43V36H35V51H29V36H21V31Z" fill="url(#crestGold)" />

        {/* Bottom ornamental accent */}
        <path
          d="M24 55L32 60L40 55"
          stroke="#E9C46A"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
