import './styles.css';
import Alpine from 'alpinejs';
import {
  carnaticRagaById,
  carnaticRagaName,
  hindustaniRagaById,
  talaName,
} from './data';
import { t } from './i18n';
import { createInfoStore } from './info';
import { search } from './search';
import type { Lang, ScriptMode } from './types';

const up = window.up;

function lang(): Lang {
  return document.documentElement.lang === 'te' ? 'te' : 'en';
}

function baseUrl(): string {
  return document.documentElement.dataset.base ?? '';
}

function appUrl(path: string): string {
  return `${baseUrl()}${path}`;
}

function pageUrl(path: string): string {
  return `${baseUrl()}${lang() === 'te' ? '/te' : ''}${path}`;
}

const THEME_KEY = 'annamayya.theme';
const SCRIPT_KEY = 'annamayya.script';
const SIZE_KEY = 'annamayya.readerSize';
const PERFORM_SCRIPT_KEY = 'annamayya.performScript';
const PERFORM_FONT_KEY = 'annamayya.performFont';

let wakeLock: WakeLockSentinel | null = null;

interface UiStore {
  navOpen: boolean;
  init: () => void;
  toggleNav: () => void;
  closeNav: () => void;
  focusSearch: () => void;
  toggleTheme: () => void;
  syncSearch: () => void;
}

interface FiltersStore {
  raga: string;
  tala: string;
  tag: string;
  countLabel: string;
  visibleCount: number;
  rows: HTMLElement[];
  init: () => void;
  set: (kind: 'raga' | 'tala' | 'tag', value: string) => void;
  clear: () => void;
  apply: (updateUrl?: boolean) => void;
  match: (element: HTMLElement) => boolean;
}

interface SongSettingData {
  ragaId: string;
  ragaName: string;
  talaId: string;
  talaName: string;
  tunedBy: string;
}

interface ReaderPage {
  scriptMode: ScriptMode;
  fontStep: number;
  settings: SongSettingData[];
  settingIndex: number;
  ragaId: string;
  ragaName: string;
  talaId: string;
  talaName: string;
  readonly showTelugu: boolean;
  readonly showLatin: boolean;
  init: () => void;
  applySetting: (index: number) => void;
  openRaga: () => void;
  openTala: () => void;
  setScript: (mode: ScriptMode) => void;
  incFont: () => void;
  decFont: () => void;
  print: () => void;
  openPerform: () => void;
}

interface SearchHitView {
  id: string;
  href: string;
  titlePrimary: string;
  titleSecondary: string;
  meta: string;
  snippetHtml: string;
}

interface RagaHitView {
  kind: 'carnatic' | 'hindustani';
  id: string;
  name: string;
  meta: string;
}

interface SearchPage {
  q: string;
  hits: SearchHitView[];
  ragas: RagaHitView[];
  countLabel: string;
  emptyLabel: string;
  hasQuery: boolean;
  handler: (() => void) | null;
  init: () => void;
  destroy: () => void;
  refresh: () => void;
  openRaga: (kind: 'carnatic' | 'hindustani', id: string) => void;
}

interface PerformSongData {
  titleTe: string;
  titleLatin: string;
  raga: string;
  tala: string;
  settings: SongSettingData[];
  verses: Array<{ label: string; te: string[]; latin: string[] }>;
}

interface PerformVerse {
  label: string;
  teLines: string[];
  latinLines: string[];
}

interface PerformStore {
  open: boolean;
  titleTe: string;
  titleLatin: string;
  subtitle: string;
  verses: PerformVerse[];
  fontSize: number;
  scriptMode: ScriptMode;
  scriptLabel: string;
  printLabel: string;
  data: PerformSongData | null;
  openFromPage: (settingIndex?: number) => void;
  close: () => void;
  incFont: () => void;
  decFont: () => void;
  toggleScript: () => void;
  print: () => void;
}

function createUiStore(): UiStore {
  return {
    navOpen: false,
    init: () => {
      up.on('up:location:changed', () => {
        const ui = Alpine.store('ui') as unknown as UiStore;
        ui.navOpen = false;
        ui.syncSearch();
        const filters = Alpine.store('filters') as unknown as FiltersStore;
        if (document.querySelector('.list-page')) filters.init();
        window.dispatchEvent(new Event('app:url'));
      });
      up.on('up:fragment:inserted', () => {
        window.dispatchEvent(new Event('app:url'));
      });
      (Alpine.store('ui') as unknown as UiStore).syncSearch();
    },
    toggleNav: () => {
      const ui = Alpine.store('ui') as unknown as UiStore;
      ui.navOpen = !ui.navOpen;
    },
    closeNav: () => {
      (Alpine.store('ui') as unknown as UiStore).navOpen = false;
    },
    focusSearch: () => {
      const input = document.querySelector<HTMLInputElement>('#search');
      input?.focus();
      input?.select();
    },
    toggleTheme: () => {
      const root = document.documentElement;
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      localStorage.setItem(THEME_KEY, next);
    },
    syncSearch: () => {
      const input = document.querySelector<HTMLInputElement>('#search');
      if (!input || document.activeElement === input) return;
      input.value = new URL(location.href).searchParams.get('q') ?? '';
    },
  };
}

