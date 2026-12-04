// The component registry (FRONTEND_PLAN.md §7): every component of the library with its layer, its source, where
// it is used, and whether product code uses it (`in-use`) or it lives in the lab only (`library-only`). The /lab
// gallery is generated from this list, and registry.test.ts fails if a PLAN.md component is missing from it or has
// no vendored file.
export type Layer = 'reactbits' | 'fx' | 'ascii' | 'patterns' | 'primitives';
export type Category = 'Componentes' | 'Texto' | 'Fondos' | 'Micro' | 'Patrones' | 'Primitivos' | 'ASCII';

export interface RegistryEntry {
  name: string;
  layer: Layer;
  category: Category;
  /** The number in FRONTEND_PLAN.md §7 for a React Bits component. */
  plan?: number;
  note?: string;
  usedIn: string;
  status: 'in-use' | 'library-only';
}

const rb = (plan: number, name: string, category: Category, usedIn: string, status: RegistryEntry['status'] = 'in-use', note?: string): RegistryEntry =>
  ({ name, layer: 'reactbits', category, plan, usedIn, status, ...(note ? { note } : {}) });

export const REACT_BITS: RegistryEntry[] = [
  rb(1, 'HoloCard', 'Componentes', 'Card detail hero art; landing hero', 'in-use', 'holo card'),
  rb(2, 'GridMotion', 'Componentes', 'Landing: moving wall of catalog cards', 'in-use', 'Grid'),
  rb(3, 'ElectricLogo', 'Componentes', 'Lab; brand mark candidate', 'library-only'),
  rb(4, 'ScrollExpand', 'Componentes', 'Landing "how it works"', 'library-only'),
  rb(5, 'RippleDistortion', 'Componentes', 'Landing hero image', 'library-only'),
  rb(6, 'DitherVeil', 'Componentes', 'CRT/VHS image veil', 'library-only'),
  rb(7, 'HalftoneReveal', 'Componentes', 'Card images appearing', 'library-only'),
  rb(8, 'PixelSwap', 'Componentes', 'Catalog thumbnail hover', 'library-only'),
  rb(9, 'FadeContent', 'Componentes', 'Default enter of page sections (FxFade)'),
  rb(10, 'Topography', 'Componentes', '/cerca header'),
  rb(11, 'PixelTransition', 'Componentes', 'Wishlist reveal', 'library-only', 'mosaic'),
  rb(12, 'GlareHover', 'Componentes', 'Listing cards in Classic', 'library-only'),
  rb(13, 'CircularCarousel', 'Componentes', 'Landing featured sets', 'library-only', 'panorama'),
  rb(14, 'AccordionGallery', 'Componentes', 'Landing pillars', 'library-only'),
  rb(15, 'LineSidebar', 'Componentes', '/admin and /dev rail', 'library-only'),
  rb(16, 'FlowingMenu', 'Componentes', 'Landing footer navigation', 'library-only'),
  rb(17, 'TiltedCard', 'Componentes', 'Collection covers', 'library-only', 'album'),
  rb(18, 'DecayCard', 'Componentes', 'Cards not owned (wishlist)', 'library-only', 'Carta no obtenida'),
  rb(19, 'Folder', 'Componentes', 'Collection tile', 'library-only', 'preview binder'),
  rb(20, 'StaggeredMenu', 'Componentes', 'Mobile main menu', 'library-only', 'menu'),
  rb(21, 'Carousel', 'Componentes', 'Landing seller stories', 'library-only', 'Preset stories'),
  rb(22, 'TechText', 'Texto', 'Landing section headings', 'library-only', 'tech text'),
  rb(23, 'CircularText', 'Texto', 'Verified-shop seal on /perfil (FxSeal)'),
  rb(24, 'CountUp', 'Texto', 'Collection total, balance, catalog count (FxCountUp)'),
  rb(25, 'GlitchText', 'Texto', '"No disponible" in CRT/VHS (FxGlitch)'),
  rb(26, 'ASCIIText', 'Texto', 'CRT/VHS landing wordmark', 'library-only'),
  rb(27, 'LiquidChrome', 'Fondos', 'Landing trust section (Classic)'),
  rb(28, 'ShapeGrid', 'Fondos', 'Classic landing hero and sign-in', 'in-use', 'Favorito'),
  rb(29, 'Waves', 'Fondos', 'Classic empty states, dividers', 'library-only'),
  rb(30, 'PrismaticBurst', 'Fondos', 'Landing close (Classic)'),
  rb(31, 'GridScan', 'Fondos', '"Searching nearby"; developer console header'),
  rb(32, 'PixelBlast', 'Fondos', 'Landing close (CRT/VHS)'),
  rb(33, 'Antigravity', 'Fondos', 'Landing "how it works"', 'library-only'),
  rb(34, 'WebThreads', 'Fondos', 'Landing community pillar', 'library-only'),
  rb(35, 'CRTWarp', 'Fondos', 'CRT/VHS landing hero', 'in-use', 'Favorito. Estilo principal'),
  rb(36, 'MicroSlats', 'Fondos', 'Lab only; admin sign-in candidate', 'library-only'),
  rb(37, 'GradientASCII', 'Fondos', 'CRT/VHS sign-in and inner pages'),
  rb(38, 'PeekRating', 'Micro', 'Rating input on /resenas (FxRating)', 'in-use', 'Para rating'),
  rb(39, 'SpringCheck', 'Micro', 'Bundle components on /vender/nueva (FxCheck)', 'in-use', 'Para listas de cartas'),
  rb(40, 'PulseHeart', 'Micro', 'Wishlist toggle on cards (FxHeart)', 'in-use', 'Para guardar un vendedor → guarda una carta'),
  rb(41, 'RubberSegment', 'Micro', 'Kind and period filters (FxSegment)', 'in-use', 'Para filtrar'),
  rb(42, 'SlideCommit', 'Micro', 'Committing actions', 'library-only', 'Para confirmar ofertas'),
  rb(43, 'WarmTooltip', 'Micro', 'Chat times', 'library-only', 'Para el chat'),
  rb(44, 'LatticeLoader', 'Micro', 'Route loader in Classic (FxLoader)', 'in-use', 'Loader'),
  rb(45, 'DodgeField', 'Micro', '404 easter egg', 'library-only', 'para algún easter egg'),
  rb(46, 'CodeSlots', 'Micro', 'NIT on /tienda/solicitud', 'library-only', 'Códigos de confirmación'),
  rb(47, 'WakeSlider', 'Micro', 'Price and radius on /cerca', 'library-only', 'Slider, rango de precios'),
  rb(48, 'JellyRadio', 'Micro', 'Condition filter', 'library-only', 'Otro para filtros'),
  rb(49, 'SwipeRow', 'Micro', 'Inbox rows', 'library-only', 'Para lista de mensajes'),
  rb(50, 'GlideSelect', 'Micro', 'Selects on product pages', 'library-only', 'Select'),
  rb(51, 'StatusMark', 'Micro', 'Inline saving', 'library-only', 'Loading'),
  rb(52, 'CallChip', 'Micro', 'Upload progress', 'library-only', 'Loading con estados'),
  rb(53, 'BellToggle', 'Micro', 'Mute a conversation (FxBell)', 'in-use', 'Activar notificaciones → silenciar'),
  rb(54, 'SwipeToast', 'Micro', '"Copiado"', 'library-only', 'Toast'),
  rb(55, 'FolderFloat', 'Micro', 'Collection preview', 'library-only', 'Preview de un binder'),
  rb(56, 'FlipCard', 'Micro', 'Card front and back', 'library-only'),
  rb(57, 'Shredder', 'Micro', 'Delete a collection (after the dialog)', 'library-only', 'Para eliminar cartas'),
];

