// A card's picture. Classic shows the image; CRT/VHS shows it as ASCII with a "Ver imagen original" control
// (THEMES.md §4). External images load lazily and with no referrer (FRONTEND_PLAN.md §10 → Security). A card
// with no image, or one that fails, shows a framed placeholder with its name, so nothing shifts.
import { useCallback, useState } from 'react';
import { useTheme } from '../../theme/ThemeProvider';
import { AsciiArt } from '../ascii/AsciiArt';
import styles from './patterns.module.css';

export interface CardArtProps {
  src: string | null;
  /** The accessible name: "Charizard ex, 151 #006". */
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CardArt({ src, alt, size = 'md' }: CardArtProps) {
  const { look } = useTheme();
  const [broken, setBroken] = useState(false);
  const [original, setOriginal] = useState(false);
  const [asciiUnavailable, setAsciiUnavailable] = useState(false);
  const onUnavailable = useCallback(() => setAsciiUnavailable(true), []);

  if (!src || broken) {
    return <div className={styles.cardArt} data-size={size} role="img" aria-label={alt}><span className={styles.cardPlaceholder}>{alt}</span></div>;
  }
  const ascii = look.theme === 'crt' && !original && !asciiUnavailable && look.effects !== 'off';
  return (
    <figure className={styles.cardArt} data-size={size}>
      {ascii ? (
        <div role="img" aria-label={alt} className={styles.asciiFrame}><AsciiArt src={src} columns={size === 'lg' ? 56 : 36} onUnavailable={onUnavailable} /></div>
      ) : (
        <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)}
          className={look.theme === 'crt' && look.effects !== 'off' ? styles.phosphor : undefined} />
      )}
      {look.theme === 'crt' && size !== 'sm' && (
        <button type="button" className={styles.artToggle} onClick={() => setOriginal((o) => !o)}>
          {original ? 'Ver en ASCII' : 'Ver imagen original'}
        </button>
      )}
    </figure>
  );
}