function createFiltersStore(): FiltersStore {
  return {
    raga: '',
    tala: '',
    tag: '',
    countLabel: '',
    visibleCount: 0,
    rows: [],
    init: () => {
      const filters = Alpine.store('filters') as unknown as FiltersStore;
      const params = new URL(location.href).searchParams;
      filters.raga = params.get('raga') ?? '';
      filters.tala = params.get('tala') ?? '';
      filters.tag = params.get('tag') ?? '';
      filters.rows = [...document.querySelectorAll<HTMLElement>('.song-row')];
      filters.apply(false);
    },
    set: (kind, value) => {
      const filters = Alpine.store('filters') as unknown as FiltersStore;
      filters[kind] = value;
      filters.apply();
    },
    clear: () => {
      const filters = Alpine.store('filters') as unknown as FiltersStore;
      filters.raga = '';
      filters.tala = '';
      filters.tag = '';
      filters.apply();
    },
    apply: (updateUrl = true) => {
      const filters = Alpine.store('filters') as unknown as FiltersStore;
      if (updateUrl) {
        const url = new URL(location.href);
        for (const key of ['raga', 'tala', 'tag'] as const) {
          if (filters[key]) url.searchParams.set(key, filters[key]);
          else url.searchParams.delete(key);
        }
        history.replaceState(null, '', url);
      }
      const count = filters.rows.filter((row) => filters.match(row)).length;
      filters.visibleCount = count;
      filters.countLabel = t(lang(), 'list.count', { n: count });
    },
    match: (element) => {
      const filters = Alpine.store('filters') as unknown as FiltersStore;
      const tags = (element.dataset.tags ?? '').split(' ').filter(Boolean);
      const ragas = (element.dataset.raga ?? '').split(' ').filter(Boolean);
      const talas = (element.dataset.tala ?? '').split(' ').filter(Boolean);
      return (
        (!filters.raga || ragas.includes(filters.raga)) &&
        (!filters.tala || talas.includes(filters.tala)) &&
        (!filters.tag || tags.includes(filters.tag))
      );
    },
  };
}

function storedScript(): ScriptMode {
  const value = localStorage.getItem(SCRIPT_KEY);
  return value === 'telugu' || value === 'latin' || value === 'both' ? value : 'both';
}

function storedSize(): number {
  const value = Number(localStorage.getItem(SIZE_KEY));
  return Number.isInteger(value) && value >= 0 && value <= 4 ? value : 1;
}

function createReaderPage(): ReaderPage {
  return {
    scriptMode: storedScript(),
    fontStep: storedSize(),
    settings: [],
    settingIndex: 0,
    ragaId: '',
    ragaName: '',
    talaId: '',
    talaName: '',
    get showTelugu() {
      return this.scriptMode !== 'latin';
    },
    get showLatin() {
      return this.scriptMode !== 'telugu';
    },
    init() {
      const script = document.querySelector<HTMLScriptElement>('#song-data');
      if (!script?.textContent) return;
      try {
        const data = JSON.parse(script.textContent) as PerformSongData;
        this.settings = data.settings ?? [];
        this.applySetting(0);
      } catch {
        /* Keep the server-rendered header if the data block is unreadable. */
      }
    },
    applySetting(index) {
      const setting = this.settings[index];
      if (!setting) return;
      this.settingIndex = index;
      this.ragaId = setting.ragaId;
      this.ragaName = setting.ragaName;
      this.talaId = setting.talaId;
      this.talaName = setting.talaName;
    },
    openRaga() {
      (Alpine.store('info') as unknown as ReturnType<typeof createInfoStore>).openCarnatic(this.ragaId);
    },
    openTala() {
      (Alpine.store('info') as unknown as ReturnType<typeof createInfoStore>).openTala(this.talaId);
    },
    setScript(mode) {
      this.scriptMode = mode;
      localStorage.setItem(SCRIPT_KEY, mode);
    },
    incFont() {
      this.fontStep = Math.min(4, this.fontStep + 1);
      localStorage.setItem(SIZE_KEY, String(this.fontStep));
    },
    decFont() {
      this.fontStep = Math.max(0, this.fontStep - 1);
      localStorage.setItem(SIZE_KEY, String(this.fontStep));
    },
    print() {
      window.print();
    },
    openPerform() {
      (Alpine.store('perform') as unknown as PerformStore).openFromPage(this.settingIndex);
    },
  };
}

