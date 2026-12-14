import keerthanasJson from './data/keerthanas.json';
import carnaticJson from './data/ragas-carnatic.json';
import hindustaniJson from './data/ragas-hindustani.json';
import talasJson from './data/talas.json';
import tagsJson from './data/tags.json';
import type { CarnaticRaga, HindustaniRaga, Keerthana, Lang, RagaSetting, Tala, Tag } from './types';

export const keerthanas = keerthanasJson as unknown as Keerthana[];
export const carnaticRagas = carnaticJson as unknown as CarnaticRaga[];
export const hindustaniRagas = hindustaniJson as unknown as HindustaniRaga[];
export const talas = talasJson as unknown as Tala[];
export const tags = tagsJson as unknown as Tag[];

export const keerthanaById = new Map(keerthanas.map((item) => [item.id, item]));
export const carnaticRagaById = new Map(carnaticRagas.map((item) => [item.id, item]));
export const hindustaniRagaById = new Map(hindustaniRagas.map((item) => [item.id, item]));
export const talaById = new Map(talas.map((item) => [item.id, item]));
export const tagById = new Map(tags.map((item) => [item.id, item]));

const emptySetting: RagaSetting = { ragaId: '', talaId: '' };

export function primarySetting(item: Keerthana): RagaSetting {
  return item.settings[0] ?? emptySetting;
}

export function settingForRaga(item: Keerthana, ragaId: string): RagaSetting | undefined {
  return item.settings.find((setting) => setting.ragaId === ragaId);
}

export function tagLabel(id: string, lang: Lang): string {
  const tag = tagById.get(id);
  if (!tag) return id;
  return lang === 'te' ? tag.te : tag.en;
}

export function carnaticRagaName(id: string, lang: Lang): string {
  const raga = carnaticRagaById.get(id);
  if (!raga) return id;
  return lang === 'te' ? raga.nameTe : raga.nameLatin;
}

export function talaName(id: string, lang: Lang): string {
  const tala = talaById.get(id);
  if (!tala) return id;
  return lang === 'te' ? tala.name.te : tala.name.en;
}

export function keerthanaTitle(item: Keerthana, lang: Lang): { primary: string; secondary: string } {
  return lang === 'te'
    ? { primary: item.titleTe, secondary: item.titleLatin }
    : { primary: item.titleLatin, secondary: item.titleTe };
}

export function ragaTitle(
  raga: CarnaticRaga | HindustaniRaga,
  lang: Lang,
): { primary: string; secondary: string } {
  return lang === 'te'
    ? { primary: raga.nameTe, secondary: raga.nameLatin }
    : { primary: raga.nameLatin, secondary: raga.nameTe };
}

export function keerthanasInRaga(ragaId: string): Keerthana[] {
  return keerthanas.filter((item) => item.settings.some((setting) => setting.ragaId === ragaId));
}

export const ragaCounts = new Map<string, number>();
for (const item of keerthanas) {
  const ragas = new Set(item.settings.map((setting) => setting.ragaId));
  for (const raga of ragas) ragaCounts.set(raga, (ragaCounts.get(raga) ?? 0) + 1);
}

export const talaCounts = new Map<string, number>();
for (const item of keerthanas) {
  const usedTalas = new Set(item.settings.map((setting) => setting.talaId));
  for (const tala of usedTalas) talaCounts.set(tala, (talaCounts.get(tala) ?? 0) + 1);
}

export const tagCounts = new Map<string, number>();
for (const item of keerthanas) {
  for (const tag of item.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
}

export const usedCarnaticRagas = carnaticRagas
  .filter((raga) => ragaCounts.has(raga.id))
  .sort((a, b) => (ragaCounts.get(b.id) ?? 0) - (ragaCounts.get(a.id) ?? 0));

export const usedTalas = talas
  .filter((tala) => talaCounts.has(tala.id))
  .sort((a, b) => (talaCounts.get(b.id) ?? 0) - (talaCounts.get(a.id) ?? 0));

export const usedTags = tags
  .filter((tag) => tagCounts.has(tag.id))
  .sort((a, b) => tagCounts.get(b.id)! - tagCounts.get(a.id)!);

export function firstLine(item: Keerthana): { te: string; latin: string } {
  const first = item.verses[0];
  return { te: first?.te[0] ?? item.titleTe, latin: first?.latin[0] ?? item.titleLatin };
}

export const stats = {
  keerthanas: keerthanas.length,
  carnaticRagas: usedCarnaticRagas.length,
  hindustaniRagas: hindustaniRagas.length,
  talas: usedTalas.length,
};
