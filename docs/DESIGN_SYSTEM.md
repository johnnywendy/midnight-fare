# Midnight Fare — Odd Taxi-Inspired Design & Art System

Midnight Fare uses a cohesive **Tokyo Midnight Neo-Noir Anime** aesthetic inspired by *Odd Taxi*: crisp flat cel-shading, thick espresso-ink linework, warm sodium-vapor amber lighting, deep teal-indigo shadows, muted retro cab yellow, and tactile analog taxi-meter accents.

---

## 1. Color Palette (`public/css/tokens.css` & `public/js/art/palette.js`)

| Role | Token | Hex | Usage |
|---|---|---|---|
| Ink / Linework | `--ink` | `#12151C` | All cel outlines, shadows, hard comic drop shadows (never pure `#000000`) |
| Night Sky Deep | `--night-950` | `#0F1622` | App backdrop, deep sky gradient top |
| Night Sky Mid | `--night-850` | `#182334` | City midground, card surfaces |
| Alley Teal Shadow | `--teal-700` | `#243D4B` | Building silhouettes, cel shadow slices |
| Rain Slate | `--teal-500` | `#3A6173` | Secondary panels, rain streaks, glass reflections |
| Cab Mustard Yellow | `--cab-yellow` | `#F0BE42` | Primary CTA, taxi body, active highlight |
| Sodium Streetlamp | `--amber` | `#F29F38` | Headlight glow, streetlights, speed-up banners |
| Meter Crimson | `--meter-red` | `#E34B42` | Retro LED taxi meter, warnings, timer urgency, brake lights |
| Konbini Mint | `--mint` | `#4DD0A2` | Success stamps, clear badges, co-op crew gauge |
| Paper Cream | `--cream` | `#F5EFE0` | Speech bubbles, title cards, anime cut-in panels |
| Warm Sand | `--sand` | `#DFD3BA` | Paper shadows, inactive slots |
| Rain Periwinkle | `--periwinkle` | `#8DA7C9` | Muted secondary copy, twilight highlights |

---

## 2. Linework, Cel Shading & Motion Rules

1. **Ink Weight**: Every character, prop, and UI frame uses a consistent `2.5px–3.5px` `#12151C` stroke with `round` caps and `round` joins.
2. **2-Tone Cel Shading**: Shapes use a flat base fill + a single crisp hard-edged shadow band (`rgba(18, 21, 28, 0.22)`) + an optional warm amber rim highlight (`rgba(242, 184, 75, 0.35)`). Avoid muddy multi-stop plastic gradients.
3. **Comic Print Depth**: Cards and buttons cast a hard offset ink shadow (`4px 4px 0 #12151C`) with tactile press-down feedback (`translate(2px, 2px)`).
4. **Halftone & Speedlines**: Background accents use subtle radial halftone dot overlays; victory stamps and "SPEED UP!" cut-ins trigger diagonal anime speedlines and snappy spring overshoot (`cubic-bezier(0.22, 1.4, 0.36, 1)`).
5. **Typography**:
   - **Display / Action Verbs**: Bold geometric condensed grotesque (`Space Grotesk` / `Rubik` / system bold) in uppercase with tight tracking and solid ink text-stroke.
   - **Taxi Meter / Room Codes / Scores**: Crisp tabular monospace (`JetBrains Mono` / `ui-monospace`) with subtle crimson LED glow.
   - **Dialogue & Hints**: Clean humanist sans-serif inside paper-cream speech bubbles with pointed tails.

---

## 3. Cast of 8 Anthropomorphic Passengers (`public/js/art/characters.js`)

Each character is rendered procedurally as crisp cel-shaded SVG with **4 live facial expressions** (`idle`, `happy`, `shocked`, `cool`) so avatars react dynamically in the lobby, HUD strip, transit cutscenes, and final podium:

1. **Goro** (`walrus`) — Veteran late-night cabbie with flat cap & mustache
2. **Hana** (`alpaca`) — Warm midnight cafe barista with fluffy bangs
3. **Kenji** (`shiba`) — Streetwise courier in amber bomber jacket & headphones
4. **Mimi** (`calico`) — Enigmatic lounge singer in crimson beret & scarf
5. **Taka** (`crow`) — Sharp-eyed night-beat reporter with round glasses
6. **Poko** (`capybara`) — Unflappable ramen stall chef with twisted hachimaki
7. **Riku** (`redpanda`) — Hyper arcade regular with visor cap
8. **Sora** (`crane`) — Stoic jazz saxophonist in teal turtleneck & shades

---

## 4. Audio Direction (`public/js/audio/soundEngine.js`)

Zero external audio dependencies: all music and SFX are synthesized live via the Web Audio API in a **Late-Night Tokyo Lo-Fi Jazz-Funk** style:
- Warm electric piano (Rhodes-like seventh chords) + muted walking bass + crisp brush snare/hi-hat groove.
- Music tempo scales dynamically with the taxi's **Gear Speed** (`1.0x` → `1.18x` → `1.35x` → `1.50x`).
- Dedicated procedural SFX for UI taps, room join chime, taxi horn, gear shift rev, countdown beats, micro-game clear stamp, miss buzzer, and dawn victory fanfare.
