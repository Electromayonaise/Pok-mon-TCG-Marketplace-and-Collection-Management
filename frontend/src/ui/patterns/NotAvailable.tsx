// "No disponible" (EXPERIENCE.md → Navigation & resilience): a missing route, a resource the caller may not see,
// or an admin area opened by anyone else. One page for all, so it never tells "does not exist" from "not yours".
// In CRT/VHS it is the VCR's blue screen with "SIN SEÑAL" beside the Spanish heading.
import { Link } from 'react-router';
import { t } from '../../i18n/es-CO';
import { Osd } from '../primitives/Osd';
import { PageHeading } from '../primitives/PageHeading';
import styles from './patterns.module.css';

export function NotAvailable({ message = t.notAvailable.page, back }: { message?: string; back?: { to: string; label: string } }) {
  return (
    <section className={styles.notAvailable}>
      <Osd>SIN SEÑAL</Osd>
      <PageHeading>{t.notAvailable.title}</PageHeading>
      <p>{message}</p>
      <p><Link to={back?.to ?? '/'}>{back?.label ?? t.notAvailable.home}</Link></p>
    </section>
  );
}
