import path from 'node:path';
import { Eta } from 'eta';
import {
  carnaticRagaById,
  carnaticRagaName,
  hindustaniRagas,
  keerthanaById,
  keerthanas,
  keerthanasInRaga,
  primarySetting,
  ragaCounts,
  stats,
  tagLabel,
  talaById,
  talaName,
  usedCarnaticRagas,
  usedTalas,
  usedTags,
} from '../src/data';
import { t, verseLabel, type MessageKey } from '../src/i18n';
import type {
  CarnaticRaga,
  HindustaniRaga,
  Keerthana,
  Lang,
  RagaSetting,
} from '../src/types';
import { BASE_PATH, ROOT, url } from './config';

export const eta = new Eta({
  views: path.join(ROOT, 'server/templates'),
  defaultExtension: '.html',
  autoEscape: true,
  cache: false,
  autoTrim: false,
});

type Params = Record<string, string | number>;

function translator(lang: Lang): (key: MessageKey, params?: Params) => string {
  return (key, params) => t(lang, key, params);
}

interface SidebarLink {
  href: string;
  label: string;
  active: boolean;
}

interface SidebarItem {
  key: string;
  title: string;
  sub: string;
  href?: string;
  active?: boolean;
  badge?: string;
  ragaKind?: 'carnatic' | 'hindustani';
  ragaId?: string;
}

interface Option {
  value: string;
  label: string;
}

interface SidebarFilters {
  ragas: Option[];
  talas: Option[];
  tags: Option[];
}

interface SidebarData {
  links: SidebarLink[];
  showFilters: boolean;
  filters: SidebarFilters;
  itemsLabel: string;
  count: string;
  empty: string;
  footer: string;
  items: SidebarItem[];
}

interface LayoutOptions {
  lang: Lang;
  title: string;
  body: string;
  sidebar: SidebarData;
  path: string;
  query: URLSearchParams;
  songJson?: string;
}

const NAV_ITEMS: Array<{ path: string; key: MessageKey; match: (path: string) => boolean }> = [
  { path: '/', key: 'nav.home', match: (path) => path === '/' },
  {
    path: '/keerthanas/',
    key: 'nav.keerthanas',
    match: (path) => path.startsWith('/keerthanas') || path.startsWith('/k/') || path.startsWith('/search'),
  },
  { path: '/carnatic/', key: 'nav.carnatic', match: (path) => path.startsWith('/carnatic') },
  { path: '/hindustani/', key: 'nav.hindustani', match: (path) => path.startsWith('/hindustani') },
  { path: '/about/', key: 'nav.about', match: (path) => path.startsWith('/about') },
];

function pageUrl(lang: Lang, pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const localized = lang === 'te' ? (clean === '/' ? '/te/' : `/te${clean}`) : clean;
  return url(localized);
}

function navLinks(lang: Lang, path: string): SidebarLink[] {
  return NAV_ITEMS.map((item) => ({
    href: pageUrl(lang, item.path),
    label: t(lang, item.key),
    active: item.match(path),
  }));
}

function filters(lang: Lang): SidebarFilters {
  return {
    ragas: usedCarnaticRagas.map((raga) => ({
      value: raga.id,
      label: lang === 'te' ? raga.nameTe : raga.nameLatin,
    })),
    talas: usedTalas.map((tala) => ({
      value: tala.id,
      label: lang === 'te' ? tala.name.te : tala.name.en,
    })),
    tags: usedTags.map((tag) => ({ value: tag.id, label: lang === 'te' ? tag.te : tag.en })),
  };
}

function footer(lang: Lang): string {
  return `${stats.keerthanas} ${t(lang, 'common.keerthanas')} · ${
    stats.carnaticRagas + stats.hindustaniRagas
  } ${t(lang, 'common.ragas')}`;
}

function settingView(setting: RagaSetting, lang: Lang): Record<string, string> {
  const raga = carnaticRagaById.get(setting.ragaId);
  const tala = talaById.get(setting.talaId);
  return {
    ragaId: setting.ragaId,
    ragaName: raga ? (lang === 'te' ? raga.nameTe : raga.nameLatin) : setting.ragaId,
    talaId: setting.talaId,
    talaName: tala ? (lang === 'te' ? tala.name.te : tala.name.en) : setting.talaId,
    tunedBy: setting.tunedBy ?? '',
  };
}

