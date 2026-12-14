import Alpine from 'alpinejs';
import {
  carnaticRagaById,
  carnaticRagaName,
  hindustaniRagaById,
  keerthanaById,
  keerthanaTitle,
  keerthanasInRaga,
  settingForRaga,
  talaById,
  talaName,
  tagLabel,
} from './data';
import { t } from './i18n';
import type { CarnaticRaga, HindustaniRaga, Lang, Tala } from './types';
import { escapeHtml } from './util';

export interface InfoStore {
  title: string;
  kicker: string;
  html: string;
  close: () => void;
  open: (kind: 'carnatic' | 'hindustani', id: string) => void;
  openCarnatic: (id: string) => void;
  openHindustani: (id: string) => void;
  openTala: (id: string) => void;
  openKeerthana: (id: string) => void;
  openNotation: () => void;
}

function lang(): Lang {
  return document.documentElement.lang === 'te' ? 'te' : 'en';
}

function baseUrl(): string {
  return document.documentElement.dataset.base ?? '';
}

function url(path: string): string {
  const prefix = lang() === 'te' ? '/te' : '';
  return `${baseUrl()}${prefix}${path}`;
}

function row(label: string, value: string, swara = false): string {
  return `<div class="info-row"><dt>${escapeHtml(label)}</dt><dd${swara ? ' class="swara"' : ''}>${escapeHtml(
    value,
  )}</dd></div>`;
}

function phraseSection(title: string, items: string[]): string {
  return `<h3>${escapeHtml(title)}</h3><ul class="phrase-list">${items
    .map((item) => `<li><span class="swara">${escapeHtml(item)}</span></li>`)
    .join('')}</ul>`;
}

function linkSection(
  title: string,
  items: Array<{ href?: string; label: string; sub?: string }>,
): string {
  if (!items.length) return '';
  return `<h3>${escapeHtml(title)}</h3><ul class="info-links">${items
    .map(
      (item) =>
        `<li>${
          item.href
            ? `<a href="${escapeHtml(item.href)}">`
            : '<span class="info-link">'
        }<span>${escapeHtml(item.label)}</span><small>${escapeHtml(item.sub ?? '')}</small>${
          item.href ? '</a>' : '</span>'
        }</li>`,
    )
    .join('')}</ul>`;
}

