// The camera of scan to list: the rear camera with the page's grid drawn over it, so the seller lines the pockets up,
// and a shutter that takes a JPEG. Where the browser offers no camera (an insecure origin, a desktop without one, a
// refused permission) the seller picks or takes a photo through the file input instead; on a phone that input opens
// the camera app (`capture="environment"`).
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Banner } from '../../ui/patterns/Banner';
import { Button } from '../../ui/primitives/Button';
import { checkPhoto, type Grid } from './scan';
import styles from './scan.module.css';

/** Whether this browser can open a camera from a page (a secure origin with media devices). */
const hasCameraApi = () => typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function';

type CameraState = { kind: 'starting' } | { kind: 'live' } | { kind: 'unavailable'; reason: string };

function reasonFor(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') return 'No diste permiso para usar la cámara. Puedes darlo en la configuración del navegador o subir una foto.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No encontramos una cámara en este dispositivo. Sube una foto de la página.';
  if (name === 'NotReadableError') return 'Otra aplicación está usando la cámara. Ciérrala o sube una foto.';
  return 'La cámara no está disponible en este navegador. Sube una foto de la página.';
}

export function CameraCapture({ grid, onPhoto, disabled = false }: { grid: Grid; onPhoto: (photo: Blob) => void; disabled?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const fileId = useId();
  const [camera, setCamera] = useState<CameraState>(() =>
    hasCameraApi() ? { kind: 'starting' } : { kind: 'unavailable', reason: reasonFor(null) });
  const [fileProblem, setFileProblem] = useState<string | null>(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    if (!hasCameraApi()) return undefined;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false })
      .then((media) => {
        if (cancelled) { media.getTracks().forEach((track) => track.stop()); return; }
        stream.current = media;
        if (video.current) {
          video.current.srcObject = media;
          void video.current.play().catch(() => {});
        }
        setCamera({ kind: 'live' });
      })
      .catch((error: unknown) => { if (!cancelled) setCamera({ kind: 'unavailable', reason: reasonFor(error) }); });
    return () => { cancelled = true; stop(); };
  }, [stop]);

  const shoot = () => {
    const el = video.current;
    if (!el || el.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext('2d')?.drawImage(el, 0, 0);
    canvas.toBlob((blob) => { if (blob) { stop(); onPhoto(blob); } }, 'image/jpeg', 0.9);
  };

  const pick = (file: File | undefined) => {
    if (!file) return;
    const problem = checkPhoto(file);
    setFileProblem(problem);
    if (!problem) { stop(); onPhoto(file); }
  };

  const cells = Array.from({ length: grid.rows * grid.cols }, (_, i) => i);
  return (
    <div className={styles.camera}>
      {camera.kind !== 'unavailable' && (
        <div className={styles.viewfinder}>
          {/* The live preview has no audio and no captions to offer; the shutter below is the control. */}
          <video ref={video} className={styles.video} playsInline muted aria-label="Vista de la cámara" />
          <div className={styles.gridOverlay} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${grid.cols}, 1fr)`, gridTemplateRows: `repeat(${grid.rows}, 1fr)` }}>
            {cells.map((i) => <span key={i} />)}
          </div>
          {camera.kind === 'starting' && <p className={styles.cameraNote} role="status">Abriendo la cámara…</p>}
        </div>
      )}
      {camera.kind === 'unavailable' && <Banner tone="notice"><p>{camera.reason}</p></Banner>}
      <div className={styles.cameraActions}>
        {camera.kind === 'live' && !disabled && <Button variant="primary" onClick={shoot}>Tomar foto</Button>}
        <label htmlFor={fileId} className={styles.fileLabel}>{camera.kind === 'live' ? 'O sube una foto' : 'Tomar o subir una foto'}</label>
        <input id={fileId} type="file" accept="image/jpeg,image/png" capture="environment" disabled={disabled} onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {fileProblem && <p className={styles.problem} role="alert">{fileProblem}</p>}
      <p className={styles.hint}>Pon la página sobre una superficie plana, con buena luz y sin reflejos, y encaja cada carta en un recuadro.</p>
    </div>
  );
}
