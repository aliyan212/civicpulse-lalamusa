import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applyMetaScheme(override) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', override ?? 'light dark');
  }
}

/**
 * Accessible dark mode toggle following Modern Web Guidance:
 * - Syncs <meta name="color-scheme"> so CSS :root:has(> head > meta...) and light-dark() adapt seamlessly
 * - Two-state toggle: flips opposite of currently rendered scheme; removes stored override when matching OS
 * - Handles system matchMedia changes and cross-tab storage sync without retroactively erasing pinned overrides
 */
export function ThemeToggle() {
  const [override, setOverride] = useState(() => getStoredOverride());
  const [systemScheme, setSystemScheme] = useState(() => getSystemScheme());

  const renderedScheme = override ?? systemScheme;

  useEffect(() => {
    applyMetaScheme(override);
  }, [override]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMqChange = (e) => setSystemScheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onMqChange);

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        const next = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        setOverride(next);
        applyMetaScheme(next);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleToggle = () => {
    const target = renderedScheme === 'dark' ? 'light' : 'dark';
    const currentSys = getSystemScheme();

    if (target === currentSys) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      setOverride(null);
      applyMetaScheme(null);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target);
      } catch {}
      setOverride(target);
      applyMetaScheme(target);
    }
  };

  const nextLabel = renderedScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      className="nav-btn theme-toggle-btn"
      onClick={handleToggle}
      aria-label={nextLabel}
      title={nextLabel}
    >
      {renderedScheme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      <span className="theme-toggle-text">{renderedScheme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
