import {
  carnaticRagaById,
  carnaticRagas,
  hindustaniRagas,
  keerthanas,
  tagById,
  tags,
  talaById,
  talas,
} from '../src/data';

const errors: string[] = [];
const warnings: string[] = [];

function fail(message: string): void {
  errors.push(message);
}

function uniqueIds(name: string, values: Array<{ id: string }>): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (!value.id) fail(`${name}: missing id`);
    else if (seen.has(value.id)) fail(`${name}: duplicate id ${value.id}`);
    else seen.add(value.id);
  }
}

uniqueIds('keerthana', keerthanas);
uniqueIds('carnatic raga', carnaticRagas);
uniqueIds('hindustani raga', hindustaniRagas);
uniqueIds('tala', talas);
uniqueIds('tag', tags);

for (const item of keerthanas) {
  const label = item.id || item.titleLatin || '(unknown)';
  if (!item.titleTe.trim()) fail(`${label}: missing Telugu title`);
  if (!item.titleLatin.trim()) fail(`${label}: missing roman title`);
  if (!item.settings.length) fail(`${label}: no raga settings`);
  const seenRagas = new Set<string>();
  for (const setting of item.settings) {
    if (!carnaticRagaById.has(setting.ragaId)) fail(`${label}: unknown raga ${setting.ragaId}`);
    if (!talaById.has(setting.talaId)) fail(`${label}: unknown tala ${setting.talaId}`);
    if (seenRagas.has(setting.ragaId)) fail(`${label}: duplicate raga setting ${setting.ragaId}`);
    seenRagas.add(setting.ragaId);
    if (setting.tunedBy !== undefined && !setting.tunedBy.trim()) {
      fail(`${label}: empty tunedBy for ${setting.ragaId}`);
    }
  }
  for (const tag of item.tags) {
    if (!tagById.has(tag)) fail(`${label}: unknown tag ${tag}`);
  }
  item.verses.forEach((verse, index) => {
    if (!verse.te.length) fail(`${label}: verse ${index + 1} has no Telugu lines`);
    if (!verse.latin.length) fail(`${label}: verse ${index + 1} has no roman lines`);
    if (verse.te.length !== verse.latin.length) {
      warnings.push(`${label}: verse ${index + 1} has ${verse.te.length} Telugu lines and ${verse.latin.length} roman lines`);
    }
    if (verse.te.some((line) => !line.trim())) fail(`${label}: verse ${index + 1} has an empty Telugu line`);
  });
}

for (const raga of carnaticRagas) {
  if (!raga.nameTe.trim() || !raga.nameLatin.trim()) fail(`raga ${raga.id}: missing name`);
  if (!raga.arohanam.trim()) fail(`raga ${raga.id}: missing arohanam`);
  if (!raga.avarohanam.trim()) fail(`raga ${raga.id}: missing avarohanam`);
  if (!raga.phrases.length) fail(`raga ${raga.id}: missing key phrases`);
  if (!raga.description.en.trim() || !raga.description.te.trim()) {
    fail(`raga ${raga.id}: missing bilingual description`);
  }
  if (raga.janyaOf && !carnaticRagaById.has(raga.janyaOf)) {
    fail(`raga ${raga.id}: unknown janya parent ${raga.janyaOf}`);
  }
}

for (const raga of hindustaniRagas) {
  if (!raga.nameLatin.trim() || !raga.nameTe.trim()) fail(`Hindustani raga ${raga.id}: missing name`);
  if (!raga.thaat.trim()) fail(`Hindustani raga ${raga.id}: missing thaat`);
  if (!raga.aroh.trim() || !raga.avroh.trim()) fail(`Hindustani raga ${raga.id}: missing aroh or avroh`);
  if (!raga.vadi.trim() || !raga.samvadi.trim()) fail(`Hindustani raga ${raga.id}: missing vadi or samvadi`);
  if (!raga.pakad.length) fail(`Hindustani raga ${raga.id}: missing pakad`);
  if (!raga.time.en.trim() || !raga.time.te.trim()) fail(`Hindustani raga ${raga.id}: missing time`);
}

for (const tala of talas) {
  if (!tala.name.en.trim() || !tala.name.te.trim()) fail(`tala ${tala.id}: missing name`);
  if (!Number.isFinite(tala.matras) || tala.matras <= 0) fail(`tala ${tala.id}: invalid matras`);
}

console.log(
  `Data: ${keerthanas.length} keerthanas · ${carnaticRagas.length} Carnatic ragas · ` +
    `${hindustaniRagas.length} Hindustani ragas · ${talas.length} talas · ${tags.length} tags`,
);
for (const warning of warnings) console.warn(`warning: ${warning}`);
if (errors.length) {
  for (const error of errors) console.error(`error: ${error}`);
  process.exit(1);
}
console.log('Data validation passed.');
