// The index of an empty section (shop desk, admin panel, developer consoles) until its phase fills it.
import { PageHeading } from '../ui/primitives/PageHeading';
import { t } from '../i18n/es-CO';
import styles from './pages.module.css';

export function SectionHomePage({ title }: { title: string }) {
  return (
    <section>
      <PageHeading>{title}</PageHeading>
      <p className={styles.meta}>{t.shell.sectionSoon}</p>
    </section>
  );
}