function multiLabel(item: Keerthana, lang: Lang): string {
  return item.settings.length > 1
    ? t(lang, 'keerthana.multipleRagas', { n: item.settings.length })
    : '';
}

function songItem(item: Keerthana, lang: Lang, activeId?: string): SidebarItem {
  const primary = primarySetting(item);
  const extra = multiLabel(item, lang);
  return {
    key: item.id,
    title: lang === 'te' ? item.titleTe : item.titleLatin,
    sub: `${carnaticRagaName(primary.ragaId, lang)} · ${talaName(primary.talaId, lang)}${
      extra ? ` · ${extra}` : ''
    }`,
    href: pageUrl(lang, `/k/${encodeURIComponent(item.id)}/`),
    active: item.id === activeId,
  };
}

function ragaItem(
  kind: 'carnatic' | 'hindustani',
  id: string,
  lang: Lang,
  activeId?: string,
): SidebarItem | null {
  if (kind === 'carnatic') {
    const raga = carnaticRagaById.get(id);
    if (!raga) return null;
    return {
      key: `c-${id}`,
      title: lang === 'te' ? raga.nameTe : raga.nameLatin,
      sub: raga.melakarta
        ? `${t(lang, 'raga.melakarta')} ${raga.melakarta}`
        : raga.janyaOf
          ? `${t(lang, 'raga.janya')} ${carnaticRagaName(raga.janyaOf, lang)}`
          : '',
      badge: String(ragaCounts.get(id) ?? 0),
      ragaKind: kind,
      ragaId: id,
      active: id === activeId,
    };
  }
  const raga = hindustaniRagas.find((entry) => entry.id === id);
  if (!raga) return null;
  return {
    key: `h-${id}`,
    title: lang === 'te' ? raga.nameTe : raga.nameLatin,
    sub: `${t(lang, 'hindustani.thaat')}: ${raga.thaat}`,
    ragaKind: kind,
    ragaId: id,
    active: id === activeId,
  };
}

function sidebarBase(lang: Lang, path: string): Omit<SidebarData, 'items' | 'itemsLabel' | 'count' | 'empty'> {
  return {
    links: navLinks(lang, path),
    showFilters: false,
    filters: filters(lang),
    footer: footer(lang),
  };
}

function renderSidebar(lang: Lang, sidebar: SidebarData): string {
  return eta.render('partials/sidebar', {
    sidebar,
    lang,
    t: translator(lang),
  });
}

function switchLangHref(lang: Lang, path: string, query: URLSearchParams): string {
  const targetPath = lang === 'en' ? `/te${path}` : path;
  const suffix = query.toString();
  return url(`${targetPath}${suffix ? `?${suffix}` : ''}`);
}

export function renderLayout(options: LayoutOptions): string {
  const { lang } = options;
  return eta.render('layout', {
    lang,
    title: options.title,
    body: options.body,
    sidebarHtml: renderSidebar(lang, options.sidebar),
    songJson: options.songJson ?? '',
    query: options.query.get('q') ?? '',
    langSwitchHref: switchLangHref(lang, options.path, options.query),
    t: translator(lang),
    url: (pathname: string) => pageUrl(lang, pathname),
    asset: url,
    basePath: BASE_PATH,
  });
}

function songCard(item: Keerthana, lang: Lang): Record<string, string> {
  const first = item.verses[0];
  const primary = primarySetting(item);
  const extra = multiLabel(item, lang);
  return {
    id: item.id,
    href: pageUrl(lang, `/k/${encodeURIComponent(item.id)}/`),
    titlePrimary: lang === 'te' ? item.titleTe : item.titleLatin,
    titleSecondary: lang === 'te' ? item.titleLatin : item.titleTe,
    firstTe: first?.te[0] ?? item.titleTe,
    firstLatin: first?.latin[0] ?? item.titleLatin,
    meta: `${carnaticRagaName(primary.ragaId, lang)} · ${talaName(primary.talaId, lang)}${
      extra ? ` · ${extra}` : ''
    } · ${item.tags
      .slice(0, 2)
      .map((tag) => tagLabel(tag, lang))
      .join(', ')}`,
  };
}

