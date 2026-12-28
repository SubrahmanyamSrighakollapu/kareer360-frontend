export function Logo({
  dark = false,
  showTagline = false,
}: {
  dark?: boolean;
  showTagline?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={dark ? "#13294B" : "#0F213A"}
        />
        <circle cx="18" cy="18" r="11" stroke="#14B8A6" strokeOpacity="0.45" strokeWidth="1.5" />
        <path
          d="M18 6.5L21.2 14.8L29.5 18L21.2 21.2L18 29.5L14.8 21.2L6.5 18L14.8 14.8L18 6.5Z"
          fill="url(#kareerCompassGrad)"
        />
        <circle cx="18" cy="18" r="2.6" fill="#0F213A" />
        <defs>
          <linearGradient id="kareerCompassGrad" x1="8" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FBBF24" />
            <stop offset="1" stopColor="#14B8A6" />
          </linearGradient>
        </defs>
      </svg>
      <div>
        <div
          className={`text-lg font-extrabold tracking-tight leading-none ${
            dark ? "text-white" : "text-slate-900"
          }`}
        >
          KAREER<span className="text-teal-500">360</span>
        </div>
        {showTagline && (
          <div
            className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${
              dark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            Discover · Decide · Direct
          </div>
        )}
      </div>
    </div>
  );
}
