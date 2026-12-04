// /lab: the component library, generated from ui/registry.ts (FRONTEND_PLAN.md §7). Each React Bits component
// loads only when opened, inside an error boundary, so the gallery never runs more than one demo (and one WebGL
// context) at a time. Switch the look in the header to see an entry in every look. Non-production builds only.
import { Component, createElement, lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react';
import { REGISTRY, type Category, type RegistryEntry } from '../../ui/registry';
import { Button } from '../../ui/primitives/Button';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { Tag } from '../../ui/primitives/controls';
import styles from '../pages.module.css';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each vendored component takes its own props
type Any = ComponentType<any>;
const modules = import.meta.glob<{ default: Any }>('../../ui/reactbits/*.tsx');
/** One lazy component per vendored file, made once: lazy() loads nothing until the component first renders. */
const DEMOS = new Map(Object.entries(modules).map(([path, load]) => [path.replace(/^.*\/(\w+)\.tsx$/, '$1'), lazy(load)]));

const SAMPLE_IMAGE = 'https://images.pokemontcg.io/sv3pt5/6_hires.png';

/** Props for the components with required ones, and a sample image where one helps. */
const DEMO: Record<string, Record<string, unknown>> = {
  CircularText: { text: 'TIENDA*VERIFICADA*TEZG*', color: 'var(--contrast)' },
  CountUp: { to: 1310500, separator: '.' },
  GlitchText: { children: 'SIN SEÑAL' },
  PixelTransition: { firstContent: <div style={{ padding: 24 }}>Antes</div>, secondContent: <div style={{ padding: 24 }}>Después</div> },
  RubberSegment: { items: [{ label: '7 días', value: '7' }, { label: '30 días', value: '30' }, { label: '90 días', value: '90' }] },
  Shredder: { items: [{ id: 'a', label: 'Promos 2024' }], renderItem: (item: { label: string }) => <div style={{ padding: 16 }}>{item.label}</div> },
  HoloCard: { image: SAMPLE_IMAGE, alt: '' },
  DecayCard: { image: SAMPLE_IMAGE },
  DitherVeil: { src: SAMPLE_IMAGE },
  HalftoneReveal: { src: SAMPLE_IMAGE },
  RippleDistortion: { src: SAMPLE_IMAGE },
  ScrollExpand: { src: SAMPLE_IMAGE, title: 'Tu binder' },
  ASCIIText: { text: 'TEZG' },
  TechText: { text: 'TEZG' },
};

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    return this.state.failed ? <p className={styles.meta}>Este componente no pudo mostrarse en este navegador.</p> : this.props.children;
  }
}

function Demo({ name }: { name: string }) {
  const Lazy = DEMOS.get(name);
  if (!Lazy) return <p className={styles.meta}>Sin archivo vendorizado.</p>;
  return (
    <div className={styles.labStage}>
      <Boundary><Suspense fallback={<p className={styles.meta}>Cargando…</p>}>{createElement(Lazy, DEMO[name] ?? {})}</Suspense></Boundary>
    </div>
  );
}

function Entry({ entry }: { entry: RegistryEntry }) {
  const [open, setOpen] = useState(false);
  const isReactBits = entry.layer === 'reactbits';
  return (
    <li className={styles.labEntry}>
      <h3>{entry.plan ? `${entry.plan}. ` : ''}{entry.name}</h3>
      <p className={styles.meta}>
        <Tag>{entry.layer}</Tag> <Tag special={entry.status === 'in-use'}>{entry.status === 'in-use' ? 'en uso' : 'solo biblioteca'}</Tag>
        {entry.note ? ` · «${entry.note}»` : ''}
      </p>
      <p>{entry.usedIn}</p>
      {isReactBits && <Button onClick={() => setOpen((v) => !v)} aria-expanded={open}>{open ? 'Cerrar demo' : 'Ver demo'}</Button>}
      {open && <Demo name={entry.name} />}
    </li>
  );
}

const ORDER: Category[] = ['Componentes', 'Texto', 'Fondos', 'Micro', 'Patrones', 'Primitivos', 'ASCII'];

export default function LabPage() {
  return (
    <section>
      <PageHeading>Biblioteca de componentes</PageHeading>
      <p className={styles.meta}>{REGISTRY.length} componentes. Cambia el estilo y los efectos en «Apariencia» para verlos en cada look.</p>
      {ORDER.map((category) => (
        <div key={category}>
          <h2>{category}</h2>
          <ul className={styles.labGrid}>
            {REGISTRY.filter((e) => e.category === category).map((e) => <Entry key={e.name} entry={e} />)}
          </ul>
        </div>
      ))}
    </section>
  );
}
