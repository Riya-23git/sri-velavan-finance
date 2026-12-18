/** Hand-drawn brand illustrations (SVG, no external assets). Admin can replace with uploaded photos. */
type P = { className?: string };

const Wheel = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#1f1f1f" />
    <circle cx={cx} cy={cy} r={r * 0.62} fill="url(#rim)" />
    <circle cx={cx} cy={cy} r={r * 0.18} fill="#555" />
    {[0, 60, 120].map((a) => (
      <rect key={a} x={cx - r * 0.05} y={cy - r * 0.58} width={r * 0.1} height={r * 1.16} fill="#8a8a8a" transform={`rotate(${a} ${cx} ${cy})`} />
    ))}
  </g>
);
const Defs = () => (
  <defs>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9e9e9" /><stop offset="1" stopColor="#9b9b9b" /></linearGradient>
    <linearGradient id="body-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F2343B" /><stop offset=".55" stopColor="#D71920" /><stop offset="1" stopColor="#8E0F15" /></linearGradient>
    <linearGradient id="body-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE36A" /><stop offset=".6" stopColor="#FFD000" /><stop offset="1" stopColor="#C98F0B" /></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dff3ff" /><stop offset="1" stopColor="#7fb2cf" /></linearGradient>
    <radialGradient id="shadow"><stop offset="0" stopColor="#000" stopOpacity=".28" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <linearGradient id="gold-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1A8" /><stop offset=".35" stopColor="#FFD000" /><stop offset=".7" stopColor="#E5AE19" /><stop offset="1" stopColor="#A87407" /></linearGradient>
    <linearGradient id="silver-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#cfd5dc" /><stop offset="1" stopColor="#8b939c" /></linearGradient>
  </defs>
);

