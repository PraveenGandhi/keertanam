export type Lang = 'en' | 'te';
export type ScriptMode = 'both' | 'telugu' | 'latin';
export type VerseLabel = 'pallavi' | 'anupallavi' | 'charanam';

export interface BilingualText {
  en: string;
  te: string;
}

export interface Verse {
  label?: VerseLabel;
  te: string[];
  latin: string[];
}

export interface AudioLink {
  label: string;
  url: string;
  artist?: string;
}

export interface RagaSetting {
  ragaId: string;
  talaId: string;
  /** Musician who set this version to music or made it widely known. */
  tunedBy?: string;
  source?: string;
  note?: BilingualText;
}

export interface Keerthana {
  id: string;
  titleTe: string;
  titleLatin: string;
  tags: string[];
  verses: Verse[];
  settings: RagaSetting[];
  notes?: BilingualText;
  source?: string;
  audio?: AudioLink[];
  popular?: boolean;
}

export interface CarnaticRaga {
  id: string;
  nameTe: string;
  nameLatin: string;
  melakarta: number | null;
  janyaOf?: string;
  arohanam: string;
  avarohanam: string;
  phrases: string[];
  description: BilingualText;
}

export interface HindustaniRaga {
  id: string;
  nameLatin: string;
  nameTe: string;
  nameHi: string;
  thaat: string;
  aroh: string;
  avroh: string;
  vadi: string;
  samvadi: string;
  pakad: string[];
  time: BilingualText;
  description: BilingualText;
}

export interface Tala {
  id: string;
  name: BilingualText;
  matras: number;
  angas: string;
  description: BilingualText;
}

export interface Tag {
  id: string;
  en: string;
  te: string;
}
