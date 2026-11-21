/**
 * SVG animado (equivalente a FiberGel.tsx de prunex1.com):
 * Partículas de calor, jugos y aromáticos que se fusionan en el punto exacto de Maillard y emulsión.
 */
export default function CookingScience() {
  const drops = Array.from({ length: 12 }).map((_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return {
      x: 200 + Math.cos(a) * 46,
      y: 210 + Math.sin(a) * 46,
      dx: `${Math.cos(a) * 150}px`,
      dy: `${Math.sin(a) * 150}px`,
      d: `${(i % 6) * 0.65}s`,
      r: 7 + (i % 3) * 2,
    };
  });
  const strands = Array.from({ length: 7 }).map((_, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const x1 = 200 + Math.cos(a) * 30,
      y1 = 210 + Math.sin(a) * 30;
    const x2 = 200 + Math.cos(a) * 125,
      y2 = 210 + Math.sin(a) * 125;
    const mx = 200 + Math.cos(a + 0.5) * 82,
      my = 210 + Math.sin(a + 0.5) * 82;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  });

  return (
    <div className="gel-scene relative mx-auto aspect-square w-full max-w-[460px]">
      <svg
        viewBox="0 0 400 420"
        className="h-full w-full"
        role="img"
        aria-label="Ilustración interactiva: la transferencia de calor, la emulsión de jugos y la reacción de Maillard concentran el sabor"
      >
        <defs>
          <filter id="cs-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
            <feColorMatrix
              in="b"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
            />
          </filter>
          <radialGradient id="cs-core" cx="45%" cy="40%" r="60%">
            <stop offset="0" stopColor="#fde047" />
            <stop offset="0.52" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#b91c1c" />
          </radialGradient>
          <radialGradient id="cs-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#f59e0b" stopOpacity="0.34" />
            <stop offset="1" stopColor="#b91c1c" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="200" cy="210" r="190" fill="url(#cs-halo)" />
        <circle
          cx="200"
          cy="210"
          r="150"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeDasharray="3 7"
        />

        {strands.map((d, i) => (
          <path
            key={i}
            d={d}
            className="fiber-strand"
            fill="none"
            stroke="#8CC63F"
            strokeOpacity="0.6"
            strokeWidth="3"
            strokeLinecap="round"
            style={{ animationDelay: `${i * 0.3}s` }}
          />
        ))}

        <g filter="url(#cs-goo)">
          <circle
            className="gel-blob"
            cx="200"
            cy="210"
            r="48"
            fill="url(#cs-core)"
          />
          <circle
            className="gel-blob"
            cx="176"
            cy="194"
            r="27"
            fill="#f59e0b"
            style={{ animationDelay: "0.4s" }}
          />
          <circle
            className="gel-blob"
            cx="225"
            cy="226"
            r="25"
            fill="#dc2626"
            style={{ animationDelay: "0.9s" }}
          />
          {drops.map((p, i) => (
            <circle
              key={i}
              className="drop"
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill={i % 2 === 0 ? "#fbbf24" : "#f87171"}
              style={{
                ["--dx" as string]: p.dx,
                ["--dy" as string]: p.dy,
                animationDelay: p.d,
              }}
            />
          ))}
        </g>

        <g fontSize="11.5" fontWeight="700">
          <g transform="translate(14 38)">
            <rect
              width="124"
              height="26"
              rx="13"
              fill="rgba(251,191,36,0.18)"
              stroke="rgba(251,191,36,0.55)"
            />
            <text x="62" y="17" textAnchor="middle" fill="#fef08a">
              🔥 Calor 165 °C+
            </text>
          </g>
          <g transform="translate(254 56)">
            <rect
              width="132"
              height="26"
              rx="13"
              fill="rgba(140,198,63,0.16)"
              stroke="rgba(140,198,63,0.55)"
            />
            <text x="66" y="17" textAnchor="middle" fill="#d9f99d">
              🌿 Aromáticos y Umami
            </text>
          </g>
          <g transform="translate(120 372)">
            <rect
              width="160"
              height="26"
              rx="13"
              fill="rgba(239,68,68,0.2)"
              stroke="rgba(248,113,113,0.6)"
            />
            <text x="80" y="17" textAnchor="middle" fill="#fecaca">
              ✨ Reacción de Maillard
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
