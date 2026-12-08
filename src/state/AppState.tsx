import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getApiBase } from '../api/http';

export type ToastTone = 'ink' | 'lime' | 'coral' | 'purple';
export type Theme = 'light' | 'dark';
interface Toast {
  id: number;
  text: string;
  tone: ToastTone;
}

interface AppState {
  compare: string[];
  toggleCompare: (id: string) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  toasts: Toast[];
  toast: (text: string, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
  apiBase: string | null;
  preview: boolean;
  connectionOpen: boolean;
  setConnectionOpen: (v: boolean) => void;
  dataVersion: number;
  /* features */
  theme: Theme;
  toggleTheme: () => void;
  saved: string[];
  toggleSaved: (id: string) => boolean;
  recent: string[];
  addRecent: (id: string) => void;
  clearRecent: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);
const LS_COMPARE = 'ec.compare';
const LS_SAVED = 'ec.saved';
const LS_RECENT = 'ec.recent';
const LS_THEME = 'ec.theme';

function readList(key: string, max = 100): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, max) : [];
  } catch {
    return [];
  }
}
function writeList(key: string, v: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable — feature still works for this visit */
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [compare, setCompare] = useState<string[]>(() => readList(LS_COMPARE, 2));
  const [saved, setSaved] = useState<string[]>(() => readList(LS_SAVED));
  const [recent, setRecent] = useState<string[]>(() => readList(LS_RECENT, 12));
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [apiBase, setApiBaseState] = useState<string | null>(getApiBase);
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const seq = useRef(0);

  useEffect(() => writeList(LS_COMPARE, compare), [compare]);
  useEffect(() => writeList(LS_SAVED, saved), [saved]);
  useEffect(() => writeList(LS_RECENT, recent), [recent]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#11160f' : '#f3efe6');
    try {
      localStorage.setItem(LS_THEME, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const onConn = () => {
      setApiBaseState(getApiBase());
      setDataVersion((v) => v + 1);
    };
    const onData = () => setDataVersion((v) => v + 1);
    window.addEventListener('ec:connection-changed', onConn);
    window.addEventListener('ec:data-changed', onData);
    return () => {
      window.removeEventListener('ec:connection-changed', onConn);
      window.removeEventListener('ec:data-changed', onData);
    };
  }, []);

  /* Ctrl/⌘+K or "/" opens quick search anywhere (not while typing in a field). */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el?.closest?.('input, textarea, select, [contenteditable="true"]');
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (text: string, tone: ToastTone = 'ink') => {
      const id = ++seq.current;
      setToasts((t) => [...t.slice(-2), { id, text, tone }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  const toggleCompare = useCallback((id: string) => {
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-2)));
  }, []);
  const removeCompare = useCallback((id: string) => setCompare((c) => c.filter((x) => x !== id)), []);
  const clearCompare = useCallback(() => setCompare([]), []);

  const savedRef = useRef(saved);
  savedRef.current = saved;
  const toggleSaved = useCallback((id: string) => {
    const nowSaved = !savedRef.current.includes(id);
    setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [id, ...s]));
    return nowSaved;
  }, []);
  const addRecent = useCallback((id: string) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 12)), []);
  const clearRecent = useCallback(() => setRecent([]), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const value = useMemo<AppState>(
    () => ({
      compare,
      toggleCompare,
      removeCompare,
      clearCompare,
      toasts,
      toast,
      dismiss,
      apiBase,
      preview: apiBase === null,
      connectionOpen,
      setConnectionOpen,
      dataVersion,
      theme,
      toggleTheme,
      saved,
      toggleSaved,
      recent,
      addRecent,
      clearRecent,
      paletteOpen,
      setPaletteOpen,
    }),
    [compare, toggleCompare, removeCompare, clearCompare, toasts, toast, dismiss, apiBase, connectionOpen, dataVersion, theme, toggleTheme, saved, toggleSaved, recent, addRecent, clearRecent, paletteOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppStateProvider');
  return v;
}

/** Small async helper that re-runs when deps or global data change. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const { dataVersion } = useApp();
  const [state, setState] = useState<{ data: T | null; error: unknown; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, dataVersion, nonce]);
  return { ...state, reload: () => setNonce((n) => n + 1) };
}
