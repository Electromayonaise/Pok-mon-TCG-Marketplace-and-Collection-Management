// /tienda/solicitud — 5.1 Application (FRONTEND_PLAN.md §8), in usted (EXPERIENCE.md → Voice and Tone): the shop's
// name, its NIT or the owner's CC, one to three documents, a public link, the city, the bank details buyers will pay
// to, and the privacy consent, never pre-checked. Documents go through `verification.createDocumentUpload` (BE-2).
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { call } from '../../api/client';
import { t } from '../../i18n/es-CO';
import { Banner } from '../../ui/patterns/Banner';
import { ErrorSummary } from '../../ui/patterns/ErrorSummary';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { UploadDropzone } from '../../ui/patterns/UploadDropzone';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Checkbox, Select } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

/** The DIAN check digit of a NIT body (ADD-§2.5), so the form can say what the full number should end in. */
export function nitCheckDigit(body: string): number {
  const weights = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
  let sum = 0;
  for (let i = 0; i < body.length; i++) sum += Number(body[body.length - 1 - i]) * weights[i]!;
  const r = sum % 11;
  return r > 1 ? 11 - r : r;
}

export default function ApplicationPage() {
  const navigate = useNavigate();
  const [businessName, setBusinessName] = useState('');
  const [idType, setIdType] = useState<'NIT' | 'CC'>('NIT');
  const [idNumber, setIdNumber] = useState('');
  const [docs, setDocs] = useState<string[]>([]);
  const [url, setUrl] = useState('https://');
  const [city, setCity] = useState('');
  const [bank, setBank] = useState('');
  const [accountType, setAccountType] = useState<'savings' | 'checking'>('savings');
  const [account, setAccount] = useState('');
  const [holder, setHolder] = useState('');
  const [consent, setConsent] = useState(false);
  const submit = useAction('verification.submit', { invalidates: ['auth', 'verification.myStatus'], success: 'Envió su solicitud. Ya puede publicar mientras la revisamos.', what: 'su solicitud' });

  const digits = idNumber.replace(/\D/g, '');
  const nitHint = idType === 'NIT' && digits.length >= 7 ? `Si su NIT es ${digits.slice(0, -1)}, el dígito de verificación es ${nitCheckDigit(digits.slice(0, -1))}.` : undefined;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!consent) return;
    const out = await submit.run({
      businessName: businessName.trim(), legalIdentity: { type: idType, number: digits }, documentUploadKeys: docs, externalPresenceUrl: url.trim(), city: city.trim(),
      paymentInstructions: { bankName: bank.trim(), accountType, accountNumber: account.replace(/\D/g, ''), holderName: holder.trim(), qrUploadKey: null },
      consentAccepted: true, consentVersion: 'privacy-v1',
    });
    if (out) navigate('/tienda/estado');
  };

  return (
    <section className={styles.narrow}>
      <PageHeading>Solicitar verificación de su tienda</PageHeading>
      <p>Con su tienda verificada, sus publicaciones muestran la insignia y los compradores pueden pagarle dentro de TEZG. Puede publicar desde que envíe la solicitud.</p>
      <p><Link to="/tienda/estado">Ver el estado de su solicitud</Link></p>
      <ErrorSummary title={submit.issues.length ? t.form.summaryUsted(submit.issues.length) : undefined} items={submit.issues.map((i) => ({ fieldId: `app-${i.field.split('.')[0]}`, message: i.issue }))} />
      <form className={styles.card} onSubmit={onSubmit} aria-label="Solicitud de verificación">
        <TextField id="app-businessName" label="Nombre de la tienda" hint="Entre 2 y 80 caracteres" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
        <Select label="Documento" value={idType} onChange={(e) => setIdType(e.target.value as typeof idType)} options={[{ value: 'NIT', label: 'NIT de la empresa' }, { value: 'CC', label: 'Cédula del dueño' }]} />
        <TextField id="app-legalIdentity" label={idType === 'NIT' ? 'NIT con dígito de verificación' : 'Número de cédula'} hint={nitHint ?? (idType === 'NIT' ? 'Solo números, sin puntos ni guion' : 'Entre 6 y 10 dígitos')} inputMode="numeric" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
        <fieldset id="app-documentUploadKeys" style={{ border: 0, padding: 0 }}>
          <legend>Documentos (entre 1 y 3)</legend>
          <p className="meta">Cámara de Comercio o RUT, y cédula del representante. PDF, JPG o PNG, máximo 5 MB cada uno.</p>
          {docs.map((key, i) => <p key={key}>Documento {i + 1} subido · <button type="button" className="button-link" onClick={() => setDocs((d) => d.filter((k) => k !== key))}>Quitar</button></p>)}
          {docs.length < 3 && (
            <UploadDropzone key={docs.length} label={`Subir documento ${docs.length + 1}`} getTicket={() => call('verification.createDocumentUpload', {})} onUploaded={(key) => setDocs((d) => [...d, key])} />
          )}
        </fieldset>
        <TextField id="app-externalPresenceUrl" label="Enlace público de la tienda" hint="Instagram, Facebook o su página; debe empezar por https://" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
        <TextField id="app-city" label="Ciudad" value={city} onChange={(e) => setCity(e.target.value)} />
        <h2>Datos para que le paguen</h2>
        <TextField id="app-paymentInstructions" label="Banco" value={bank} onChange={(e) => setBank(e.target.value)} />
        <Select label="Tipo de cuenta" value={accountType} onChange={(e) => setAccountType(e.target.value as typeof accountType)} options={[{ value: 'savings', label: 'Ahorros' }, { value: 'checking', label: 'Corriente' }]} />
        <TextField label="Número de cuenta" hint="Entre 6 y 20 dígitos" inputMode="numeric" value={account} onChange={(e) => setAccount(e.target.value)} />
        <TextField label="Titular de la cuenta" value={holder} onChange={(e) => setHolder(e.target.value)} />
        <Checkbox id="app-consent" label="Acepto el aviso de privacidad y autorizo a TEZG a revisar estos documentos para verificar la tienda (Ley 1581 de 2012)."
          checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {submit.refusal && <ExplainabilityBanner focusOnMount decision={submit.refusal} />}
        {submit.failure && <Banner focusOnMount tone="refusal"><p>{submit.failure}</p></Banner>}
        {!consent && <p className={styles.meta}>Debe aceptar el aviso de privacidad para enviar la solicitud.</p>}
        <Button type="submit" variant="primary" pending={submit.pending} pendingLabel="Enviando…">Enviar solicitud</Button>
      </form>
    </section>
  );
}
