// {components.upload-dropzone} (DESIGN.md; EXPERIENCE.md → Component Patterns → Uploads): the five states idle →
// selected → uploading → uploaded → error. Types `image/jpeg, image/png, application/pdf` and at most 5 MB are
// checked here for speed; the server checks the sniffed type for truth. The bytes go straight to the signed
// upload URL the server issued (AD-SYS-8 rule 5.1); the returned `uploadKey` is what the command then names.
import { useId, useRef, useState } from 'react';
import { Osd } from '../primitives/Osd';
import { Button } from '../primitives/Button';
import styles from './patterns.module.css';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
export const MAX_BYTES = 5 * 1024 * 1024;

export interface UploadTicket { uploadKey: string; signedUrl: string; token: string }

type Stage = { kind: 'idle' } | { kind: 'selected'; file: File } | { kind: 'uploading'; file: File } | { kind: 'uploaded'; file: File; uploadKey: string } | { kind: 'error'; message: string };

/** The client-side check, in the words of microcopy-es-CO.md (InvalidDocumentFile / ComprobanteInvalidFile). */
export function checkFile(file: File): string | null {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) return 'Este archivo no es un PDF ni una imagen JPG o PNG. Sube tu archivo en uno de esos formatos.';
  if (file.size > MAX_BYTES) return `El archivo pesa ${(file.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB y el máximo es 5 MB. Sube una versión más liviana.`;
  return null;
}

export interface UploadDropzoneProps {
  label: string;
  /** Asks the server for an upload ticket (e.g. `orders.createComprobanteUpload`). */
  getTicket: () => Promise<UploadTicket>;
  /** Called with the key once the bytes are uploaded; the page then runs its command. */
  onUploaded: (uploadKey: string) => void;
  disabled?: boolean;
}

export function UploadDropzone({ label, getTicket, onUploaded, disabled = false }: UploadDropzoneProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>({ kind: 'idle' });

  const choose = (file: File | undefined) => {
    if (!file) return;
    const problem = checkFile(file);
    setStage(problem ? { kind: 'error', message: problem } : { kind: 'selected', file });
  };

  const upload = async (file: File) => {
    setStage({ kind: 'uploading', file });
    try {
      const ticket = await getTicket();
      const res = await fetch(ticket.signedUrl, { method: 'PUT', headers: { 'content-type': file.type, 'x-upload-token': ticket.token }, body: file });
      if (!res.ok) throw new Error(`upload ${res.status}`);
      setStage({ kind: 'uploaded', file, uploadKey: ticket.uploadKey });
      onUploaded(ticket.uploadKey);
    } catch {
      setStage({ kind: 'error', message: 'No pudimos subir el archivo. Revisa tu conexión y vuelve a intentarlo; si sigue fallando, el almacenamiento de archivos puede no estar disponible en este entorno.' });
    }
  };

  return (
    // Dropping a file is an enhancement for pointer users; the native file input below is the keyboard and
    // screen-reader path, so the drop target itself needs no role.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={styles.dropzone} data-stage={stage.kind}
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={(e) => { e.preventDefault(); if (!disabled) choose(e.dataTransfer.files[0]); }}>
      <label htmlFor={id} className={styles.dropLabel}>{label}</label>
      <p className={styles.meta}>PDF, JPG o PNG, máximo 5 MB.</p>
      <input ref={input} id={id} type="file" accept={ACCEPTED_TYPES.join(',')} disabled={disabled || stage.kind === 'uploading'}
        onChange={(e) => choose(e.target.files?.[0])} />
      {stage.kind === 'selected' && (
        <p>{stage.file.name} <Button variant="primary" onClick={() => void upload(stage.file)}>Subir archivo</Button></p>
      )}
      {stage.kind === 'uploading' && <p role="status"><Osd>REC ●</Osd> Subiendo {stage.file.name}…</p>}
      {stage.kind === 'uploaded' && <p role="status">Subido: {stage.file.name}. <button type="button" className={styles.linkButton} onClick={() => { setStage({ kind: 'idle' }); input.current?.click(); }}>Reemplazar</button></p>}
      {stage.kind === 'error' && <p className={styles.errorText} role="alert">{stage.message}</p>}
    </div>
  );
}
