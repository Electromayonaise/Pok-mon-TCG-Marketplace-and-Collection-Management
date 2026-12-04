// /verificar-correo — the link in the verification email (FRONTEND_PLAN.md §8 → Public). With `?token=` it confirms
// the email once; Better Auth's own redirect lands here with `?listo=1` after a successful confirmation.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { verifyEmail } from '../api/auth';
import { SESSION_KEY } from '../api/session';
import { Banner } from '../ui/patterns/Banner';
import { DelayedLoader } from '../ui/patterns/DelayedLoader';
import { PageHeading } from '../ui/primitives/PageHeading';
import styles from '../ui/patterns/page.module.css';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const client = useQueryClient();
  const check = useQuery({
    queryKey: ['auth', 'verify-email', token],
    queryFn: async () => {
      const ok = await verifyEmail(token!);
      if (ok) await client.invalidateQueries({ queryKey: SESSION_KEY });
      return ok;
    },
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });
  const done = params.get('listo') === '1' || check.data === true;
  return (
    <section className={styles.narrow}>
      <PageHeading>Confirmar correo</PageHeading>
      {token && check.isPending ? <DelayedLoader label="Confirmando tu correo…" /> : done ? (
        <Banner tone="done" action={<Link className="button-link primary" to="/catalogo">Explorar el catálogo</Link>}>
          <p>Tu correo está confirmado. Ya puedes comprar, ofertar y escribir a vendedores.</p>
        </Banner>
      ) : (
        <Banner tone="refusal" action={<Link className="button-link" to="/cuenta">Ir a mi cuenta</Link>}>
          <p>Este enlace ya no sirve: venció o ya se usó. Ingresa a tu cuenta para recibir uno nuevo.</p>
        </Banner>
      )}
    </section>
  );
}