function ragaCard(raga: CarnaticRaga, lang: Lang): Record<string, string | number> {
  return {
    id: raga.id,
    namePrimary: lang === 'te' ? raga.nameTe : raga.nameLatin,
    nameSecondary: lang === 'te' ? raga.nameLatin : raga.nameTe,
    meta: raga.melakarta
      ? `${t(lang, 'raga.melakarta')} ${raga.melakarta}`
      : raga.janyaOf
        ? `${t(lang, 'raga.janya')} ${carnaticRagaName(raga.janyaOf, lang)}`
        : '',
    scale: raga.arohanam,
    count: ragaCounts.get(raga.id) ?? 0,
  };
}

function hindustaniCard(raga: HindustaniRaga, lang: Lang): Record<string, string> {
  return {
    id: raga.id,
    namePrimary: lang === 'te' ? raga.nameTe : raga.nameLatin,
    nameSecondary: lang === 'te' ? raga.nameLatin : raga.nameTe,
    meta: `${t(lang, 'hindustani.thaat')}: ${raga.thaat}`,
    scale: raga.aroh,
    vadi: raga.vadi,
  };
}


export interface Rendered {
  html: string;
  status: 200 | 404;
}

export function renderRoute(path: string, lang: Lang, query: URLSearchParams): Rendered {
  const clean = path !== '/' ? path.replace(/\/+$/, '') : '/';
  const common = {
    lang,
    path: path === '/' ? '/' : `${clean}/`,
    query,
  };

  if (clean === '/') {
    const featured = [...keerthanas]
      .sort((a, b) => Number(Boolean(b.popular)) - Number(Boolean(a.popular)))
      .slice(0, 6);
    const ragas = usedCarnaticRagas.slice(0, 8);
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/'),
      showFilters: false,
      itemsLabel: t(lang, 'common.keerthanas'),
      count: String(keerthanas.length),
      empty: '',
      items: keerthanas.slice(0, 12).map((item) => songItem(item, lang)),
    };
    const body = eta.render('home', {
      lang,
      t: translator(lang),
      url: (pathname: string) => pageUrl(lang, pathname),
      stats,
      featured: featured.map((item) => songCard(item, lang)),
      ragas: ragas.map((raga) => ragaCard(raga, lang)),
    });
    return {
      html: renderLayout({ ...common, title: 'Annamayya — Keerthana Library', body, sidebar }),
      status: 200,
    };
  }

  if (clean === '/keerthanas') {
    const songs = keerthanas;
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/keerthanas/'),
      showFilters: true,
      itemsLabel: t(lang, 'common.keerthanas'),
      count: String(keerthanas.length),
      empty: t(lang, 'list.empty'),
      items: keerthanas.map((item) => songItem(item, lang)),
    };
    const body = eta.render('keerthanas', {
      lang,
      t: translator(lang),
      url: (pathname: string) => pageUrl(lang, pathname),
      raw: songs.map((item) => {
        const primary = primarySetting(item);
        const ragas = [...new Set(item.settings.map((setting) => setting.ragaId))];
        const talas = [...new Set(item.settings.map((setting) => setting.talaId))];
        return {
          id: item.id,
          raga: ragas.join(' '),
          tala: talas.join(' '),
          tags: item.tags.join(' '),
          href: pageUrl(lang, `/k/${encodeURIComponent(item.id)}/`),
          titlePrimary: lang === 'te' ? item.titleTe : item.titleLatin,
          titleSecondary: lang === 'te' ? item.titleLatin : item.titleTe,
          firstTe: item.verses[0]?.te[0] ?? '',
          firstLatin: item.verses[0]?.latin[0] ?? '',
          ragaName: carnaticRagaName(primary.ragaId, lang),
          talaName: talaName(primary.talaId, lang),
          multi: multiLabel(item, lang),
          tagsView: item.tags.map((tag) => ({ id: tag, label: tagLabel(tag, lang) })),
        };
      }),
      countLabel: t(lang, 'list.count', { n: songs.length }),
      hasFilters: Boolean(query.get('raga') || query.get('tala') || query.get('tag')),
    });
    return {
      html: renderLayout({
        ...common,
        title: `${t(lang, 'list.title')} — Annamayya`,
        body,
        sidebar,
      }),
      status: 200,
    };
  }

  if (clean.startsWith('/k/')) {
    const id = clean.slice(3);
    const item = keerthanaById.get(id);
    if (!item) return notFound(lang, common.path, query);
    const index = keerthanas.findIndex((entry) => entry.id === item.id);
    const primary = primarySetting(item);
    const raga = carnaticRagaById.get(primary.ragaId);
    const heading = {
      primary: lang === 'te' ? item.titleTe : item.titleLatin,
      secondary: lang === 'te' ? item.titleLatin : item.titleTe,
    };
    const related = keerthanasInRaga(primary.ragaId).filter((entry) => entry.id !== item.id);
    const settings = item.settings.map((setting) => settingView(setting, lang));
    const songForPerform = {
      titleTe: item.titleTe,
      titleLatin: item.titleLatin,
      settings,
      raga: settings[0]?.ragaName ?? '',
      tala: settings[0]?.talaName ?? '',
      verses: item.verses.map((verse) => ({
        label: verse.label ? verseLabel(lang, verse.label) : '',
        te: verse.te,
        latin: verse.latin,
      })),
    };
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/keerthanas/'),
      showFilters: false,
      itemsLabel: t(lang, 'common.keerthanas'),
      count: String(keerthanas.length),
      empty: '',
      items: keerthanas.map((entry) => songItem(entry, lang, item.id)),
    };
    const body = eta.render('keerthana', {
      lang,
      t: translator(lang),
      url: (pathname: string) => pageUrl(lang, pathname),
      song: {
        id: item.id,
        titlePrimary: heading.primary,
        titleSecondary: heading.secondary,
        ragaId: primary.ragaId,
        ragaName: settings[0]?.ragaName ?? primary.ragaId,
        talaId: primary.talaId,
        talaName: settings[0]?.talaName ?? primary.talaId,
        settings,
        tags: item.tags.map((tag) => ({ id: tag, label: tagLabel(tag, lang) })),
        verses: item.verses.map((verse) => ({
          label: verse.label ? verseLabel(lang, verse.label) : '',
          te: verse.te,
          latin: verse.latin,
        })),
      },
      previous:
        index > 0
          ? {
              href: pageUrl(lang, `/k/${encodeURIComponent(keerthanas[index - 1].id)}/`),
              title:
                lang === 'te' ? keerthanas[index - 1].titleTe : keerthanas[index - 1].titleLatin,
            }
          : null,
      next:
        index >= 0 && index < keerthanas.length - 1
          ? {
              href: pageUrl(lang, `/k/${encodeURIComponent(keerthanas[index + 1].id)}/`),
              title:
                lang === 'te' ? keerthanas[index + 1].titleTe : keerthanas[index + 1].titleLatin,
            }
          : null,
      related: related.map((entry) => ({
        id: entry.id,
        href: pageUrl(lang, `/k/${encodeURIComponent(entry.id)}/`),
        titlePrimary: lang === 'te' ? entry.titleTe : entry.titleLatin,
        meta: `${carnaticRagaName(primarySetting(entry).ragaId, lang)} · ${talaName(
          primarySetting(entry).talaId,
          lang,
        )}`,
      })),
      relatedTitle: t(lang, 'keerthana.inSameRaga', {
        raga: raga ? (lang === 'te' ? raga.nameTe : raga.nameLatin) : primary.ragaId,
      }),
    });
    return {
      html: renderLayout({
        ...common,
        title: `${heading.primary} — Annamayya`,
        body,
        sidebar,
        songJson: safeJson(songForPerform),
      }),
      status: 200,
    };
  }

  if (clean === '/carnatic') {
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/carnatic/'),
      itemsLabel: t(lang, 'common.ragas'),
      count: String(usedCarnaticRagas.length),
      empty: '',
      items: usedCarnaticRagas
        .map((raga) => ragaItem('carnatic', raga.id, lang))
        .filter((item): item is SidebarItem => Boolean(item)),
    };
    const body = eta.render('carnatic', {
      lang,
      t: translator(lang),
      url: (pathname: string) => pageUrl(lang, pathname),
      ragas: usedCarnaticRagas.map((raga) => ragaCard(raga, lang)),
    });
    return {
      html: renderLayout({ ...common, title: `${t(lang, 'raga.title')} — Annamayya`, body, sidebar }),
      status: 200,
    };
  }

  if (clean === '/hindustani') {
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/hindustani/'),
      itemsLabel: t(lang, 'common.ragas'),
      count: String(hindustaniRagas.length),
      empty: '',
      items: hindustaniRagas
        .map((raga) => ragaItem('hindustani', raga.id, lang))
        .filter((item): item is SidebarItem => Boolean(item)),
    };
    const body = eta.render('hindustani', {
      lang,
      t: translator(lang),
      url: (pathname: string) => pageUrl(lang, pathname),
      ragas: hindustaniRagas.map((raga) => hindustaniCard(raga, lang)),
    });
    return {
      html: renderLayout({
        ...common,
        title: `${t(lang, 'hindustani.title')} — Annamayya`,
        body,
        sidebar,
      }),
      status: 200,
    };
  }

  if (clean === '/search') {
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/search/'),
      itemsLabel: '',
      count: '',
      empty: '',
      items: [],
    };
    const body = eta.render('search', { lang, t: translator(lang), url: (pathname: string) => pageUrl(lang, pathname) });
    return {
      html: renderLayout({ ...common, title: `${t(lang, 'search.title')} — Annamayya`, body, sidebar }),
      status: 200,
    };
  }

  if (clean === '/about') {
    const sidebar: SidebarData = {
      ...sidebarBase(lang, '/about/'),
      itemsLabel: '',
      count: '',
      empty: '',
      items: [],
    };
    const body = eta.render('about', {
      lang,
      t: translator(lang),
      url: (pathname: string) => pageUrl(lang, pathname),
      sections: [
        { title: t(lang, 'about.sources'), body: t(lang, 'about.sourcesBody') },
        { title: t(lang, 'about.script'), body: t(lang, 'about.scriptBody') },
        { title: t(lang, 'about.traditions'), body: t(lang, 'about.traditionsBody') },
        { title: t(lang, 'about.offline'), body: t(lang, 'about.offlineBody') },
      ],
    });
    return {
      html: renderLayout({ ...common, title: `${t(lang, 'about.title')} — Annamayya`, body, sidebar }),
      status: 200,
    };
  }

  return notFound(lang, common.path, query);
}