export function TwoWheelerArt({ className }: P) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Two wheeler illustration">
      <Defs />
      <ellipse cx="160" cy="178" rx="130" ry="10" fill="url(#shadow)" />
      <Wheel cx={78} cy={145} r={33} />
      <Wheel cx={244} cy={145} r={33} />
      <path d="M78 145 L120 92 L190 92 L244 145" stroke="#3a3a3a" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M112 96 C120 70 170 64 196 76 L214 100 L150 112 Z" fill="url(#body-red)" />
      <path d="M126 76 C140 60 178 58 196 70 L184 78 C168 70 142 72 126 82 Z" fill="#252525" />
      <rect x="140" y="104" width="44" height="26" rx="6" fill="#3d3d3d" />
      <path d="M214 100 L232 64 L246 62" stroke="#2a2a2a" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="238" cy="78" r="8" fill="#FFD000" />
      <path d="M92 104 L60 110" stroke="#2a2a2a" strokeWidth="6" strokeLinecap="round" />
      <path d="M150 88 L196 84" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CarArt({ className }: P) {
  return (
    <svg viewBox="0 0 360 200" className={className} role="img" aria-label="Car illustration">
      <Defs />
      <ellipse cx="180" cy="176" rx="160" ry="11" fill="url(#shadow)" />
      <path d="M30 140 C28 116 44 104 70 100 L110 96 L150 58 C162 48 176 44 196 44 L246 44 C266 44 280 52 292 66 L318 98 C336 102 344 114 342 140 Z" fill="url(#body-red)" />
      <path d="M126 96 L158 64 C166 57 176 54 190 54 L214 54 L214 96 Z" fill="url(#glass)" />
      <path d="M224 54 L246 54 C262 54 272 60 282 72 L300 96 L224 96 Z" fill="url(#glass)" />
      <rect x="216" y="54" width="6" height="42" fill="#8E0F15" />
      <path d="M40 124 L336 124" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
      <rect x="318" y="108" width="20" height="10" rx="4" fill="#FFD000" />
      <rect x="32" y="110" width="16" height="9" rx="3" fill="#ffefb0" />
      <Wheel cx={96} cy={142} r={30} />
      <Wheel cx={276} cy={142} r={30} />
      <path d="M140 70 L196 60" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function TruckArt({ className }: P) {
  return (
    <svg viewBox="0 0 380 210" className={className} role="img" aria-label="Truck illustration">
      <Defs />
      <ellipse cx="190" cy="188" rx="172" ry="11" fill="url(#shadow)" />
      <rect x="20" y="40" width="226" height="112" rx="10" fill="url(#body-gold)" />
      <path d="M36 60 H230 M36 84 H230 M36 108 H230 M36 132 H230" stroke="#A87407" strokeOpacity=".35" strokeWidth="3" />
      <path d="M252 70 L310 70 C322 70 330 76 336 86 L356 120 L356 152 L252 152 Z" fill="url(#body-red)" />
      <path d="M266 80 L306 80 C314 80 320 84 324 92 L336 116 L266 116 Z" fill="url(#glass)" />
      <rect x="248" y="146" width="112" height="10" rx="3" fill="#2b2b2b" />
      <rect x="20" y="146" width="230" height="10" rx="3" fill="#2b2b2b" />
      <rect x="346" y="128" width="12" height="9" rx="3" fill="#FFD000" />
      <Wheel cx={70} cy={160} r={26} />
      <Wheel cx={130} cy={160} r={26} />
      <Wheel cx={306} cy={160} r={26} />
    </svg>
  );
}

export function GoldJewelleryArt({ className }: P) {
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Gold jewellery illustration">
      <Defs />
      <ellipse cx="160" cy="222" rx="120" ry="9" fill="url(#shadow)" />
      {/* necklace */}
      <path d="M60 30 C70 140 250 140 260 30" fill="none" stroke="url(#gold-metal)" strokeWidth="7" strokeLinecap="round" />
      {Array.from({ length: 13 }).map((_, i) => {
        const t = i / 12; const x = 60 + 200 * t; const y = 30 + 96 * Math.sin(Math.PI * t);
        return <circle key={i} cx={x} cy={y} r={i % 2 ? 6 : 8} fill="url(#gold-metal)" stroke="#A87407" strokeWidth="1" />;
      })}
      <path d="M160 128 L178 152 L160 196 L142 152 Z" fill="url(#gold-metal)" stroke="#A87407" strokeWidth="1.5" />
      <circle cx="160" cy="154" r="7" fill="#D71920" stroke="#FFF1A8" strokeWidth="2" />
      {/* bangles */}
      <ellipse cx="60" cy="190" rx="38" ry="18" fill="none" stroke="url(#gold-metal)" strokeWidth="9" />
      <ellipse cx="262" cy="192" rx="34" ry="16" fill="none" stroke="url(#gold-metal)" strokeWidth="8" />
      {/* coin */}
      <circle cx="262" cy="150" r="20" fill="url(#gold-metal)" stroke="#A87407" strokeWidth="1.5" />
      <text x="262" y="156" textAnchor="middle" fontFamily="Inter Variable, Inter, sans-serif" fontWeight="800" fontSize="16" fill="#8a5e05">22K</text>
    </svg>
  );
}

export function SilverArt({ className }: P) {
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Silver articles illustration">
      <Defs />
      <ellipse cx="160" cy="222" rx="120" ry="9" fill="url(#shadow)" />
      <path d="M96 200 L224 200 L208 120 C204 98 116 98 112 120 Z" fill="url(#silver-metal)" stroke="#7d858d" strokeWidth="1.5" />
      <ellipse cx="160" cy="118" rx="48" ry="12" fill="#e9edf1" stroke="#7d858d" strokeWidth="1.5" />
      <path d="M150 104 C150 80 170 80 170 104" stroke="url(#silver-metal)" strokeWidth="8" fill="none" />
      <ellipse cx="64" cy="196" rx="34" ry="14" fill="none" stroke="url(#silver-metal)" strokeWidth="8" />
      <circle cx="258" cy="178" r="24" fill="url(#silver-metal)" stroke="#7d858d" strokeWidth="1.5" />
      <text x="258" y="184" textAnchor="middle" fontFamily="Inter Variable, Inter, sans-serif" fontWeight="800" fontSize="15" fill="#5b636b">999</text>
    </svg>
  );
}

export const VEHICLE_ART: Record<string, (p: P) => JSX.Element> = {
  TWO_WHEELER: TwoWheelerArt, FOUR_WHEELER: CarArt, HEAVY_VEHICLE: TruckArt,
};
