export type SceneKey =
  | 'anchor-studio'
  | 'field-workers'
  | 'stock-market'
  | 'cricket-stadium'
  | 'weather-radar'
  | 'election-stage'
  | 'festive-harvest'
  | 'festive-diwali'
  | 'festive-holi'
  | 'festive-tricolor'
  | 'devotional-temple'
  | 'tech-ai'
  | 'podcast-studio'
  | 'crime-alert';

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const STOCK_SCENES: Record<SceneKey, string> = {
  'anchor-studio': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#060f26"/><stop offset="55%" stop-color="#152b60"/><stop offset="100%" stop-color="#070d1f"/>
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="42%" r="45%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="desk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#7f1d1d"/><stop offset="50%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#bg)"/>
      <rect width="800" height="450" fill="url(#halo)"/>
      <!-- Studio Video Wall -->
      <rect x="40" y="55" width="160" height="95" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="55" y="75" width="80" height="10" rx="4" fill="#ef4444" opacity="0.8"/>
      <rect x="55" y="96" width="125" height="6" rx="3" fill="#94a3b8" opacity="0.5"/>
      <rect x="55" y="112" width="105" height="6" rx="3" fill="#94a3b8" opacity="0.4"/>
      <rect x="600" y="55" width="160" height="95" rx="8" fill="#0f172a" stroke="#facc15" stroke-opacity="0.35" stroke-width="2"/>
      <circle cx="680" cy="102" r="28" fill="none" stroke="#38bdf8" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 4"/>
      <circle cx="400" cy="190" r="175" fill="none" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="10 8"/>
      <circle cx="400" cy="190" r="126" fill="none" stroke="#facc15" stroke-opacity="0.2" stroke-width="2"/>
      <!-- Anchor silhouette with studio suit & mic -->
      <ellipse cx="400" cy="158" rx="44" ry="48" fill="#f1c29b"/>
      <path d="M356 150 C358 102, 442 102, 444 150 C430 128, 370 128, 356 150 Z" fill="#181512"/>
      <path d="M298 355 C308 242, 348 218, 400 218 C452 218, 492 242, 502 355 Z" fill="#9f1239"/>
      <path d="M372 220 L400 296 L428 220 Z" fill="#f8fafc"/>
      <polygon points="394,230 406,230 404,284 400,294 396,284" fill="#1e293b"/>
      <!-- Glossy News Desk -->
      <polygon points="130,348 670,348 730,450 70,450" fill="url(#desk)"/>
      <polygon points="130,348 670,348 680,360 120,360" fill="#fca5a5" opacity="0.55"/>
      <rect x="230" y="376" width="340" height="14" rx="7" fill="#facc15" opacity="0.95"/>
    </svg>
  `),

  'field-workers': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#334155"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sky)"/>
      <rect x="40" y="130" width="170" height="320" fill="#0f172a" opacity="0.7"/>
      <rect x="230" y="90" width="210" height="360" fill="#1e293b" opacity="0.85"/>
      <rect x="470" y="150" width="290" height="300" fill="#0f172a" opacity="0.75"/>
      <!-- Industrial beams -->
      <rect x="0" y="330" width="800" height="120" fill="#475569"/>
      <!-- People silhouettes with safety helmets -->
      <circle cx="250" cy="245" r="28" fill="#eab308"/>
      <path d="M210 365 C215 290, 285 290, 290 365 Z" fill="#0284c7"/>
      <circle cx="405" cy="235" r="32" fill="#f59e0b"/>
      <path d="M358 370 C365 280, 445 280, 452 370 Z" fill="#ea580c"/>
      <circle cx="560" cy="250" r="28" fill="#facc15"/>
      <path d="M520 368 C526 292, 594 292, 600 368 Z" fill="#0369a1"/>
      <circle cx="670" cy="88" r="55" fill="#f59e0b" opacity="0.22"/>
    </svg>
  `),

  'stock-market': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="mbg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#060913"/><stop offset="55%" stop-color="#1e1406"/><stop offset="100%" stop-color="#041c14"/>
        </linearGradient>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#facc15" stop-opacity="0.35"/><stop offset="100%" stop-color="#facc15" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#mbg)"/>
      <g stroke="#334155" stroke-width="1" opacity="0.35">
        <line x1="0" y1="90" x2="800" y2="90"/><line x1="0" y1="180" x2="800" y2="180"/><line x1="0" y1="270" x2="800" y2="270"/><line x1="0" y1="360" x2="800" y2="360"/>
      </g>
      <polygon points="60,330 150,250 220,260 330,190 450,150 570,110 710,55 710,450 60,450" fill="url(#area)"/>
      <rect x="80" y="260" width="22" height="70" rx="3" fill="#ef4444"/><rect x="140" y="220" width="22" height="90" rx="3" fill="#22c55e"/>
      <rect x="200" y="240" width="22" height="60" rx="3" fill="#22c55e"/><rect x="260" y="190" width="22" height="100" rx="3" fill="#22c55e"/>
      <rect x="320" y="210" width="22" height="60" rx="3" fill="#ef4444"/><rect x="380" y="160" width="22" height="110" rx="3" fill="#22c55e"/>
      <rect x="440" y="130" width="22" height="120" rx="3" fill="#22c55e"/><rect x="500" y="145" width="22" height="70" rx="3" fill="#ef4444"/>
      <rect x="560" y="95" width="22" height="130" rx="3" fill="#22c55e"/><rect x="620" y="70" width="22" height="140" rx="3" fill="#facc15"/>
      <polyline points="60,330 150,250 220,260 330,190 450,150 570,110 710,55" fill="none" stroke="#facc15" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="710,55 680,58 702,82" fill="#facc15"/>
    </svg>
  `),

  'cricket-stadium': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#041226"/><stop offset="60%" stop-color="#0b2d52"/><stop offset="100%" stop-color="#14532d"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#night)"/>
      <!-- Stadium lights -->
      <circle cx="150" cy="80" r="65" fill="#fef08a" opacity="0.22"/><circle cx="150" cy="80" r="18" fill="#fef9c3"/>
      <circle cx="650" cy="80" r="65" fill="#fef08a" opacity="0.22"/><circle cx="650" cy="80" r="18" fill="#fef9c3"/>
      <!-- Turf -->
      <ellipse cx="400" cy="390" rx="460" ry="150" fill="#15803d"/>
      <ellipse cx="400" cy="395" rx="340" ry="95" fill="#16a34a"/>
      <polygon points="355,270 445,270 490,450 310,450" fill="#d6b683"/>
      <!-- Stumps -->
      <rect x="387" y="242" width="4" height="32" fill="#facc15"/><rect x="398" y="242" width="4" height="32" fill="#facc15"/><rect x="409" y="242" width="4" height="32" fill="#facc15"/>
      <circle cx="520" cy="185" r="14" fill="#dc2626"/>
    </svg>
  `),

  'weather-radar': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="wbg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#082f49"/><stop offset="60%" stop-color="#0369a1"/><stop offset="100%" stop-color="#0c4a6e"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#wbg)"/>
      <circle cx="400" cy="225" r="180" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="2"/>
      <circle cx="400" cy="225" r="115" fill="none" stroke="#38bdf8" stroke-opacity="0.3" stroke-width="2"/>
      <circle cx="580" cy="115" r="52" fill="#facc15" opacity="0.9"/>
      <path d="M180 265 C180 215, 250 190, 295 215 C325 170, 415 175, 435 225 C480 225, 510 260, 495 295 L195 295 C170 295, 165 275, 180 265 Z" fill="#e0f2fe" opacity="0.92"/>
      <g stroke="#38bdf8" stroke-width="5" stroke-linecap="round">
        <line x1="240" y1="315" x2="225" y2="355"/><line x1="305" y1="315" x2="290" y2="355"/>
        <line x1="370" y1="315" x2="355" y2="355"/><line x1="435" y1="315" x2="420" y2="355"/>
      </g>
    </svg>
  `),

  'election-stage': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#17153b"/>
      <rect x="0" y="0" width="800" height="140" fill="#ea580c" opacity="0.28"/>
      <rect x="0" y="310" width="800" height="140" fill="#16a34a" opacity="0.25"/>
      <path d="M220 320 L400 110 L580 320 Z" fill="#f8fafc" opacity="0.1"/>
      <rect x="270" y="210" width="260" height="180" rx="12" fill="#0f172a" stroke="#facc15" stroke-width="3"/>
      <rect x="315" y="295" width="42" height="75" fill="#f97316"/>
      <rect x="379" y="260" width="42" height="110" fill="#38bdf8"/>
      <rect x="443" y="325" width="42" height="45" fill="#22c55e"/>
    </svg>
  `),

  'festive-harvest': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8"/><stop offset="62%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#fde047"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#fsky)"/>
      <circle cx="640" cy="110" r="65" fill="#fef08a" opacity="0.85"/>
      <ellipse cx="220" cy="95" rx="90" ry="26" fill="#ffffff" opacity="0.8"/>
      <ellipse cx="500" cy="80" rx="110" ry="28" fill="#ffffff" opacity="0.75"/>
      <path d="M0 300 Q200 255 400 295 T800 285 L800 450 L0 450 Z" fill="#eab308"/>
      <path d="M0 340 Q250 310 500 345 T800 330 L800 450 L0 450 Z" fill="#ca8a04"/>
      <circle cx="130" cy="360" r="36" fill="#f97316"/><circle cx="130" cy="360" r="22" fill="#fde047"/>
      <circle cx="680" cy="370" r="38" fill="#f97316"/><circle cx="680" cy="370" r="22" fill="#fde047"/>
    </svg>
  `),

  'festive-diwali': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#2e1065"/>
      <circle cx="180" cy="120" r="80" fill="#f59e0b" opacity="0.22"/><circle cx="620" cy="100" r="95" fill="#ec4899" opacity="0.22"/>
      <!-- Diyas -->
      <ellipse cx="240" cy="340" rx="58" ry="20" fill="#b45309"/>
      <path d="M240 265 C262 292, 260 322, 240 328 C220 322, 218 292, 240 265 Z" fill="#fde047"/>
      <ellipse cx="400" cy="355" rx="72" ry="24" fill="#d97706"/>
      <path d="M400 260 C428 295, 425 335, 400 342 C375 335, 372 295, 400 260 Z" fill="#fef08a"/>
      <ellipse cx="560" cy="340" rx="58" ry="20" fill="#b45309"/>
      <path d="M560 265 C582 292, 580 322, 560 328 C540 322, 538 292, 560 265 Z" fill="#fde047"/>
    </svg>
  `),

  'festive-holi': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#fff7ed"/>
      <circle cx="160" cy="140" r="140" fill="#ec4899" opacity="0.55"/>
      <circle cx="640" cy="150" r="150" fill="#06b6d4" opacity="0.5"/>
      <circle cx="410" cy="240" r="160" fill="#facc15" opacity="0.6"/>
      <circle cx="290" cy="340" r="110" fill="#8b5cf6" opacity="0.45"/>
      <circle cx="560" cy="340" r="115" fill="#22c55e" opacity="0.45"/>
    </svg>
  `),

  'festive-tricolor': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="150" fill="#f97316"/>
      <rect y="150" width="800" height="150" fill="#f8fafc"/>
      <rect y="300" width="800" height="150" fill="#15803d"/>
      <circle cx="400" cy="225" r="56" fill="none" stroke="#1e3a8a" stroke-width="6"/>
      <circle cx="400" cy="225" r="10" fill="#1e3a8a"/>
    </svg>
  `),

  'devotional-temple': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="dbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7c2d12"/><stop offset="60%" stop-color="#d97706"/><stop offset="100%" stop-color="#451a03"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#dbg)"/>
      <circle cx="400" cy="200" r="120" fill="#fef08a" opacity="0.3"/>
      <polygon points="400,65 320,220 480,220" fill="#f59e0b"/>
      <rect x="300" y="220" width="200" height="170" fill="#92400e"/>
      <path d="M365 390 L365 290 C365 260, 435 260, 435 290 L435 390 Z" fill="#fef3c7"/>
    </svg>
  `),

  'tech-ai': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#04101f"/>
      <circle cx="400" cy="225" r="145" fill="none" stroke="#0ea5e9" stroke-width="3" opacity="0.6"/>
      <circle cx="400" cy="225" r="95" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="14 8"/>
      <rect x="335" y="160" width="130" height="130" rx="18" fill="#0c4a6e" stroke="#38bdf8" stroke-width="4"/>
      <circle cx="400" cy="225" r="28" fill="#38bdf8"/>
    </svg>
  `),

  'podcast-studio': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#18121e"/>
      <circle cx="240" cy="180" r="120" fill="#7e2d40" opacity="0.35"/>
      <circle cx="580" cy="180" r="120" fill="#0284c7" opacity="0.25"/>
      <rect x="374" y="120" width="52" height="110" rx="26" fill="#e2e8f0"/>
      <path d="M350 200 C350 250, 450 250, 450 200" fill="none" stroke="#facc15" stroke-width="7"/>
      <rect x="394" y="242" width="12" height="90" fill="#94a3b8"/>
    </svg>
  `),

  'crime-alert': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#09090b"/>
      <circle cx="230" cy="180" r="140" fill="#dc2626" opacity="0.35"/>
      <circle cx="570" cy="180" r="140" fill="#2563eb" opacity="0.35"/>
      <rect x="0" y="275" width="800" height="36" fill="#facc15" opacity="0.88" transform="rotate(-4 400 290)"/>
    </svg>
  `),
};