function notFound(lang: Lang, path: string, query: URLSearchParams): Rendered {
  const sidebar: SidebarData = {
    ...sidebarBase(lang, '/'),
    itemsLabel: '',
    count: '',
    empty: '',
    items: [],
  };
  const body = eta.render('message', {
    lang,
    t: translator(lang),
    url: (pathname: string) => pageUrl(lang, pathname),
    title: t(lang, 'keerthana.notFound'),
    body: t(lang, 'keerthana.notFoundBody'),
  });
  return {
    html: renderLayout({
      lang,
      title: `${t(lang, 'common.notFound')} — Annamayya`,
      body,
      sidebar,
      path,
      query,
    }),
    status: 404,
  };
}

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export interface StaticRoute {
  path: string;
  renderPath: string;
  lang: Lang;
}

export function listRoutes(): StaticRoute[] {
  const base = ['/', '/keerthanas/', '/carnatic/', '/hindustani/', '/search/', '/about/'];
  const routes: StaticRoute[] = [];
  for (const item of base) {
    routes.push({ path: item, renderPath: item, lang: 'en' });
    routes.push({ path: `/te${item}`, renderPath: item, lang: 'te' });
  }
  for (const item of keerthanas) {
    const path = `/k/${encodeURIComponent(item.id)}/`;
    routes.push({ path, renderPath: path, lang: 'en' });
    routes.push({ path: `/te${path}`, renderPath: path, lang: 'te' });
  }
  return routes;
}

