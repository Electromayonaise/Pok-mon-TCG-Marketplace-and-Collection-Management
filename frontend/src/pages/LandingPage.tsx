// `/` — the landing page (FRONTEND_PLAN.md §9): make a first-time visitor understand TEZG in one scroll and reach the
// catalog or a sign-up. The copy, headline and actions are real HTML in every look; backgrounds are decoration that
// loads lazily and never at effects off. Live figures come from `catalog.browse`, never invented.
import { Link } from 'react-router';
import { cardAlt } from '../api/catalog';
import { useProcedure } from '../api/query';
import { useViewer } from '../api/session';
import { t } from '../i18n/es-CO';
import { dia, hora } from '../lib/format';
import { Background } from '../ui/fx/Background';
import { FxCountUp, FxFade, FxGlitch } from '../ui/fx/adapters';
import { useEffectsLevel } from '../ui/fx/effects';
import { CardArt } from '../ui/patterns/CardArt';
import { ExplainabilityBanner } from '../ui/patterns/ExplainabilityBanner';
import listing from '../ui/patterns/listing.module.css';
import { Osd } from '../ui/primitives/Osd';
import { PageHeading } from '../ui/primitives/PageHeading';
import styles from './landing.module.css';

const PILLARS = [
  { title: 'Colección', text: 'Tus cartas en carpetas como las de verdad, con su valor en pesos y cuánto cambió.' },
  { title: 'Mercado', text: 'Compra a tiendas verificadas con transferencia y comprobante; nada de pasarelas.' },
  { title: 'Intercambios', text: 'Ofrece cartas por cartas a coleccionistas cerca de ti, con contraofertas y entrega en persona.' },
  { title: 'Comunidad', text: 'Reseñas de compras verificadas y perfiles públicos de vendedores.' },
];

const FAQ = [
  ['¿TEZG cobra por comprar?', 'No. Pagas a la tienda por transferencia, como siempre; las tiendas pagan una comisión por cada venta.'],
  ['¿Cómo sé que una tienda es confiable?', 'Las tiendas verificadas mostraron sus documentos a TEZG. Además, solo quien compró puede reseñar una tienda.'],
  ['¿De dónde salen los precios?', 'De un precio de referencia del mercado convertido a pesos con la TRM del día, y te decimos de qué fecha es.'],
  ['¿Puedo vender si no tengo tienda?', 'Sí. Completa tu perfil de vendedor y publica; los compradores te contactan para acordar la entrega.'],
];

const TRUST_DECISION = {
  outcome: 'rejected' as const,
  reasonCode: 'InsufficientQuantity',
  humanMessage: 'Solo quedan 1 unidades y pediste 2. Ajusta la cantidad.',
  citations: [{ rule: 'FR-ORD-1', inputs: { requestedQty: 2, available: 1 } }],
  occurredAt: new Date().toISOString(),
};

