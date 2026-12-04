// /cuenta — the Cuenta root (EXPERIENCE.md → Information Architecture): who is signed in, and the way into selling
// for each role. The look and effects live in the header switch; this page repeats where to find them.
import { Link } from 'react-router';
import { useViewer } from '../api/session';
import { t } from '../i18n/es-CO';
import { Facts, StateIndicator } from '../ui/patterns/basics';
import { PageHeading } from '../ui/primitives/PageHeading';
import styles from '../ui/patterns/page.module.css';

const VERIFICATION: Record<string, string> = { Pending: 'Solicitud en revisión', Approved: 'Tienda verificada', Rejected: 'Solicitud rechazada', none: '' };

export default function AccountPage() {
  const { data: viewer } = useViewer();
  if (!viewer) return null; // RequireSession renders this page only with a viewer
  return (
    <section className={styles.narrow}>
      <PageHeading>{t.account.title}</PageHeading>
      <p>{t.account.greeting(viewer.displayName)}</p>
      <Facts items={[
        { label: t.account.email, value: <>{viewer.email} · <StateIndicator state={viewer.emailVerified ? 'confirmed' : 'pending'}>{viewer.emailVerified ? t.account.emailVerified : t.account.emailUnverified}</StateIndicator></> },
        { label: 'Tipo de cuenta', value: viewer.isAdmin ? 'Administrador' : viewer.sellerKind === 'business' ? 'Tienda' : viewer.sellerKind === 'individual' ? 'Vendedor individual' : 'Coleccionista' },
        ...(viewer.verification !== 'none' ? [{ label: 'Verificación', value: VERIFICATION[viewer.verification] ?? viewer.verification }] : []),
      ]} />
      {!viewer.emailVerified && <p className={styles.meta}>{t.account.emailUnverifiedHint}</p>}

      <h2>Vender</h2>
      {viewer.sellerKind === 'business' ? (
        <div className={styles.actions}>
          <Link className="button-link primary" to="/tienda/pedidos">Ir a Mi tienda</Link>
          <Link className="button-link" to="/vender/nueva">Nueva publicación</Link>
          <Link className="button-link" to="/tienda/estado">Estado de la solicitud</Link>
        </div>
      ) : viewer.sellerKind === 'individual' ? (
        <div className={styles.actions}>
          <Link className="button-link primary" to="/vender/nueva">Nueva publicación</Link>
          <Link className="button-link" to="/vender/publicaciones">Mis publicaciones</Link>
        </div>
      ) : (
        <>
          <p>Puedes vender como persona (acuerdas la entrega con quien te compra) o como tienda (vendes dentro de TEZG). Una cuenta solo puede ser una de las dos.</p>
          <div className={styles.actions}>
            <Link className="button-link primary" to="/vender/perfil">Vender como persona</Link>
            <Link className="button-link" to="/tienda/solicitud">Registrar mi tienda</Link>
          </div>
        </>
      )}
      {viewer.sellerKind !== null && <p><Link to={`/perfil/${viewer.userId}`}>Ver mi perfil público y mis reseñas</Link></p>}
      {viewer.isAdmin && <p><Link className="button-link" to="/admin/solicitudes">Ir a Administración</Link></p>}
      <p className={styles.meta}>El estilo (Clásico o CRT/VHS), el modo claro u oscuro y los efectos se cambian en «Apariencia», arriba.</p>
    </section>
  );
}
