// Hand-drawn-in-code SVG art: every creature and keeper is shapes, gradients
// and a pair of eyes. No image files, no borrowed art — the whole cast is
// generated from a shape name and a hue, so acts can recolor the deep.

function eyes(x1, x2, y, r = 7) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff"/>
    <circle cx="${x2}" cy="${y}" r="${r}" fill="#fff"/>
    <circle cx="${x1}" cy="${y + 1}" r="${r * 0.48}" fill="#10222b"/>
    <circle cx="${x2}" cy="${y + 1}" r="${r * 0.48}" fill="#10222b"/>`;
}

const SHAPES = {
  crab: (h) => `
    <path d="M38 128 Q8 108 22 76 Q30 56 52 66 Q40 92 58 112 Z" fill="hsl(${h} 72% 42%)"/>
    <path d="M162 128 Q192 108 178 76 Q170 56 148 66 Q160 92 142 112 Z" fill="hsl(${h} 72% 42%)"/>
    <ellipse cx="100" cy="128" rx="62" ry="44" fill="hsl(${h} 78% 50%)"/>
    <ellipse cx="100" cy="114" rx="46" ry="30" fill="hsl(${h} 85% 60%)"/>
    <path d="M52 162 l-22 20 M72 170 l-12 22 M148 162 l22 20 M128 170 l12 22" stroke="hsl(${h} 70% 36%)" stroke-width="9" stroke-linecap="round"/>
    ${eyes(80, 120, 104, 9)}
    <path d="M84 140 Q100 150 116 140" stroke="#5c1d08" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  gull: (h) => `
    <path d="M100 96 Q34 52 12 92 Q52 104 84 122 Z" fill="hsl(${h} 30% 78%)"/>
    <path d="M104 96 Q168 46 192 88 Q150 104 118 122 Z" fill="hsl(${h} 30% 84%)"/>
    <ellipse cx="102" cy="128" rx="42" ry="50" fill="hsl(${h} 24% 92%)"/>
    <circle cx="102" cy="72" r="30" fill="#f7fbff"/>
    <path d="M122 74 L160 86 L122 96 Z" fill="#f2a03d"/>
    ${eyes(92, 112, 66, 6)}
    <path d="M88 178 l-4 18 M114 178 l4 18" stroke="#f2a03d" stroke-width="6" stroke-linecap="round"/>`,
  jelly: (h) => `
    <path d="M100 26 Q168 26 168 104 Q168 126 140 120 Q124 132 100 120 Q76 132 60 120 Q32 126 32 104 Q32 26 100 26Z" fill="hsl(${h} 80% 66%)" opacity=".92"/>
    <ellipse cx="100" cy="74" rx="38" ry="30" fill="hsl(${h} 90% 80%)" opacity=".8"/>
    <path d="M58 122 q-8 34 4 58 M84 126 q-4 36 4 62 M112 126 q6 34 -2 60 M140 120 q10 32 0 56" stroke="hsl(${h} 85% 72%)" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${eyes(82, 118, 82, 8)}
    <circle cx="100" cy="48" r="9" fill="#fff7c4"/>`,
  hermit: (h) => `
    <path d="M100 30 Q176 44 168 116 Q162 168 100 172 Q42 168 36 118 Q32 52 100 30Z" fill="hsl(${h} 55% 46%)"/>
    <path d="M100 52 Q148 62 144 112 Q140 148 100 150 Q62 148 58 114 Q56 66 100 52Z" fill="hsl(${h} 62% 58%)"/>
    <path d="M100 76 Q126 82 124 110 Q122 130 100 130 Q80 130 78 110 Q78 84 100 76Z" fill="hsl(${h} 70% 68%)"/>
    <path d="M150 150 L196 58" stroke="#c9d6dd" stroke-width="7" stroke-linecap="round"/>
    <path d="M196 58 l-16 4 8 14Z" fill="#e8f2f6"/>
    <circle cx="52" cy="158" r="24" fill="hsl(${h} 70% 40%)"/>
    ${eyes(88, 114, 104, 7)}`,
  eel: (h) => `
    <path d="M26 168 Q70 96 104 128 Q140 160 128 92 Q120 44 158 40" stroke="hsl(${h} 75% 46%)" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M26 168 Q70 96 104 128 Q140 160 128 92 Q120 44 158 40" stroke="hsl(${h} 85% 62%)" stroke-width="16" fill="none" stroke-linecap="round" opacity=".75"/>
    <circle cx="160" cy="40" r="24" fill="hsl(${h} 80% 54%)"/>
    <path d="M176 48 l26 8 -24 10Z" fill="#fff"/>
    ${eyes(152, 168, 34, 6)}
    <path d="M60 118 l-14 -22 M96 140 l-4 -26" stroke="#ffe97a" stroke-width="5" stroke-linecap="round"/>`,
  squid: (h) => `
    <path d="M100 14 Q156 44 150 112 L50 112 Q44 44 100 14Z" fill="hsl(${h} 62% 52%)"/>
    <path d="M58 112 q-14 40 2 70 M84 114 q-6 42 4 72 M114 114 q8 40 0 70 M140 110 q16 38 4 68" stroke="hsl(${h} 68% 60%)" stroke-width="13" fill="none" stroke-linecap="round"/>
    ${eyes(78, 122, 78, 11)}
    <ellipse cx="100" cy="102" rx="12" ry="7" fill="hsl(${h} 60% 34%)"/>`,
  urchin: (h) => `
    ${Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const x1 = 100 + Math.cos(a) * 46, y1 = 108 + Math.sin(a) * 46;
      const x2 = 100 + Math.cos(a) * 86, y2 = 108 + Math.sin(a) * 86;
      return `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)} L${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="hsl(${h} 55% 34%)" stroke-width="9" stroke-linecap="round"/>`;
    }).join('')}
    <circle cx="100" cy="108" r="52" fill="hsl(${h} 58% 44%)"/>
    ${eyes(82, 118, 100, 8)}
    <path d="M80 130 Q100 118 120 130" stroke="#1d0f2b" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  siren: (h) => `
    <path d="M100 118 Q64 150 84 196 L116 196 Q136 150 100 118Z" fill="hsl(${h} 72% 46%)"/>
    <path d="M84 196 Q58 184 52 160 Q84 166 96 184Z M116 196 Q142 184 148 160 Q116 166 104 184Z" fill="hsl(${h} 80% 58%)"/>
    <ellipse cx="100" cy="96" rx="34" ry="42" fill="hsl(${h} 45% 78%)"/>
    <circle cx="100" cy="48" r="27" fill="hsl(${h} 48% 84%)"/>
    <path d="M72 44 Q70 8 100 8 Q132 8 128 46 Q138 84 124 104 Q126 58 100 40 Q74 58 76 104 Q62 82 72 44Z" fill="hsl(${h} 78% 36%)"/>
    ${eyes(90, 110, 48, 5.5)}
    <ellipse cx="100" cy="64" rx="6" ry="8" fill="#8c2f4d"/>
    <path d="M68 92 Q38 108 30 138 M132 92 Q162 108 170 138" stroke="hsl(${h} 48% 78%)" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  angler: (h) => `
    <path d="M100 66 Q172 66 176 122 Q172 178 100 178 Q30 178 26 124 Q30 66 100 66Z" fill="hsl(${h} 45% 34%)"/>
    <path d="M100 66 Q104 22 142 18" stroke="hsl(${h} 50% 30%)" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="148" cy="20" r="15" fill="#ffe97a"/>
    <circle cx="148" cy="20" r="26" fill="#ffe97a" opacity=".22"/>
    <path d="M48 138 Q100 164 154 138 L146 158 Q100 178 56 158Z" fill="#fff"/>
    <path d="M62 146 l6 16 7 -14 M92 152 l6 16 7 -15 M122 148 l6 15 7 -13" stroke="hsl(${h} 45% 30%)" stroke-width="4" fill="none"/>
    ${eyes(72, 128, 104, 9)}`,
  kraken: (h) => `
    <path d="M52 200 Q30 110 74 66 Q112 28 150 58 Q186 86 164 140 Q150 172 118 158 Q142 128 122 104 Q104 84 84 106 Q62 132 84 200Z" fill="hsl(${h} 62% 46%)"/>
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${74 + i * 16}" cy="${168 - i * 20}" r="8" fill="hsl(${h} 75% 70%)"/>`).join('')}
    <path d="M150 58 q34 -26 44 6 q6 24 -20 30" stroke="hsl(${h} 62% 52%)" stroke-width="20" fill="none" stroke-linecap="round"/>`,
  golem: (h) => `
    <path d="M58 196 L66 66 Q66 30 100 30 Q134 30 134 66 L142 196Z" fill="hsl(${h} 42% 44%)"/>
    <path d="M66 84 h68 M70 128 h60 M74 168 h52" stroke="hsl(${h} 45% 30%)" stroke-width="7"/>
    <circle cx="100" cy="106" r="17" fill="#2b1c08"/>
    <circle cx="100" cy="106" r="10" fill="#ffd97a"/>
    <path d="M58 96 Q22 110 18 152 M142 96 Q178 110 182 152" stroke="hsl(${h} 42% 38%)" stroke-width="24" fill="none" stroke-linecap="round"/>
    ${eyes(84, 116, 56, 6)}`,
  wyrm: (h) => `
    <path d="M18 176 Q60 110 104 138 Q146 164 138 96 Q132 44 172 36" stroke="hsl(${h} 60% 46%)" stroke-width="38" fill="none" stroke-linecap="round"/>
    <path d="M18 176 Q60 110 104 138 Q146 164 138 96 Q132 44 172 36" stroke="hsl(${h} 72% 62%)" stroke-width="18" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="174" cy="36" r="25" fill="hsl(${h} 64% 54%)"/>
    <circle cx="150" cy="66" r="13" fill="#fff6e0"/><circle cx="112" cy="112" r="11" fill="#fff6e0"/>
    <path d="M188 44 l18 10 -20 8Z" fill="#fff"/>
    ${eyes(166, 182, 30, 6)}`,
  leviathan: (h) => `
    <path d="M8 150 Q40 62 108 52 Q182 44 196 108 Q186 172 104 180 Q30 184 8 150Z" fill="hsl(${h} 55% 32%)"/>
    <path d="M22 132 Q92 104 188 118 Q178 168 104 176 Q42 176 22 132Z" fill="hsl(${h} 60% 42%)"/>
    <path d="M96 54 Q92 14 128 10" stroke="hsl(${h} 55% 28%)" stroke-width="8" fill="none" stroke-linecap="round"/>
    <circle cx="134" cy="12" r="17" fill="#ffe97a"/>
    <circle cx="134" cy="12" r="30" fill="#ffe97a" opacity=".2"/>
    <path d="M36 142 Q104 164 176 140 L166 162 Q102 182 46 162Z" fill="#fff"/>
    <path d="M58 150 l7 18 8 -16 M94 156 l7 18 8 -17 M130 152 l7 17 8 -15" stroke="hsl(${h} 55% 26%)" stroke-width="5" fill="none"/>
    ${eyes(70, 140, 96, 12)}
    <path d="M14 96 Q-6 70 10 44 Q34 66 40 96Z M190 84 Q212 58 198 30 Q176 54 172 86Z" fill="hsl(${h} 62% 46%)"/>`,
};

export function creatureArt(shape, hue, size = 200) {
  const draw = SHAPES[shape] || SHAPES.crab;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${shape}">${draw(hue)}</svg>`;
}

