// The demo catalog (FRONTEND_PLAN.md §4, BE-3): a small, recognisable slice of the Scarlet & Violet era with
// image URLs, served to the real feed ingestion as fixture rows. Prices are in USD cents and move a little
// between feed runs, so the reference-price history, the trends and the valuations have something to show.
//
// The images are the public Pokémon TCG API's CDN (images.pokemontcg.io), loaded by the browser only. A wrong
// number shows no image, which the UI must handle anyway.

export interface DemoSet {
  code: string;
  name: string;
  era: string;
  releaseDate: string;
  cardCount: number;
  /** The set id of images.pokemontcg.io. */
  imageSet: string;
}

export const SETS: DemoSet[] = [
  { code: 'SV1', name: 'Escarlata y Púrpura', era: 'SV', releaseDate: '2023-03-31', cardCount: 258, imageSet: 'sv1' },
  { code: 'SV2', name: 'Evoluciones en Paldea', era: 'SV', releaseDate: '2023-06-09', cardCount: 279, imageSet: 'sv2' },
  { code: 'SV3.5', name: 'Escarlata y Púrpura—151', era: 'SV', releaseDate: '2023-09-22', cardCount: 207, imageSet: 'sv3pt5' },
  { code: 'SV8', name: 'Chispas Fulgurantes', era: 'SV', releaseDate: '2024-11-08', cardCount: 252, imageSet: 'sv8' },
  { code: 'SWSH12.5', name: 'Cenit Supremo', era: 'SWSH', releaseDate: '2023-01-20', cardCount: 230, imageSet: 'swsh12pt5' },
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
  artist: string | null;
  /** USD cents 90 days ago; `drift` is the change over the 90 days (0.2 = +20 %). */
  usdCents: number;
  drift: number;
}

const card = (key: string, setCode: string, number: string, name: string, pokemon: string, colour: string, style: string, artist: string, usdCents: number, drift: number): DemoCard =>
  ({ key, setCode, number, name, kind: 'card', pokemon, colour, style, artist, usdCents, drift });

export const CARDS: DemoCard[] = [
  card('bulbasaur151', 'SV3.5', '001', 'Bulbasaur', 'Bulbasaur', 'green', 'regular', 'Yuu Nishida', 35, 0.05),
  card('venusaurex151', 'SV3.5', '003', 'Venusaur ex', 'Venusaur', 'green', 'holo', 'PLANETA Mochizuki', 450, -0.08),
  card('charmander151', 'SV3.5', '004', 'Charmander', 'Charmander', 'red', 'regular', 'Mitsuhiro Arita', 60, 0.1),
  card('charizardex151', 'SV3.5', '006', 'Charizard ex', 'Charizard', 'red', 'holo', 'PLANETA Mochizuki', 1250, 0.15),
  card('squirtle151', 'SV3.5', '007', 'Squirtle', 'Squirtle', 'blue', 'regular', 'Kouki Saitou', 45, 0),
  card('blastoiseex151', 'SV3.5', '009', 'Blastoise ex', 'Blastoise', 'blue', 'holo', 'PLANETA Mochizuki', 520, 0.04),
  card('pikachu151', 'SV3.5', '025', 'Pikachu', 'Pikachu', 'yellow', 'regular', 'Atsuko Nishida', 80, 0.12),
  card('mewex151', 'SV3.5', '151', 'Mew ex', 'Mew', 'purple', 'holo', 'PLANETA Mochizuki', 600, -0.05),
  card('charizardsir151', 'SV3.5', '199', 'Charizard ex', 'Charizard', 'red', 'special illustration rare', 'Mitsuhiro Arita', 11500, 0.22),
  card('mewgold151', 'SV3.5', '205', 'Mew ex', 'Mew', 'purple', 'hyper rare', 'PLANETA Mochizuki', 3800, 0.08),
  card('magikarpir', 'SV2', '203', 'Magikarp', 'Magikarp', 'blue', 'illustration rare', 'Mizue', 6200, 0.3),
  card('miraidonex', 'SV1', '081', 'Miraidon ex', 'Miraidon', 'yellow', 'holo', 'PLANETA Mochizuki', 300, -0.12),
  card('koraidonex', 'SV1', '125', 'Koraidon ex', 'Koraidon', 'red', 'holo', 'PLANETA Mochizuki', 280, -0.1),
  card('pikachuexss', 'SV8', '057', 'Pikachu ex', 'Pikachu', 'yellow', 'holo', 'PLANETA Mochizuki', 900, 0.25),
  card('pikachusirss', 'SV8', '238', 'Pikachu ex', 'Pikachu', 'yellow', 'special illustration rare', 'Ryota Murayama', 23000, 0.35),
  card('pikachucz', 'SWSH12.5', '160', 'Pikachu', 'Pikachu', 'yellow', 'secret rare', 'Kouki Saitou', 4200, 0.02),
  { key: 'etb151', setCode: 'SV3.5', number: 'ETB1', name: 'Caja de Entrenador Élite 151', kind: 'sealedProduct', pokemon: null, colour: null, style: null, artist: null, usdCents: 9500, drift: 0.18 },
  { key: 'boxss', setCode: 'SV8', number: 'BB1', name: 'Caja de sobres Chispas Fulgurantes', kind: 'sealedProduct', pokemon: null, colour: null, style: null, artist: null, usdCents: 15500, drift: 0.12 },
];

/** The image URL of a card on images.pokemontcg.io; sealed products have none. */
export function imageUrl(c: DemoCard): string | null {
  if (c.kind !== 'card') return null;
  const set = SETS.find((s) => s.code === c.setCode)!;
  return `https://images.pokemontcg.io/${set.imageSet}/${Number.parseInt(c.number, 10)}_hires.png`;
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
    externalKey: `demo-${c.key}`,
    setCode: c.setCode,
    number: c.number,
    name: c.name,
    kind: c.kind,
    eraCode: SETS.find((s) => s.code === c.setCode)!.era,
    pokemon: c.pokemon,
    colour: c.colour,
    style: c.style,
    artist: c.artist,
    imageUrl: imageUrl(c),
    usdCents: usdCentsAt(c, daysAgo),
  };
}
