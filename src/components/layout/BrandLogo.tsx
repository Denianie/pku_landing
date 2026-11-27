/** Original UNITE Spin mark: two interlocking team arcs around a reel window. Not a Pokémon logo. */
export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bm-p" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C4B5FD" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="bm-o" x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FCD34D" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M16 3a13 13 0 0 0-12.6 9.8"
        fill="none"
        stroke="url(#bm-p)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M3.4 19.2A13 13 0 0 0 16 29"
        fill="none"
        stroke="url(#bm-p)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M16 29a13 13 0 0 0 12.6-9.8"
        fill="none"
        stroke="url(#bm-o)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M28.6 12.8A13 13 0 0 0 16 3"
        fill="none"
        stroke="url(#bm-o)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />
      <rect
        x="11"
        y="9.5"
        width="10"
        height="13"
        rx="2.5"
        fill="#131B2C"
        stroke="#F8FAFC"
        strokeWidth="1.6"
      />
      <path d="M13.5 16h5" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLogo() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="brand-word whitespace-nowrap font-display text-[17px] font-bold tracking-[0.14em] text-ink">
        UNITE <span className="brand-accent">SPIN</span>
      </span>
    </span>
  );
}
