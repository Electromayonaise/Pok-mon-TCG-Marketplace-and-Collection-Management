// /registrarse — create an account (FRONTEND_PLAN.md §8 → Public). Name, email, a password of at least 10 characters
// and the privacy consent, never pre-checked (Ley 1581). Validation on submit, then live per field. On success the
// server sends a verification link; until the email is confirmed, the account can browse and collect but not buy.
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { signUp } from '../api/auth';
import { hora } from '../lib/format';
import { Background } from '../ui/fx/Background';
import { Banner } from '../ui/patterns/Banner';
import { ErrorSummary } from '../ui/patterns/ErrorSummary';
import { Button } from '../ui/primitives/Button';
import { Checkbox } from '../ui/primitives/controls';
import { PageHeading } from '../ui/primitives/PageHeading';
import { TextField } from '../ui/primitives/TextField';
import styles from '../ui/patterns/page.module.css';

const schema = z.object({
  name: z.string().trim().min(2, 'Escribe tu nombre (al menos 2 letras).').max(40, 'Tu nombre puede tener hasta 40 caracteres.'),
  email: z.string().trim().email('Escribe un correo válido, como nombre@correo.com.'),
  password: z.string().min(10, 'La contraseña debe tener al menos 10 caracteres.'),
  consent: z.literal(true, { error: 'Para crear tu cuenta debes aceptar el aviso de privacidad.' }),
});
type Values = { name: string; email: string; password: string; consent: boolean };

export default function SignUpPage() {
  const [result, setResult] = useState<{ tone: 'done' | 'refusal'; text: string } | null>(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitted, isSubmitting }, getValues } = useForm<Values>({
    resolver: zodResolver(schema) as never,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: { name: '', email: '', password: '', consent: false },
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setResult(null);
    try {
      const r = await signUp({ name: name.trim(), email: email.trim(), password });
      if (r.ok) setResult({ tone: 'done', text: `Te enviamos un enlace a ${email.trim()} para confirmar tu correo. Mientras tanto ya puedes explorar y armar tu colección.` });
      else if (r.reason === 'exists') setResult({ tone: 'refusal', text: 'Ya existe una cuenta con ese correo. Ingresa con tu contraseña.' });
      else if (r.reason === 'throttled') setResult({ tone: 'refusal', text: `Hubo demasiados registros seguidos desde tu conexión. Podrás intentarlo de nuevo${r.retryAt ? ` a las ${hora(r.retryAt)}` : ' en unos minutos'}.` });
      else if (r.reason === 'invalid') r.issues.forEach((i) => setError(i.field === 'consentAccepted' ? 'consent' : (i.field as keyof Values), { message: i.issue }));
      else setResult({ tone: 'refusal', text: 'No pudimos crear tu cuenta porque el envío de correos no está disponible en este momento. Vuelve a intentarlo más tarde.' });
    } catch {
      setResult({ tone: 'refusal', text: 'No sabemos si se creó tu cuenta porque se perdió la conexión. Revisa tu correo o vuelve a intentarlo.' });
    }
  });

  const summary = isSubmitted
    ? (['name', 'email', 'password', 'consent'] as const).flatMap((f) => (errors[f]?.message ? [{ fieldId: `signup-${f}`, message: errors[f]!.message! }] : []))
    : [];

  return (
    <section className={styles.hero}>
      <Background name={document.documentElement.dataset.theme === 'crt' ? 'GradientASCII' : 'ShapeGrid'} />
      <div className={styles.narrow} style={{ margin: '0 auto' }}>
        <PageHeading>Crear cuenta</PageHeading>
        <p>¿Ya tienes cuenta? <Link to="/ingresar">Ingresa</Link>.</p>
        <ErrorSummary items={summary} />
        {result ? (
          <Banner tone={result.tone}><p>{result.text}</p></Banner>
        ) : null}
        {result?.tone !== 'done' && (
          <form className={styles.card} onSubmit={onSubmit} noValidate aria-label="Crear cuenta">
            <TextField id="signup-name" label="Tu nombre" hint="Así te verán otros coleccionistas." autoComplete="name" error={errors.name?.message} {...register('name')} />
            <TextField id="signup-email" label="Correo electrónico" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
            <TextField id="signup-password" label="Contraseña" type="password" hint="Mínimo 10 caracteres." autoComplete="new-password" error={errors.password?.message} {...register('password')} />
            <Checkbox id="signup-consent" label={<>Acepto el aviso de privacidad de TEZG y el tratamiento de mis datos según la Ley 1581 de 2012.</>} error={errors.consent?.message} {...register('consent')} />
            <Button type="submit" variant="primary" pending={isSubmitting} pendingLabel="Creando cuenta…">Crear cuenta</Button>
          </form>
        )}
        {result?.tone === 'done' && <p className={styles.meta}>¿No llegó? Revisa la carpeta de spam. El correo es {getValues('email')}.</p>}
      </div>
    </section>
  );
}