function createSearchPage(): SearchPage {
  return {
    q: '',
    hits: [],
    ragas: [],
    countLabel: '',
    emptyLabel: '',
    hasQuery: false,
    handler: null,
    init() {
      this.refresh();
      this.handler = () => this.refresh();
      window.addEventListener('app:url', this.handler);
      requestAnimationFrame(() => this.refresh());
    },
    destroy() {
      if (this.handler) window.removeEventListener('app:url', this.handler);
    },
    refresh() {
      const currentLang = lang();
      const q = new URL(location.href).searchParams.get('q') ?? '';
      this.q = q;
      this.hasQuery = Boolean(q.trim());
      this.countLabel = t(currentLang, 'search.results', { n: 0 });
      this.emptyLabel = '';
      if (!this.hasQuery) {
        this.hits = [];
        this.ragas = [];
        return;
      }
      const results = search(q);
      this.hits = results.keerthanas.map((hit) => {
        const primary = hit.item.settings[0];
        return {
          id: hit.item.id,
          href: pageUrl(`/k/${encodeURIComponent(hit.item.id)}/`),
          titlePrimary: currentLang === 'te' ? hit.item.titleTe : hit.item.titleLatin,
          titleSecondary: currentLang === 'te' ? hit.item.titleLatin : hit.item.titleTe,
          meta: primary
            ? `${carnaticRagaName(primary.ragaId, currentLang)} · ${talaName(primary.talaId, currentLang)}`
            : '',
          snippetHtml: hit.snippetHtml,
        };
      });
      this.ragas = results.ragas.map((raga) => {
        const carnatic = carnaticRagaById.get(raga.id);
        const hindustani = hindustaniRagaById.get(raga.id);
        return {
          kind: raga.kind,
          id: raga.id,
          name:
            currentLang === 'te'
              ? (carnatic?.nameTe ?? hindustani?.nameTe ?? raga.name)
              : raga.name,
          meta:
            raga.kind === 'carnatic'
              ? currentLang === 'te'
                ? 'కర్ణాటక రాగం'
                : 'Carnatic raga'
              : currentLang === 'te'
                ? 'హిందుస్తానీ రాగం'
                : 'Hindustani raga',
        };
      });
      this.countLabel = t(currentLang, 'search.results', {
        n: this.hits.length + this.ragas.length,
      });
      this.emptyLabel = t(currentLang, 'search.none', { q });
    },
    openRaga(kind, id) {
      (Alpine.store('info') as unknown as ReturnType<typeof createInfoStore>).open(kind, id);
    },
  };
}

function performScript(): ScriptMode {
  const value = localStorage.getItem(PERFORM_SCRIPT_KEY);
  return value === 'telugu' || value === 'latin' || value === 'both' ? value : 'both';
}

function performFont(): number {
  const value = Number(localStorage.getItem(PERFORM_FONT_KEY));
  return Number.isFinite(value) ? Math.min(52, Math.max(22, value)) : 32;
}

