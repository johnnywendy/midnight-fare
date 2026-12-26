import { PALETTE } from './palette.js';

/**
 * 8 original Odd Taxi–inspired anthropomorphic Tokyo night-dwellers.
 * Crisp flat cel-shading, thick espresso ink outlines (#12151C), and 4 live expressions:
 *   'idle' | 'happy' | 'shocked' | 'cool'
 */
export const CHARACTERS = [
  {
    id: 'walrus',
    name: 'Goro',
    species: 'Walrus',
    role: 'Midnight Cabbie',
    bg: '#2A4352',
    accent: '#F0BE42',
    tagline: 'Knows every shortcut between Shinjuku and dawn.',
    renderFeatures(expr) {
      const eyes = renderEyes(expr, 37, 63, 47, '#12151C', true);
      const mouth =
        expr === 'shocked'
          ? `<ellipse cx="50" cy="68" rx="6" ry="7" fill="#7D2929" stroke="#12151C" stroke-width="2.6"/>`
          : expr === 'happy'
            ? `<path d="M42 66 Q50 74 58 66" fill="none" stroke="#12151C" stroke-width="2.8" stroke-linecap="round"/>`
            : `<line x1="45" y1="67" x2="55" y2="67" stroke="#12151C" stroke-width="2.6" stroke-linecap="round"/>`;
      return `
        <!-- Coat & striped collar -->
        <path d="M16 98 C18 76, 30 72, 50 72 C70 72, 82 76, 84 98 Z" fill="#465D6E" stroke="#12151C" stroke-width="3"/>
        <path d="M36 74 L50 86 L64 74" fill="#F5EFE0" stroke="#12151C" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M47 84 L53 84 L52 98 L48 98 Z" fill="#E34B42" stroke="#12151C" stroke-width="2"/>
        <!-- Head -->
        <rect x="23" y="25" width="54" height="51" rx="24" fill="#A99985" stroke="#12151C" stroke-width="3"/>
        <path d="M62 28 C72 34, 75 50, 72 64 C66 72, 56 75, 50 75 L50 75 C64 72, 68 52, 62 28 Z" fill="rgba(18,21,28,0.16)"/>
        <!-- Ears -->
        <circle cx="22" cy="49" r="5" fill="#9A8A76" stroke="#12151C" stroke-width="2.6"/>
        <circle cx="78" cy="49" r="5" fill="#9A8A76" stroke="#12151C" stroke-width="2.6"/>
        <!-- Flat cabbie cap -->
        <path d="M21 36 C24 19, 76 19, 79 36 Z" fill="#2A3442" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M18 35 Q50 28 84 36 Q52 40 18 35 Z" fill="#1D2530" stroke="#12151C" stroke-width="2.8"/>
        <rect x="44" y="24" width="12" height="5" rx="2" fill="#F0BE42" stroke="#12151C" stroke-width="1.8"/>
        <!-- Eyes -->
        ${eyes}
        <!-- Snout & Walrus Mustache + Small Tusks -->
        <path d="M36 62 L39 74 L43 63 Z" fill="#F5EFE0" stroke="#12151C" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M64 62 L61 74 L57 63 Z" fill="#F5EFE0" stroke="#12151C" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="42" cy="59" rx="11" ry="8" fill="#CBBBA7" stroke="#12151C" stroke-width="2.6"/>
        <ellipse cx="58" cy="59" rx="11" ry="8" fill="#CBBBA7" stroke="#12151C" stroke-width="2.6"/>
        <ellipse cx="50" cy="54" rx="5.5" ry="3.8" fill="#2A2422" stroke="#12151C" stroke-width="2"/>
        ${mouth}
      `;
    },
  },
  {
    id: 'alpaca',
    name: 'Hana',
    species: 'Alpaca',
    role: '24h Cafe Barista',
    bg: '#38525E',
    accent: '#4DD0A2',
    tagline: 'Pours pour-over coffee and remembers every secret.',
    renderFeatures(expr) {
      const eyes = renderEyes(expr, 38, 62, 49, '#12151C', false);
      return `
        <!-- Apron & sweater -->
        <path d="M18 98 C20 77, 32 74, 50 74 C68 74, 80 77, 82 98 Z" fill="#4DD0A2" stroke="#12151C" stroke-width="3"/>
        <path d="M33 78 L67 78 L64 98 L36 98 Z" fill="#F5EFE0" stroke="#12151C" stroke-width="2.6"/>
        <!-- Tall Alpaca Ears -->
        <path d="M30 33 L24 12 Q32 10 38 28 Z" fill="#F4EAD5" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M70 33 L76 12 Q68 10 62 28 Z" fill="#F4EAD5" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M29 28 L27 17 L34 26 Z" fill="#E39D9B"/>
        <path d="M71 28 L73 17 L66 26 Z" fill="#E39D9B"/>
        <!-- Head -->
        <ellipse cx="50" cy="52" rx="25" ry="26" fill="#F4EAD5" stroke="#12151C" stroke-width="3"/>
        <path d="M62 30 C74 39, 75 62, 62 74 C70 64, 70 42, 62 30 Z" fill="rgba(18,21,28,0.12)"/>
        <!-- Fluffy bangs -->
        <path d="M28 38 Q36 22 50 26 Q64 22 72 38 Q60 32 50 37 Q40 32 28 38 Z" fill="#FFF8EB" stroke="#12151C" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Blush -->
        <ellipse cx="33" cy="57" rx="4.5" ry="2.5" fill="#E99187" opacity="0.65"/>
        <ellipse cx="67" cy="57" rx="4.5" ry="2.5" fill="#E99187" opacity="0.65"/>
        ${eyes}
        <!-- Cute Y snout -->
        <ellipse cx="50" cy="59" rx="9" ry="6.5" fill="#FFF8EB" stroke="#12151C" stroke-width="2.2"/>
        <path d="M47 57 L50 60 L53 57" fill="none" stroke="#12151C" stroke-width="2.4" stroke-linecap="round"/>
        ${expr === 'shocked'
          ? `<circle cx="50" cy="65" r="4" fill="#7D2929" stroke="#12151C" stroke-width="2.2"/>`
          : `<path d="M45 63 Q50 68 55 63" fill="none" stroke="#12151C" stroke-width="2.4" stroke-linecap="round"/>`
        }
      `;
    },
  },
  {
    id: 'shiba',
    name: 'Kenji',
    species: 'Shiba Inu',
    role: 'Express Courier',
    bg: '#2D3A4E',
    accent: '#F29F38',
    tagline: 'Delivers hot noodles faster than the Yamanote Line.',
    renderFeatures(expr) {
      const eyes = renderEyes(expr, 38, 62, 48, '#12151C', false);
      return `
        <!-- Bomber Jacket -->
        <path d="M16 98 C18 76, 30 73, 50 73 C70 73, 82 76, 84 98 Z" fill="#E34B42" stroke="#12151C" stroke-width="3"/>
        <path d="M38 74 L50 98 L62 74 Z" fill="#1E2430" stroke="#12151C" stroke-width="2.4"/>
        <!-- Headphones around neck -->
        <circle cx="33" cy="80" r="6" fill="#F0BE42" stroke="#12151C" stroke-width="2.4"/>
        <circle cx="67" cy="80" r="6" fill="#F0BE42" stroke="#12151C" stroke-width="2.4"/>
        <!-- Pointy Ears -->
        <path d="M25 40 L20 15 L41 28 Z" fill="#D98A3C" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M75 40 L80 15 L59 28 Z" fill="#D98A3C" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M26 35 L24 22 L35 29 Z" fill="#F5EFE0"/>
        <path d="M74 35 L76 22 L65 29 Z" fill="#F5EFE0"/>
        <!-- Head -->
        <path d="M23 50 C23 30, 35 24, 50 24 C65 24, 77 30, 77 50 C77 67, 65 75, 50 75 C35 75, 23 67, 23 50 Z" fill="#D98A3C" stroke="#12151C" stroke-width="3"/>
        <!-- Cream Shiba cheek mask -->
        <path d="M25 56 C32 50, 42 52, 50 56 C58 52, 68 50, 75 56 C74 68, 64 74, 50 74 C36 74, 26 68, 25 56 Z" fill="#F5EFE0"/>
        <!-- Eyebrow dots -->
        <ellipse cx="38" cy="40" rx="3.5" ry="2.2" fill="#F5EFE0"/>
        <ellipse cx="62" cy="40" rx="3.5" ry="2.2" fill="#F5EFE0"/>
        ${eyes}
        <!-- Nose & grin -->
        <polygon points="46,56 54,56 50,61" fill="#12151C"/>
        ${expr === 'shocked'
          ? `<ellipse cx="50" cy="67" rx="5.5" ry="5" fill="#7D2929" stroke="#12151C" stroke-width="2.4"/>`
          : expr === 'happy'
            ? `<path d="M41 64 Q50 72 59 64 Z" fill="#E34B42" stroke="#12151C" stroke-width="2.4" stroke-linejoin="round"/>`
            : `<path d="M43 65 Q50 69 57 65" fill="none" stroke="#12151C" stroke-width="2.6" stroke-linecap="round"/>`
        }
      `;
    },
  },
  {
    id: 'calico',
    name: 'Mimi',
    species: 'Calico Cat',
    role: 'Lounge Singer',
    bg: '#3B2D47',
    accent: '#E34B42',
    tagline: 'Sings city-pop ballads at 3 AM in Ginza.',
    renderFeatures(expr) {
      const eyes = renderEyes(expr, 38, 62, 49, '#2A6B5D', false);
      return `
        <!-- Coat & Scarf -->
        <path d="M18 98 C20 78, 32 74, 50 74 C68 74, 80 78, 82 98 Z" fill="#2A3142" stroke="#12151C" stroke-width="3"/>
        <rect x="31" y="72" width="38" height="11" rx="5" fill="#E34B42" stroke="#12151C" stroke-width="2.6"/>
        <!-- Cat Ears -->
        <path d="M26 39 L23 18 L42 29 Z" fill="#F5EFE0" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M74 39 L77 18 L58 29 Z" fill="#2A2422" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <!-- Head -->
        <ellipse cx="50" cy="51" rx="25" ry="23" fill="#F5EFE0" stroke="#12151C" stroke-width="3"/>
        <!-- Calico patches -->
        <path d="M52 29 C67 30, 75 40, 74 52 C64 49, 57 40, 52 29 Z" fill="#E08B3C"/>
        <path d="M26 42 C32 34, 41 31, 46 31 C40 41, 33 48, 25 50 Z" fill="#2E2A2B"/>
        <!-- Tilted Crimson Beret -->
        <path d="M22 33 C26 16, 62 15, 72 28 C58 27, 36 30, 22 33 Z" fill="#E34B42" stroke="#12151C" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="44" y1="19" x2="46" y2="14" stroke="#12151C" stroke-width="3" stroke-linecap="round"/>
        ${eyes}
        <!-- Whiskers -->
        <line x1="18" y1="54" x2="30" y2="55" stroke="#12151C" stroke-width="2" stroke-linecap="round"/>
        <line x1="19" y1="60" x2="30" y2="59" stroke="#12151C" stroke-width="2" stroke-linecap="round"/>
        <line x1="70" y1="55" x2="82" y2="54" stroke="#12151C" stroke-width="2" stroke-linecap="round"/>
        <line x1="70" y1="59" x2="81" y2="60" stroke="#12151C" stroke-width="2" stroke-linecap="round"/>
        <!-- Cat Nose & Mouth -->
        <polygon points="47,56 53,56 50,59" fill="#E37C7C"/>
        ${expr === 'shocked'
          ? `<circle cx="50" cy="64" r="4.2" fill="#7D2929" stroke="#12151C" stroke-width="2.2"/>`
          : `<path d="M43 62 Q46.5 66 50 62 Q53.5 66 57 62" fill="none" stroke="#12151C" stroke-width="2.3" stroke-linecap="round"/>`
        }
      `;
    },
  },
  {
    id: 'crow',
    name: 'Taka',
    species: 'Crow',
    role: 'Night Journalist',
    bg: '#1E3142',
    accent: '#8DA7C9',
    tagline: 'Always chasing one more scoop before sunrise.',
    renderFeatures(expr) {
      return `
        <!-- Trench Coat Collar -->
        <path d="M16 98 C19 76, 30 73, 50 73 C70 73, 81 76, 84 98 Z" fill="#B89F7A" stroke="#12151C" stroke-width="3"/>
        <path d="M31 74 L44 92 L50 78 L56 92 L69 74" fill="#9A815E" stroke="#12151C" stroke-width="2.6" stroke-linejoin="round"/>
        <!-- Feather tuft & head -->
        <path d="M38 25 L45 14 L51 23 L59 15 L60 27" fill="#2A3242" stroke="#12151C" stroke-width="2.8" stroke-linejoin="round"/>
        <ellipse cx="50" cy="50" rx="24" ry="25" fill="#2A3242" stroke="#12151C" stroke-width="3"/>
        <path d="M28 45 C31 32, 42 27, 54 27 C42 32, 34 40, 31 54 Z" fill="rgba(141,167,201,0.18)"/>
        <!-- Round Glasses -->
        <circle cx="38" cy="48" r="9.5" fill="rgba(245,239,224,0.16)" stroke="#F0BE42" stroke-width="2.6"/>
        <circle cx="62" cy="48" r="9.5" fill="rgba(245,239,224,0.16)" stroke="#F0BE42" stroke-width="2.6"/>
        <line x1="47.5" y1="48" x2="52.5" y2="48" stroke="#F0BE42" stroke-width="2.6"/>
        ${renderEyes(expr, 38, 62, 48, '#F5EFE0', false, true)}
        <!-- Sharp Cel Beak -->
        <path d="M41 58 L50 53 L59 58 L50 67 Z" fill="#F0BE42" stroke="#12151C" stroke-width="2.6" stroke-linejoin="round"/>
        ${expr === 'shocked'
          ? `<path d="M44 61 L50 69 L56 61 Z" fill="#7D2929" stroke="#12151C" stroke-width="2.2"/>`
          : `<line x1="43" y1="59" x2="57" y2="59" stroke="#12151C" stroke-width="2.2"/>`
        }
      `;
    },
  },
  {
    id: 'capybara',
    name: 'Poko',
    species: 'Capybara',
    role: 'Ramen Master',
    bg: '#36463D',
    accent: '#F0BE42',
    tagline: 'Unbothered by chaos. Broth simmers for 18 hours.',
    renderFeatures(expr) {
      const eyes = renderEyes(expr, 37, 63, 48, '#12151C', true);
      return `
        <!-- Happi Coat -->
        <path d="M16 98 C18 76, 30 73, 50 73 C70 73, 82 76, 84 98 Z" fill="#243D4B" stroke="#12151C" stroke-width="3"/>
        <path d="M35 74 L50 94 L65 74" fill="none" stroke="#F5EFE0" stroke-width="4" stroke-linejoin="round"/>
        <!-- Small Round Ears -->
        <circle cx="26" cy="33" r="6" fill="#9E7652" stroke="#12151C" stroke-width="2.8"/>
        <circle cx="74" cy="33" r="6" fill="#9E7652" stroke="#12151C" stroke-width="2.8"/>
        <!-- Broad Chill Head -->
        <rect x="22" y="27" width="56" height="48" rx="20" fill="#B58963" stroke="#12151C" stroke-width="3"/>
        <!-- Twisted Ramen Hachimaki Headband -->
        <rect x="21" y="31" width="58" height="9" rx="4" fill="#F5EFE0" stroke="#12151C" stroke-width="2.6"/>
        <circle cx="50" cy="35.5" r="3" fill="#E34B42"/>
        <!-- Rosy Cheeks -->
        <circle cx="31" cy="57" r="4" fill="#E37B70" opacity="0.5"/>
        <circle cx="69" cy="57" r="4" fill="#E37B70" opacity="0.5"/>
        ${eyes}
        <!-- Broad Snout -->
        <rect x="37" y="54" width="26" height="16" rx="7" fill="#9B704D" stroke="#12151C" stroke-width="2.4"/>
        <circle cx="45" cy="59" r="2.2" fill="#12151C"/>
        <circle cx="55" cy="59" r="2.2" fill="#12151C"/>
        ${expr === 'shocked'
          ? `<circle cx="50" cy="66" r="3.6" fill="#7D2929" stroke="#12151C" stroke-width="2"/>`
          : `<path d="M45 65 Q50 69 55 65" fill="none" stroke="#12151C" stroke-width="2.3" stroke-linecap="round"/>`
        }
      `;
    },
  },
  {
    id: 'redpanda',
    name: 'Riku',
    species: 'Red Panda',
    role: 'Arcade Regular',
    bg: '#402B36',
    accent: '#F29F38',
    tagline: 'Holds every cabinet high score in Akihabara.',
    renderFeatures(expr) {
      const eyes = renderEyes(expr, 38, 62, 49, '#12151C', false);
      return `
        <!-- Hoodie -->
        <path d="M16 98 C18 76, 30 73, 50 73 C70 73, 82 76, 84 98 Z" fill="#F0BE42" stroke="#12151C" stroke-width="3"/>
        <line x1="42" y1="77" x2="42" y2="92" stroke="#12151C" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="58" y1="77" x2="58" y2="92" stroke="#12151C" stroke-width="2.6" stroke-linecap="round"/>
        <!-- White-rimmed Ears -->
        <path d="M24 40 L20 18 L40 27 Z" fill="#C95932" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M76 40 L80 18 L60 27 Z" fill="#C95932" stroke="#12151C" stroke-width="3" stroke-linejoin="round"/>
        <path d="M24 35 L23 23 L34 28 Z" fill="#F5EFE0"/>
        <path d="M76 35 L77 23 L66 28 Z" fill="#F5EFE0"/>
        <!-- Head -->
        <ellipse cx="50" cy="51" rx="26" ry="24" fill="#C95932" stroke="#12151C" stroke-width="3"/>
        <!-- Red Panda Mask Markings -->
        <ellipse cx="38" cy="40" rx="5" ry="3.2" fill="#F5EFE0"/>
        <ellipse cx="62" cy="40" rx="5" ry="3.2" fill="#F5EFE0"/>
        <path d="M25 54 Q33 50 39 58 L35 68 Q27 64 25 54 Z" fill="#F5EFE0"/>
        <path d="M75 54 Q67 50 61 58 L65 68 Q73 64 75 54 Z" fill="#F5EFE0"/>
        <ellipse cx="50" cy="62" rx="11" ry="8" fill="#F5EFE0"/>
        <!-- Street Visor -->
        <path d="M24 33 Q50 24 76 33 L73 39 Q50 32 27 39 Z" fill="#4DD0A2" stroke="#12151C" stroke-width="2.6"/>
        ${eyes}
        <ellipse cx="50" cy="58" rx="4" ry="2.8" fill="#12151C"/>
        ${expr === 'shocked'
          ? `<circle cx="50" cy="66" r="4.2" fill="#7D2929" stroke="#12151C" stroke-width="2.2"/>`
          : `<path d="M43 64 Q50 70 57 64" fill="none" stroke="#12151C" stroke-width="2.5" stroke-linecap="round"/>`
        }
      `;
    },
  },
  {
    id: 'crane',
    name: 'Sora',
    species: 'Crane',
    role: 'Jazz Saxophonist',
    bg: '#1D3B3F',
    accent: '#4DD0A2',
    tagline: 'Plays slow midnight riffs under the viaduct.',
    renderFeatures(expr) {
      return `
        <!-- Turtleneck -->
        <path d="M18 98 C20 77, 32 73, 50 73 C68 73, 80 77, 82 98 Z" fill="#1F2A38" stroke="#12151C" stroke-width="3"/>
        <rect x="38" y="67" width="24" height="12" rx="4" fill="#2A394C" stroke="#12151C" stroke-width="2.6"/>
        <!-- Graceful Crane Head -->
        <ellipse cx="50" cy="48" rx="23" ry="24" fill="#F5EFE0" stroke="#12151C" stroke-width="3"/>
        <!-- Crimson Crown Patch -->
        <ellipse cx="50" cy="27" rx="11" ry="5.5" fill="#E34B42" stroke="#12151C" stroke-width="2.4"/>
        <!-- Cheek dark feathers -->
        <path d="M28 52 C32 62, 40 68, 50 70 C60 68, 68 62, 72 52 C65 59, 58 62, 50 62 C42 62, 35 59, 28 52 Z" fill="#263140"/>
        <!-- Tinted Jazz Sunglasses (lift slightly when shocked!) -->
        ${expr === 'shocked'
          ? `${renderEyes('shocked', 39, 61, 44, '#12151C', false)}
             <rect x="27" y="48" width="20" height="10" rx="4" fill="#243D4B" stroke="#12151C" stroke-width="2.4"/>
             <rect x="53" y="48" width="20" height="10" rx="4" fill="#243D4B" stroke="#12151C" stroke-width="2.4"/>`
          : `<rect x="26" y="40" width="21" height="12" rx="5" fill="#243D4B" stroke="#12151C" stroke-width="2.6"/>
             <rect x="53" y="40" width="21" height="12" rx="5" fill="#243D4B" stroke="#12151C" stroke-width="2.6"/>
             <line x1="47" y1="45" x2="53" y2="45" stroke="#12151C" stroke-width="2.6"/>
             ${expr === 'hyped'
               ? `<path d="M36 41 L38 45 L42 46 L38 47 L36 51 L34 47 L30 46 L34 45 Z" fill="#F0BE42"/>
                  <path d="M64 41 L66 45 L70 46 L66 47 L64 51 L62 47 L58 46 L62 45 Z" fill="#F0BE42"/>`
               : `<line x1="30" y1="44" x2="38" y2="44" stroke="#4DD0A2" stroke-width="2" stroke-linecap="round"/>
                  <line x1="57" y1="44" x2="65" y2="44" stroke="#4DD0A2" stroke-width="2" stroke-linecap="round"/>`
             }`
        }
        <!-- Sleek Beak -->
        <path d="M43 56 L50 52 L57 56 L50 65 Z" fill="#F0BE42" stroke="#12151C" stroke-width="2.5" stroke-linejoin="round"/>
      `;
    },
  },
];

