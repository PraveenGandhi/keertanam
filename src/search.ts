import {
  carnaticRagaById,
  carnaticRagas,
  firstLine,
  hindustaniRagas,
  keerthanas,
  talaById,
  tagById,
} from './data';
import type { CarnaticRaga, HindustaniRaga, Keerthana } from './types';

const MARKS = /[\u0300-\u036f\u0900-\u0903\u093a-\u094d\u0951-\u0957\u0962-\u0963\u0c00-\u0c04\u0c3e-\u0c56\u0c62-\u0c63\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g;
const TELUGU_DIGITS = '౦౧౨౩౪౫౬౭౮౯';

const LATIN_FOLDS: Array<[RegExp, string]> = [
  [/chh/g, 'c'],
  [/ch/g, 'c'],
  [/sh/g, 's'],
  [/th/g, 't'],
  [/dh/g, 'd'],
  [/bh/g, 'b'],
  [/gh/g, 'g'],
  [/kh/g, 'k'],
  [/ph/g, 'p'],
  [/jh/g, 'j'],
  [/zh/g, 'l'],
  [/aa/g, 'a'],
  [/ee/g, 'i'],
  [/ii/g, 'i'],
  [/oo/g, 'u'],
  [/uu/g, 'u'],
  [/[’'`]/g, ''],
];

/** Fold Telugu vowel signs and Latin spelling variants for recall-oriented search. */
export function normalize(source: string): string {
  let text = source.normalize('NFKD').toLowerCase();
  text = text.replace(MARKS, '');
  text = text.replace(/[౦౧౨౩౪౫౬౭౮౯]/g, (digit) => String(TELUGU_DIGITS.indexOf(digit)));
  for (const [pattern, replacement] of LATIN_FOLDS) text = text.replace(pattern, replacement);
  return text.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function tokens(query: string): string[] {
  return normalize(query).split(' ').filter(Boolean);
}

interface PreparedKeerthana {
  item: Keerthana;
  title: string;
  meta: string;
  lines: string[];
  first: string;
}

interface PreparedRaga {
  kind: 'carnatic' | 'hindustani';
  id: string;
  name: string;
  text: string;
}

function prepareKeerthanas(): PreparedKeerthana[] {
  return keerthanas.map((item) => {
    const tags = item.tags.map((tag) => tagById.get(tag)).filter(Boolean);
    const title = normalize([item.titleTe, item.titleLatin, item.id].join(' '));
    const settingsText = item.settings.flatMap((setting) => {
      const raga = carnaticRagaById.get(setting.ragaId);
      const tala = talaById.get(setting.talaId);
      return [
        raga?.nameTe ?? '',
        raga?.nameLatin ?? '',
        tala?.name.te ?? '',
        tala?.name.en ?? setting.talaId,
        setting.tunedBy ?? '',
      ];
    });
    const meta = normalize(
      [...settingsText, ...tags.flatMap((tag) => (tag ? [tag.en, tag.te] : []))].join(' '),
    );
    const lines = item.verses.flatMap((verse) => [...verse.te, ...verse.latin]).map(normalize);
    return { item, title, meta, lines, first: firstLine(item).te };
  });
}

function prepareRagas(): PreparedRaga[] {
  const carnatic: PreparedRaga[] = carnaticRagas.map((raga) => ({
    kind: 'carnatic',
    id: raga.id,
    name: raga.nameLatin,
    text: normalize(
      [
        raga.nameTe,
        raga.nameLatin,
        raga.arohanam,
        raga.avarohanam,
        raga.phrases.join(' '),
        raga.description.en,
        raga.description.te,
      ].join(' '),
    ),
  }));
  const hindustani: PreparedRaga[] = hindustaniRagas.map((raga) => ({
    kind: 'hindustani',
    id: raga.id,
    name: raga.nameLatin,
    text: normalize(
      [
        raga.nameLatin,
        raga.nameTe,
        raga.nameHi,
        raga.thaat,
        raga.aroh,
        raga.avroh,
        raga.vadi,
        raga.samvadi,
        raga.pakad.join(' '),
        raga.time.en,
        raga.time.te,
        raga.description.en,
        raga.description.te,
      ].join(' '),
    ),
  }));
  return [...carnatic, ...hindustani];
}

let preparedKeerthanas: PreparedKeerthana[] | null = null;
let preparedRagas: PreparedRaga[] | null = null;

export interface KeerthanaHit {
  item: Keerthana;
  score: number;
  snippet: string;
  snippetHtml: string;
}

export interface RagaHit {
  kind: 'carnatic' | 'hindustani';
  id: string;
  name: string;
  meta: string;
}

export interface SearchResults {
  keerthanas: KeerthanaHit[];
  ragas: RagaHit[];
  query: string;
}

function highlight(value: string, query: string): string {
  const source = value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);
  const needle = query.trim();
  if (!needle) return source;
  const index = source.toLocaleLowerCase().indexOf(needle.toLocaleLowerCase());
  if (index === -1) return source;
  return `${source.slice(0, index)}<mark>${source.slice(index, index + needle.length)}</mark>${source.slice(
    index + needle.length,
  )}`;
}

function snippetFor(prepared: PreparedKeerthana, queryTokens: string[], rawQuery: string): { text: string; html: string } {
  const all = prepared.item.verses.flatMap((verse) => [...verse.te, ...verse.latin]);
  let best = all[0] ?? prepared.first;
  let bestScore = 0;
  for (const line of all) {
    const normalized = normalize(line);
    let score = 0;
    for (const token of queryTokens) if (normalized.includes(token)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = line;
    }
  }
  const trimmed = best.length > 220 ? `${best.slice(0, 217)}…` : best;
  return { text: trimmed, html: highlight(trimmed, rawQuery) };
}

export function search(query: string): SearchResults {
  const raw = query.trim();
  const queryTokens = tokens(raw);
  if (!queryTokens.length) return { keerthanas: [], ragas: [], query: raw };

  preparedKeerthanas ??= prepareKeerthanas();
  preparedRagas ??= prepareRagas();
  const preparedSongs = preparedKeerthanas;

  const combine = normalize(raw);

  const rank = (andMode: boolean) =>
    preparedSongs

      .map((prepared) => {
        let score = 0;
        let matched = 0;
        for (const token of queryTokens) {
          let local = 0;
          if (prepared.title.includes(token)) local += 12;
          if (prepared.meta.includes(token)) local += 5;
          if (prepared.lines.some((line) => line.includes(token))) local += 2;
          if (local) {
            matched += 1;
            score += local;
          }
        }
        if (andMode && matched < queryTokens.length) return null;
        if (prepared.title === combine) score += 30;
        if (prepared.title.startsWith(combine)) score += 10;
        return score > 0 ? { prepared, score } : null;
      })
      .filter((hit): hit is { prepared: PreparedKeerthana; score: number } => Boolean(hit));

  let hits = rank(true);
  if (!hits.length) hits = rank(false);

  hits.sort((a, b) => b.score - a.score || a.prepared.item.titleLatin.localeCompare(b.prepared.item.titleLatin));

  const keerthanaHits = hits.slice(0, 60).map(({ prepared, score }) => {
    const snippet = snippetFor(prepared, queryTokens, raw);
    return { item: prepared.item, score, snippet: snippet.text, snippetHtml: snippet.html };
  });

  const ragaHits = preparedRagas
    .map((raga) => {
      let score = 0;
      for (const token of queryTokens) {
        if (raga.text.includes(token)) score += 1;
        if (normalize(raga.name).includes(token)) score += 4;
      }
      return score ? { ...raga, score } : null;
    })
    .filter((hit): hit is PreparedRaga & { score: number } => Boolean(hit))
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((raga) => ({
      kind: raga.kind,
      id: raga.id,
      name: raga.name,
      meta: raga.kind === 'carnatic' ? 'Carnatic raga' : 'Hindustani raga',
    }));

  return { keerthanas: keerthanaHits, ragas: ragaHits, query: raw };
}

export function ragaMeta(raga: CarnaticRaga | HindustaniRaga): string {
  return 'melakarta' in raga ? 'Carnatic' : 'Hindustani';
}
