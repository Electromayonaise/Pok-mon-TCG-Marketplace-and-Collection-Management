// The frame of the shop desk, the admin panel and the developer consoles: a left rail of the section's areas
// beside the content (EXPERIENCE.md → Information Architecture → D and H). LineSidebar replaces the plain
// rail in Phase 2. Each phase adds its areas to the section's `links`.
import { NavLink, Outlet } from 'react-router';
import styles from './layouts.module.css';

export interface SectionLink {
  to: string;
  label: string;
}

export function SectionLayout({ label, links, banner }: { label: string; links: SectionLink[]; banner?: string }) {
  return (
    <div className={styles.section}>
      {banner && <p className={styles.sectionBanner}>{banner}</p>}
      <div className={styles.sectionBody}>
        <nav aria-label={label} className={styles.rail}>
          <ul>
            {links.map((link) => (
              <li key={link.to}>
                <NavLink end to={link.to} className={({ isActive }) => (isActive ? styles.active : undefined)}>{link.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.sectionContent}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
