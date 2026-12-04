// The look switch in the header (THEMES.md §1): style, mode (Classic only) and effects. Native radios in a
// native disclosure, so it works by keyboard and screen reader with no script beyond the change handler.
import { useTheme } from '../../theme/ThemeProvider';
import { t } from '../../i18n/es-CO';
import styles from './layouts.module.css';

export function LookSwitch() {
  const { look, stored, choose } = useTheme();
  const modeChoice = stored.mode ?? 'system';
  return (
    <details className={styles.lookSwitch}>
      <summary>{t.look.label}</summary>
      <div className={styles.lookPanel}>
        <fieldset>
          <legend>{t.look.theme}</legend>
          <Radio name="look-theme" value="classic" label={t.look.classic} checked={look.theme === 'classic'} onSelect={() => choose({ theme: 'classic' })} />
          <Radio name="look-theme" value="crt" label={t.look.crt} checked={look.theme === 'crt'} onSelect={() => choose({ theme: 'crt' })} />
        </fieldset>
        {look.theme === 'classic' && (
          <fieldset>
            <legend>{t.look.mode}</legend>
            <Radio name="look-mode" value="system" label={t.look.system} checked={modeChoice === 'system'} onSelect={() => choose({ followDevice: true })} />
            <Radio name="look-mode" value="light" label={t.look.light} checked={modeChoice === 'light'} onSelect={() => choose({ mode: 'light' })} />
            <Radio name="look-mode" value="dark" label={t.look.dark} checked={modeChoice === 'dark'} onSelect={() => choose({ mode: 'dark' })} />
          </fieldset>
        )}
        <fieldset>
          <legend>{t.look.effects}</legend>
          <Radio name="look-effects" value="full" label={t.look.effectsFull} checked={look.effects === 'full'} onSelect={() => choose({ effects: 'full' })} />
          <Radio name="look-effects" value="reduced" label={t.look.effectsReduced} checked={look.effects === 'reduced'} onSelect={() => choose({ effects: 'reduced' })} />
          <Radio name="look-effects" value="off" label={t.look.effectsOff} checked={look.effects === 'off'} onSelect={() => choose({ effects: 'off' })} />
        </fieldset>
      </div>
    </details>
  );
}

function Radio({ name, value, label, checked, onSelect }: { name: string; value: string; label: string; checked: boolean; onSelect: () => void }) {
  return (
    <label className={styles.radio}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} />
      {label}
    </label>
  );
}