function createPerformStore(): PerformStore {
  return {
    open: false,
    titleTe: '',
    titleLatin: '',
    subtitle: '',
    verses: [],
    fontSize: performFont(),
    scriptMode: performScript(),
    scriptLabel: t(lang(), 'perform.script'),
    printLabel: t(lang(), 'perform.print'),
    data: null,
    openFromPage: (settingIndex = 0) => {
      const perform = Alpine.store('perform') as unknown as PerformStore;
      const script = document.querySelector<HTMLScriptElement>('#song-data');
      if (!script?.textContent) return;
      try {
        perform.data = JSON.parse(script.textContent) as PerformSongData;
      } catch {
        return;
      }
      const data = perform.data;
      const setting = data.settings?.[settingIndex] ?? data.settings?.[0];
      perform.titleTe = data.titleTe;
      perform.titleLatin = data.titleLatin;
      perform.subtitle = setting
        ? `${setting.ragaName} · ${setting.talaName}`
        : `${data.raga} · ${data.tala}`;
      perform.fontSize = performFont();
      perform.scriptMode = performScript();
      perform.scriptLabel = t(lang(), 'perform.script');
      perform.printLabel = t(lang(), 'perform.print');
      perform.verses = data.verses.map((verse) => ({
        label: verse.label,
        teLines: perform.scriptMode === 'latin' ? [] : verse.te,
        latinLines: perform.scriptMode === 'telugu' ? [] : verse.latin,
      }));
      perform.open = true;
      document.body.classList.add('performing');
      const layer = document.querySelector<HTMLElement>('#performLayer');
      layer?.requestFullscreen?.().catch(() => {
        /* The overlay already fills the viewport. */
      });
      void navigator.wakeLock
        ?.request('screen')
        .then((lock) => {
          wakeLock = lock;
        })
        .catch(() => {
          wakeLock = null;
        });
      layer?.focus();
    },
    close: () => {
      const perform = Alpine.store('perform') as unknown as PerformStore;
      perform.open = false;
      document.body.classList.remove('performing');
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      void wakeLock?.release().catch(() => {});
      wakeLock = null;
    },
    incFont: () => {
      const perform = Alpine.store('perform') as unknown as PerformStore;
      perform.fontSize = Math.min(52, perform.fontSize + 2);
      localStorage.setItem(PERFORM_FONT_KEY, String(perform.fontSize));
    },
    decFont: () => {
      const perform = Alpine.store('perform') as unknown as PerformStore;
      perform.fontSize = Math.max(22, perform.fontSize - 2);
      localStorage.setItem(PERFORM_FONT_KEY, String(perform.fontSize));
    },
    toggleScript: () => {
      const perform = Alpine.store('perform') as unknown as PerformStore;
      const next: ScriptMode =
        perform.scriptMode === 'both' ? 'telugu' : perform.scriptMode === 'telugu' ? 'latin' : 'both';
      perform.scriptMode = next;
      localStorage.setItem(PERFORM_SCRIPT_KEY, next);
      if (perform.data) {
        perform.verses = perform.data.verses.map((verse) => ({
          label: verse.label,
          teLines: next === 'latin' ? [] : verse.te,
          latinLines: next === 'telugu' ? [] : verse.latin,
        }));
      }
    },
    print: () => window.print(),
  };
}

function focusSearch(): void {
  const input = document.querySelector<HTMLInputElement>('#search');
  input?.focus();
  input?.select();
}

function bootstrap(): void {
  up.link.config.followSelectors.push(
    'a[href]:not([target]):not([href^="http"]):not([href^="mailto"]):not([href^="tel"])',
  );
  up.form.config.submitSelectors.push('form[method="get"]');

  Alpine.store('ui', createUiStore());
  Alpine.store('filters', createFiltersStore());
  Alpine.store('perform', createPerformStore());
  Alpine.store('info', createInfoStore());

  Alpine.data('readerPage', createReaderPage);
  Alpine.data('searchPage', createSearchPage);

  const infoDialog = document.querySelector<HTMLDialogElement>('#infoDialog');
  infoDialog?.addEventListener('click', (event) => {
    if (event.target === infoDialog) infoDialog.close();
  });
  infoDialog?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a[href]')) infoDialog.close();
  });
  up.on('up:location:changed', () => {
    if (infoDialog?.open) infoDialog.close();
  });

  document.addEventListener('fullscreenchange', () => {
    const perform = Alpine.store('perform') as unknown as PerformStore;
    if (!document.fullscreenElement && perform.open) perform.close();
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    const typing = Boolean(target?.matches('input, textarea, select, [contenteditable="true"]'));
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      focusSearch();
      return;
    }
    if (event.key === '/' && !typing) {
      event.preventDefault();
      focusSearch();
      return;
    }
    const perform = Alpine.store('perform') as unknown as PerformStore;
    if (event.key === 'Escape') {
      if (perform.open) {
        event.preventDefault();
        perform.close();
      } else if (infoDialog?.open) {
        infoDialog.close();
      } else {
        (Alpine.store('ui') as unknown as UiStore).closeNav();
      }
      return;
    }
    if (!perform.open) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      perform.incFont();
    } else if (event.key === '-') {
      event.preventDefault();
      perform.decFont();
    } else if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      perform.toggleScript();
    } else if (event.key.toLowerCase() === 'p') {
      event.preventDefault();
      perform.print();
    }
  });

  Alpine.start();
  (Alpine.store('ui') as unknown as UiStore).init();

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register(appUrl('/sw.js'), { scope: `${baseUrl()}/` }).catch(() => {
      /* Offline support is optional. */
    });
  }
}

bootstrap();