export default function LandingPage() {
  const { theme } = useEffectsLevel();
  const viewer = useViewer();
  const sample = useProcedure('catalog.browse', { filters: {}, page: 1, pageSize: 8 }, { staleTime: 60_000 });
  const crt = theme === 'crt';
  const now = new Date();
  return (
    <div className={styles.landing}>
      <section className={styles.hero}>
        <Background name={crt ? 'CRTWarp' : 'ShapeGrid'} />
        <p className={styles.osdRow} aria-hidden="true"><Osd>PLAY ▶</Osd><Osd>{`${dia(now).toUpperCase()}  ${hora(now)}`}</Osd></p>
        <p className={styles.wordmark} aria-hidden="true">TEZG</p>
        <PageHeading title="Inicio">{t.landing.title}</PageHeading>
        <p className={styles.lead}>{t.landing.lead}</p>
        <div className={styles.actions}>
          <Link className="button-link primary" to="/catalogo">{t.landing.explore}</Link>
          <Link className="button-link" to={viewer.data ? '/coleccion' : '/registrarse'}>{t.landing.start}</Link>
        </div>
      </section>

      <FxFade>
        <section className={styles.section}>
          <h2><FxGlitch>Cuatro pestañas para una sola carta</FxGlitch></h2>
          <p>Hoy coleccionar en Colombia es mirar precios en dólares en una página, convertirlos a mano, preguntar en grupos de WhatsApp y llevar la colección en una hoja de cálculo. TEZG lo junta en una sola pantalla, en pesos.</p>
        </section>
      </FxFade>

      <FxFade>
        <section className={styles.section}>
          <h2>Lo que puedes hacer</h2>
          <ul className={styles.pillars}>
            {PILLARS.map((p) => <li key={p.title}><h3>{p.title}</h3><p>{p.text}</p></li>)}
          </ul>
        </section>
      </FxFade>

      <FxFade>
        <section className={styles.section}>
          <h2>Cómo funciona</h2>
          <ol className={styles.steps}>
            <li><h3>Arma tu carpeta</h3><p>Agrega tus cartas desde el catálogo y mira cuánto vale tu colección hoy y hace 30 días.</p></li>
            <li><h3>Compra con comprobante</h3><p>Reservas la carta, transfieres a la tienda, subes tu comprobante y sigues tu pedido en tres pasos.</p></li>
            <li><h3>Intercambia en persona</h3><p>Ofreces tus cartas, negocian por turnos y, cuando aceptan, reciben los datos para encontrarse.</p></li>
          </ol>
        </section>
      </FxFade>

      <section className={styles.section}>
        <h2>El catálogo, en vivo</h2>
        {sample.data && (
          <>
            <p className={styles.bigFigure}><FxCountUp value={sample.data.total} format={(n) => n.toLocaleString('es-CO')} /> cartas y productos en el catálogo</p>
            <ul className={listing.grid} aria-label="Algunas cartas del catálogo">
              {sample.data.entries.map((e) => (
                <li key={e.catalogEntryId} className={listing.tile}>
                  <CardArt src={e.imageUrl} alt={cardAlt(e)} size="sm" />
                  <Link to={`/c/${e.catalogEntryId}`}>{e.name}</Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className={`${styles.section} ${styles.trust}`}>
        {!crt && <Background name="LiquidChrome" style={{ opacity: 0.25 }} />}
        <h2>Cada decisión te dice por qué</h2>
        <p>Cuando algo no se puede hacer, TEZG te dice qué pasó, por qué y qué puedes hacer ahora. Así se ve:</p>
        <ExplainabilityBanner decision={TRUST_DECISION} />
        <ul>
          <li>Sin pasarela de pagos: el dinero va directo a la tienda.</li>
          <li>Tiendas verificadas con documentos.</li>
          <li>Precios en pesos colombianos, con la fecha del precio.</li>
        </ul>
      </section>

      <FxFade>
        <section className={styles.section}>
          <h2>Para vendedores</h2>
          <div className={styles.tracks}>
            <div><h3>Si vendes como persona</h3><p>Completa tu perfil con un punto de encuentro, publica tus cartas y ábrelas a intercambios. Los compradores te escriben para acordar la entrega.</p></div>
            <div><h3>Si tienes una tienda</h3><p>Solicita la verificación con tus documentos, publica mientras la revisamos y vende dentro de TEZG con una comisión pequeña por venta que pagas con saldo prepagado.</p></div>
          </div>
        </section>
      </FxFade>

      <section className={`${styles.section} ${styles.close}`}>
        <Background name={crt ? 'PixelBlast' : 'PrismaticBurst'} style={{ opacity: 0.35 }} />
        <h2>Preguntas frecuentes</h2>
        {FAQ.map(([q, a]) => <details key={q} className={styles.faq}><summary>{q}</summary><p>{a}</p></details>)}
        <p className={styles.actions}><Link className="button-link primary" to="/catalogo">{t.landing.explore}</Link></p>
      </section>
    </div>
  );
}