const own = (name: string, layer: Layer, category: Category, usedIn: string): RegistryEntry => ({ name, layer, category, usedIn, status: 'in-use' });

export const OWN: RegistryEntry[] = [
  own('Button', 'primitives', 'Primitivos', 'Every command'),
  own('TextField', 'primitives', 'Primitivos', 'Every form'),
  own('Select', 'primitives', 'Primitivos', 'Filters, forms'),
  own('Textarea', 'primitives', 'Primitivos', 'Descriptions, messages, reviews'),
  own('Checkbox', 'primitives', 'Primitivos', 'Consent, filters'),
  own('ConfirmDialog', 'primitives', 'Primitivos', 'Destructive actions'),
  own('TabNav', 'primitives', 'Primitivos', 'Collection, activity, shop desk'),
  own('Pager', 'primitives', 'Primitivos', 'Every list'),
  own('Tag', 'primitives', 'Primitivos', 'Listing facts'),
  own('LiveRegion', 'primitives', 'Primitivos', 'Announcements'),
  own('ExplainabilityBanner', 'patterns', 'Patrones', 'Every refusal and notice'),
  own('StateIndicator', 'patterns', 'Patrones', 'Orders, trades, listings, applications'),
  own('Price', 'patterns', 'Patrones', 'Every price'),
  own('EmptyState', 'patterns', 'Patrones', 'Every list'),
  own('CardArt', 'patterns', 'Patrones', 'Catalog, card detail, binder'),
  own('ValuationChart', 'patterns', 'Patrones', 'Card detail, collection value'),
  own('UploadDropzone', 'patterns', 'Patrones', 'Comprobante, top-up proof, documents'),
  own('DataTable', 'patterns', 'Patrones', 'Admin queues, ledger'),
  own('RatingSummary', 'patterns', 'Patrones', 'Seller profile'),
  own('QueryView', 'patterns', 'Patrones', 'Every read'),
  own('AsciiArt', 'ascii', 'ASCII', 'Card art in CRT/VHS'),
  own('AsciiChart', 'ascii', 'ASCII', 'Charts in CRT/VHS'),
  own('VhsOverlay', 'ascii', 'ASCII', 'CRT/VHS screen layer'),
];

export const REGISTRY: RegistryEntry[] = [...REACT_BITS, ...OWN];