function show(_store: InfoStore, kicker: string, title: string, html: string): void {
  const state = Alpine.store('info') as unknown as InfoStore;
  state.kicker = kicker;
  state.title = title;
  state.html = html;
  const dialog = document.querySelector<HTMLDialogElement>('#infoDialog');
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function carnaticMarkup(raga: CarnaticRaga, currentLang: Lang): string {
  const scale = raga.melakarta
    ? `<p class="info-pill">${escapeHtml(t(currentLang, 'raga.melakarta'))} ${raga.melakarta}</p>`
    : raga.janyaOf
      ? `<p class="info-pill">${escapeHtml(t(currentLang, 'raga.janya'))} ${escapeHtml(
          carnaticRagaName(raga.janyaOf, currentLang),
        )}</p>`
      : '';
  const songs = keerthanasInRaga(raga.id).map((song) => {
    const setting = settingForRaga(song, raga.id);
    return {
      href: url(`/k/${encodeURIComponent(song.id)}/`),
      label: currentLang === 'te' ? song.titleTe : song.titleLatin,
      sub: `${setting ? talaName(setting.talaId, currentLang) : ''}${
        setting?.tunedBy ? ` · ${setting.tunedBy}` : ''
      }`,
    };
  });
  return `
    <p class="info-lede">${escapeHtml(currentLang === 'te' ? raga.description.te : raga.description.en)}</p>
    ${scale}
    <dl class="info-grid">
      ${row(t(currentLang, 'raga.arohanam'), raga.arohanam, true)}
      ${row(t(currentLang, 'raga.avarohanam'), raga.avarohanam, true)}
    </dl>
    ${phraseSection(t(currentLang, 'raga.phrases'), raga.phrases)}
    ${linkSection(t(currentLang, 'raga.keerthanas'), songs) ||
    `<p class="info-note">${escapeHtml(t(currentLang, 'raga.none'))}</p>`}
  `;
}

function hindustaniMarkup(raga: HindustaniRaga, currentLang: Lang): string {
  return `
    <p class="info-lede">${escapeHtml(currentLang === 'te' ? raga.description.te : raga.description.en)}</p>
    <dl class="info-grid">
      ${row(t(currentLang, 'hindustani.thaat'), raga.thaat)}
      ${row(t(currentLang, 'hindustani.aroh'), raga.aroh, true)}
      ${row(t(currentLang, 'hindustani.avroh'), raga.avroh, true)}
      ${row(t(currentLang, 'hindustani.vadi'), raga.vadi)}
      ${row(t(currentLang, 'hindustani.samvadi'), raga.samvadi)}
      ${row(t(currentLang, 'hindustani.time'), currentLang === 'te' ? raga.time.te : raga.time.en)}
    </dl>
    ${phraseSection(t(currentLang, 'hindustani.pakad'), raga.pakad)}
    <p class="info-note">${escapeHtml(t(currentLang, 'hindustani.note'))}</p>
  `;
}

function talaMarkup(tala: Tala, currentLang: Lang): string {
  return `
    <p class="info-lede">${escapeHtml(currentLang === 'te' ? tala.description.te : tala.description.en)}</p>
    <dl class="info-grid">
      ${row(t(currentLang, 'tala.matras'), String(tala.matras))}
      ${row(t(currentLang, 'tala.angas'), tala.angas)}
    </dl>
  `;
}

export function createInfoStore(): InfoStore {
  const store: InfoStore = {
    title: '',
    kicker: '',
    html: '',
    close: () => {
      document.querySelector<HTMLDialogElement>('#infoDialog')?.close();
    },
    open: (kind, id) => {
      if (kind === 'carnatic') store.openCarnatic(id);
      else store.openHindustani(id);
    },
    openCarnatic: (id) => {
      const currentLang = lang();
      const raga = carnaticRagaById.get(id);
      if (!raga) return;
      show(
        store,
        t(currentLang, 'common.ragas'),
        currentLang === 'te' ? raga.nameTe : raga.nameLatin,
        carnaticMarkup(raga, currentLang),
      );
    },
    openHindustani: (id) => {
      const currentLang = lang();
      const raga = hindustaniRagaById.get(id);
      if (!raga) return;
      show(
        store,
        currentLang === 'te' ? 'హిందుస్తానీ రాగం' : 'Hindustani raga',
        currentLang === 'te' ? raga.nameTe : raga.nameLatin,
        hindustaniMarkup(raga, currentLang),
      );
    },
    openTala: (id) => {
      const currentLang = lang();
      const tala = talaById.get(id);
      if (!tala) return;
      show(store, currentLang === 'te' ? 'తాళం' : 'Tala', talaName(id, currentLang), talaMarkup(tala, currentLang));
    },
    openKeerthana: (id) => {
      const currentLang = lang();
      const item = keerthanaById.get(id);
      if (!item) return;
      const heading = keerthanaTitle(item, currentLang);
      const tags = item.tags.map((tag) => tagLabel(tag, currentLang)).join(' · ');
      const notes = item.notes ? (currentLang === 'te' ? item.notes.te : item.notes.en) : '';
      const audio = (item.audio ?? []).map((link) => ({
        href: link.url,
        label: link.label,
        sub: link.artist,
      }));
      const source = item.source
        ? `<p class="info-note">${escapeHtml(t(currentLang, 'keerthana.source'))}: <a href="${escapeHtml(
            item.source,
          )}" target="_blank" rel="noopener">${escapeHtml(item.source.replace(/^https?:\/\//, ''))}</a></p>`
        : '';
      show(
        store,
        currentLang === 'te' ? 'కీర్తన వివరాలు' : 'Keerthana info',
        heading.primary,
        `
          <p class="info-lede">${escapeHtml(heading.secondary)}</p>
          <dl class="info-grid">
            ${row(t(currentLang, 'keerthana.composer'), t(currentLang, 'keerthana.composerName'))}
            ${tags ? row(t(currentLang, 'keerthana.tags'), tags) : ''}
          </dl>
          <h3>${escapeHtml(t(currentLang, 'keerthana.settings'))}</h3>
          <ul class="info-links">${item.settings
            .map((setting) => {
              const settingRaga = carnaticRagaById.get(setting.ragaId);
              return `<li><span class="info-link"><span>${escapeHtml(
                settingRaga
                  ? currentLang === 'te'
                    ? settingRaga.nameTe
                    : settingRaga.nameLatin
                  : setting.ragaId,
              )} · ${escapeHtml(talaName(setting.talaId, currentLang))}</span><small>${
                setting.tunedBy
                  ? `${escapeHtml(t(currentLang, 'keerthana.tunedBy'))}: ${escapeHtml(setting.tunedBy)}`
                  : ''
              }</small></span></li>`;
            })
            .join('')}</ul>
          ${notes ? `<h3>${escapeHtml(t(currentLang, 'keerthana.notes'))}</h3><p class="info-lede">${escapeHtml(notes)}</p>` : ''}
          ${linkSection(t(currentLang, 'keerthana.listen'), audio)}
          ${source}
        `,
      );
    },
    openNotation: () => {
      const currentLang = lang();
      show(
        store,
        currentLang === 'te' ? 'స్వర సంజ్ఞలు' : 'Notation',
        t(currentLang, 'about.notation'),
        `<p class="info-lede">${escapeHtml(t(currentLang, 'about.notationBody'))}</p>
         <pre class="notation-example">Carnatic   S  R2  G3  M1  P  D2  N3  S'
Hindustani S  R   G   m   P  D   n   S'</pre>
         <p class="info-note">${escapeHtml(t(currentLang, 'about.traditionsBody'))}</p>`,
      );
    },
  };
  return store;
}
