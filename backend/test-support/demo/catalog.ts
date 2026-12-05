// The demo catalog (FRONTEND_PLAN.md §4, BE-3): a small, recognisable slice of the Scarlet & Violet era with
// image URLs, served to the real feed ingestion as fixture rows. Prices are in USD cents and move a little
// between feed runs, so the reference-price history, the trends and the valuations have something to show.
//
// The cards carry TCGdex's keys and fields (decision log Impl-2 #53), so a real TCGdex load updates these entries
// instead of adding a second Charizard beside the demo's, and the listings, collections and wishlists of the demo
// keep pointing at the right card. The images are TCGdex's CDN (assets.tcgdex.net), loaded by the browser only.

export interface DemoSet {
  code: string;
  /** The English name, as TCGdex gives it; `nameEs` is the Spanish one. */
  name: string;
  nameEs: string;
  era: string;
  releaseDate: string;
  cardCount: number;
  /** The set id of TCGdex, and its series (the image path's first part). */
  tcgdex: string;
  serie: string;
}

export const SETS: DemoSet[] = [
  { code: 'SV1', name: 'Scarlet & Violet', nameEs: 'Escarlata y Púrpura', era: 'SV', releaseDate: '2023-03-31', cardCount: 258, tcgdex: 'sv01', serie: 'sv' },
  { code: 'SV2', name: 'Paldea Evolved', nameEs: 'Evoluciones en Paldea', era: 'SV', releaseDate: '2023-06-09', cardCount: 279, tcgdex: 'sv02', serie: 'sv' },
  { code: 'SV3.5', name: '151', nameEs: '151', era: 'SV', releaseDate: '2023-09-22', cardCount: 207, tcgdex: 'sv03.5', serie: 'sv' },
  { code: 'SV8', name: 'Surging Sparks', nameEs: 'Chispas Fulgurantes', era: 'SV', releaseDate: '2024-11-08', cardCount: 252, tcgdex: 'sv08', serie: 'sv' },
  { code: 'SWSH12.5', name: 'Crown Zenith', nameEs: 'Cenit Supremo', era: 'SWSH', releaseDate: '2023-01-20', cardCount: 160, tcgdex: 'swsh12.5', serie: 'swsh' },
];

export interface DemoCard {
  /** A stable key the seed uses to find the card again. */
  key: string;
  setCode: string;
  number: string;
  name: string;
  kind: 'card' | 'sealedProduct';
  pokemon: string | null;
  colour: string | null;
  style: string | null;
  /** TCGdex's English rarity ("Special illustration rare"); null for sealed products. */
  rarity: string | null;
  artist: string | null;
  /** USD cents 90 days ago; `drift` is the change over the 90 days (0.2 = +20 %). Each card's base is set so the last
   * point lands near TCGplayer's market price as TCGdex served it on 2026-12-04, so a real TCGdex load over the demo
   * database (decision log Impl-2 #53) continues the history instead of jumping. */
  usdCents: number;
  drift: number;
}

const STYLES: Readonly<Record<string, string>> = { Common: 'regular', 'Double rare': 'holo' };
const card = (key: string, setCode: string, number: string, name: string, pokemon: string, colour: string, rarity: string, artist: string, usdCents: number, drift: number): DemoCard =>
  ({ key, setCode, number, name, kind: 'card', pokemon, colour, style: STYLES[rarity] ?? rarity.toLowerCase(), rarity, artist, usdCents, drift });