function renderEyes(expr, lx, rx, y, pupilColor = '#12151C', heavyLid = false, brightEye = false) {
  if (expr === 'hyped') {
    const star = (cx, cy) =>
      `<path d="M${cx} ${cy - 6} L${cx + 2} ${cy - 2} L${cx + 6} ${cy} L${cx + 2} ${cy + 2} L${cx} ${cy + 6} L${cx - 2} ${cy + 2} L${cx - 6} ${cy} L${cx - 2} ${cy - 2} Z" fill="#F0BE42" stroke="#12151C" stroke-width="1.6"/>`;
    return `${star(lx, y)}${star(rx, y)}`;
  }
  if (expr === 'happy') {
    return `
      <path d="M${lx - 5} ${y + 1} Q${lx} ${y - 6} ${lx + 5} ${y + 1}" fill="none" stroke="${pupilColor}" stroke-width="3" stroke-linecap="round"/>
      <path d="M${rx - 5} ${y + 1} Q${rx} ${y - 6} ${rx + 5} ${y + 1}" fill="none" stroke="${pupilColor}" stroke-width="3" stroke-linecap="round"/>
    `;
  }
  if (expr === 'shocked') {
    return `
      <circle cx="${lx}" cy="${y}" r="5.2" fill="#F5EFE0" stroke="#12151C" stroke-width="2.2"/>
      <circle cx="${rx}" cy="${y}" r="5.2" fill="#F5EFE0" stroke="#12151C" stroke-width="2.2"/>
      <circle cx="${lx}" cy="${y}" r="2.1" fill="#12151C"/>
      <circle cx="${rx}" cy="${y}" r="2.1" fill="#12151C"/>
    `;
  }
  if (expr === 'cool') {
    return `
      <line x1="${lx - 5}" y1="${y - 1}" x2="${lx + 5}" y2="${y + 1}" stroke="${pupilColor}" stroke-width="3" stroke-linecap="round"/>
      <line x1="${rx - 5}" y1="${y + 1}" x2="${rx + 5}" y2="${y - 1}" stroke="${pupilColor}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${lx}" cy="${y + 2}" r="2" fill="${pupilColor}"/>
      <circle cx="${rx}" cy="${y + 2}" r="2" fill="${pupilColor}"/>
    `;
  }
  if (heavyLid) {
    return `
      <circle cx="${lx}" cy="${y + 1}" r="3.2" fill="${pupilColor}"/>
      <circle cx="${rx}" cy="${y + 1}" r="3.2" fill="${pupilColor}"/>
      <line x1="${lx - 5.5}" y1="${y - 2}" x2="${lx + 5.5}" y2="${y - 1.5}" stroke="#12151C" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="${rx - 5.5}" y1="${y - 1.5}" x2="${rx + 5.5}" y2="${y - 2}" stroke="#12151C" stroke-width="2.6" stroke-linecap="round"/>
    `;
  }
  return `
    <circle cx="${lx}" cy="${y}" r="3.6" fill="${pupilColor}"/>
    <circle cx="${rx}" cy="${y}" r="3.6" fill="${pupilColor}"/>
    <circle cx="${lx + 1.2}" cy="${y - 1.2}" r="1.2" fill="${brightEye ? '#12151C' : '#F5EFE0'}"/>
    <circle cx="${rx + 1.2}" cy="${y - 1.2}" r="1.2" fill="${brightEye ? '#12151C' : '#F5EFE0'}"/>
  `;
}

export function getCharacter(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function renderAvatarSVG(id, expr = 'idle', className = '') {
  const char = getCharacter(id);
  const hypedFx =
    expr === 'hyped'
      ? `<g opacity="0.55" stroke="${PALETTE.cabYellow}" stroke-width="2.4">
           <line x1="12" y1="12" x2="22" y2="22"/>
           <line x1="88" y1="12" x2="78" y2="22"/>
           <line x1="50" y1="4" x2="50" y2="15"/>
         </g>`
      : '';
  return `
    <svg viewBox="0 0 100 100" class="${className}" xmlns="http://www.w3.org/2000/svg" aria-label="${char.name}">
      <rect width="100" height="100" fill="${char.bg}"/>
      <circle cx="82" cy="18" r="24" fill="${char.accent}" opacity="0.18"/>
      <circle cx="14" cy="84" r="18" fill="${PALETTE.ink}" opacity="0.16"/>
      ${hypedFx}
      ${char.renderFeatures(expr)}
      <rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke="${PALETTE.ink}" stroke-width="3"/>
    </svg>
  `;
}
