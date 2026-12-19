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
  | 'crime-alert'
  | 'education-campus'
  | 'god-ganesha'
  | 'god-shiva'
  | 'god-hanuman'
  | 'god-durga'
  | 'god-krishna'
  | 'god-ram-darbar'
  | 'god-lakshmi'
  | 'god-sai-baba'
  | 'astrology-rashifal'
  | 'real-estate';

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const STOCK_SCENES: Record<SceneKey, string> = {
  'anchor-studio': './scenes/anchor-studio.jpg',

  'field-workers': './scenes/field-workers.jpg',

  'stock-market': './scenes/stock-market.jpg',

  'cricket-stadium': './scenes/cricket-live.jpg',

  'weather-radar': './scenes/weather-radar.jpg',

  'election-stage': './scenes/election-stage.jpg',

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

  'festive-diwali': './scenes/festival-diyas.jpg',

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

  'devotional-temple': './scenes/god-ram-darbar.jpg',
  'god-ganesha': './scenes/god-ganesha.jpg',
  'god-shiva': './scenes/god-shiva.jpg',
  'god-hanuman': './scenes/god-hanuman.jpg',
  'god-durga': './scenes/god-durga.jpg',
  'god-krishna': './scenes/god-krishna.jpg',
  'god-ram-darbar': './scenes/god-ram-darbar.jpg',
  'god-lakshmi': './scenes/god-lakshmi.jpg',
  'god-sai-baba': './scenes/god-sai-baba.jpg',
  'astrology-rashifal': './scenes/astrology-rashifal.jpg',
  'real-estate': './scenes/real-estate.jpg',

  'education-campus': './scenes/education-campus.jpg',

  'tech-ai': './scenes/tech-ai.jpg',

  'podcast-studio': './scenes/podcast-studio.jpg',

  'crime-alert': './scenes/crime-alert.jpg',
};