export const CARDS: DemoCard[] = [
  card('bulbasaur151', 'SV3.5', '001', 'Bulbasaur', 'Bulbasaur', 'green', 'Common', 'Yuu Nishida', 19, 0.05),
  card('venusaurex151', 'SV3.5', '003', 'Venusaur ex', 'Venusaur', 'green', 'Double rare', '5ban Graphics', 116, -0.08),
  card('charmander151', 'SV3.5', '004', 'Charmander', 'Charmander', 'red', 'Common', 'GIDORA', 19, 0.1),
  card('charizardex151', 'SV3.5', '006', 'Charizard ex', 'Charizard', 'red', 'Double rare', 'PLANETA Mochizuki', 726, 0.15),
  card('squirtle151', 'SV3.5', '007', 'Squirtle', 'Squirtle', 'blue', 'Common', 'kantaro', 27, 0),
  card('blastoiseex151', 'SV3.5', '009', 'Blastoise ex', 'Blastoise', 'blue', 'Double rare', 'PLANETA Yamashita', 222, 0.04),
  card('pikachu151', 'SV3.5', '025', 'Pikachu', 'Pikachu', 'yellow', 'Common', 'Naoyo Kimura', 24, 0.12),
  card('mewex151', 'SV3.5', '151', 'Mew ex', 'Mew', 'purple', 'Double rare', 'aky CG Works', 687, -0.05),
  card('charizardsir151', 'SV3.5', '199', 'Charizard ex', 'Charizard', 'red', 'Special illustration rare', 'miki kudo', 23998, 0.22),
  card('mewgold151', 'SV3.5', '205', 'Mew ex', 'Mew', 'purple', 'Hyper rare', 'aky CG Works', 2385, 0.08),
  card('magikarpir', 'SV2', '203', 'Magikarp', 'Magikarp', 'blue', 'Illustration rare', 'Shinji Kanda', 22617, 0.3),
  card('miraidonex', 'SV1', '081', 'Miraidon ex', 'Miraidon', 'yellow', 'Double rare', '5ban Graphics', 64, -0.12),
  card('koraidonex', 'SV1', '125', 'Koraidon ex', 'Koraidon', 'red', 'Double rare', 'aky CG Works', 66, -0.1),
  card('pikachuexss', 'SV8', '057', 'Pikachu ex', 'Pikachu', 'yellow', 'Double rare', 'aky CG Works', 414, 0.25),
  card('pikachusirss', 'SV8', '238', 'Pikachu ex', 'Pikachu', 'yellow', 'Special illustration rare', 'GIDORA', 15372, 0.35),
  card('pikachucz', 'SWSH12.5', '160', 'Pikachu', 'Pikachu', 'yellow', 'Secret Rare', 'You Iribi', 4200, 0.02),
  { key: 'etb151', setCode: 'SV3.5', number: 'ETB1', name: 'Caja de Entrenador Élite 151', kind: 'sealedProduct', pokemon: null, colour: null, style: null, rarity: null, artist: null, usdCents: 9500, drift: 0.18 },
  { key: 'boxss', setCode: 'SV8', number: 'BB1', name: 'Caja de sobres Chispas Fulgurantes', kind: 'sealedProduct', pokemon: null, colour: null, style: null, rarity: null, artist: null, usdCents: 15500, drift: 0.12 },
];

const setOf = (c: DemoCard): DemoSet => SETS.find((s) => s.code === c.setCode)!;

/**
 * The feed key of a card: TCGdex's English key ("tcgdex-en-sv03.5-199"), the one a real load writes. Sealed products
 * are not in TCGdex and keep a demo key.
 */
export function externalKeyOf(c: DemoCard): string {
  return c.kind === 'card' ? `tcgdex-en-${setOf(c).tcgdex}-${c.number}` : `demo-${c.key}`;
}

/** The image URL of a card on TCGdex's CDN; sealed products have none. */
export function imageUrl(c: DemoCard): string | null {
  if (c.kind !== 'card') return null;
  const set = setOf(c);
  return `https://assets.tcgdex.net/en/${set.serie}/${set.tcgdex}/${c.number}/high.webp`;
}

/** The card's USD price `daysAgo` days before now: a straight drift plus a small, deterministic wobble. */
export function usdCentsAt(c: DemoCard, daysAgo: number): number {
  const progress = 1 - daysAgo / 90;
  let hash = 0;
  for (const ch of c.key) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  const wobble = 0.03 * Math.sin(hash + daysAgo / 4);
  return Math.max(1, Math.round(c.usdCents * (1 + c.drift * progress + wobble)));
}

/** A feed row in the shape ADD-§8.1 validates. */
export function feedRow(c: DemoCard, daysAgo: number) {
  return {
    externalKey: externalKeyOf(c),
    language: 'en' as const,
    setCode: c.setCode,
    number: c.number,
    name: c.name,
    kind: c.kind,
    eraCode: setOf(c).era,
    pokemon: c.pokemon,
    colour: c.colour,
    style: c.style,
    rarity: c.rarity,
    artist: c.artist,
    imageUrl: imageUrl(c),
    usdCents: usdCentsAt(c, daysAgo),
  };
}