export function keeperArt(hero, size = 200) {
  const h = hero.hue;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${hero.name}">
    <path d="M100 74 Q58 88 52 198 L148 198 Q142 88 100 74Z" fill="hsl(${h} 58% 34%)"/>
    <path d="M100 74 Q72 86 68 198 L132 198 Q128 86 100 74Z" fill="hsl(${h} 66% 44%)"/>
    <circle cx="100" cy="52" r="30" fill="#f2c9a0"/>
    <path d="M68 48 Q70 14 100 14 Q130 14 132 48 L124 40 Q100 28 76 40Z" fill="hsl(${h} 60% 26%)"/>
    <rect x="62" y="44" width="76" height="9" rx="4" fill="hsl(${h} 60% 22%)"/>
    ${eyes(89, 111, 54, 5.5)}
    <path d="M90 70 Q100 76 110 70" stroke="#8c5a34" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M132 104 Q162 112 164 140" stroke="#f2c9a0" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M68 104 Q44 122 46 150" stroke="#f2c9a0" stroke-width="14" fill="none" stroke-linecap="round"/>
    <g>
      <rect x="150" y="134" width="30" height="40" rx="6" fill="#3a2a12"/>
      <rect x="156" y="140" width="18" height="28" rx="4" fill="#ffd97a"/>
      <circle cx="165" cy="154" r="26" fill="#ffd97a" opacity=".28"/>
      <path d="M154 134 Q165 120 176 134" stroke="#3a2a12" stroke-width="5" fill="none"/>
    </g>
    <path d="M84 104 h32" stroke="#ffd97a" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}
