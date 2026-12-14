# Annamayya Keerthana Library

A static, installable library of Tallapaka Annamacharya keerthanas with Telugu lyrics,
roman transliteration, raga and tala reference, and a companion catalogue of Hindustani ragas.

The app is rendered as individual HTML pages at build time and navigated with **Unpoly**.
All client-side behaviour — raga/tala popups, script and font controls, filters, search,
performance view, theme — is **Alpine.js**. There is no runtime server, database, Drive
connection or Firebase project. Everything ships in the repository and on GitHub Pages.

## What is included

- **100 keerthanas** with Telugu text and a working roman transliteration.
- **120 raga settings** for those songs: 20 keerthanas carry more than one raga/tala setting,
  with the musician associated with that version (`tunedBy`).
- **68 Carnatic ragas** with melakarta/janya information, arohanam, avarohanam and key phrases.
- **31 Hindustani ragas** with thaat, aroh, avroh, vadi, samvadi, pakad and time of day.
- **8 talas** with matras and angas.
- English and Telugu interfaces (`/` and `/te/`), full-text search over both scripts, tag filters,
  print layout, full-screen performance view, light/dark themes and PWA offline support.

A raga, tala or keerthana detail popup opens from any chip or card. The reader keeps the lyrics
as the main column; metadata stays compact above them.

## Commands

```bash
npm install
npm run dev       # client watcher + page exporter + local preview on :4173
npm run build     # validate data, typecheck, bundle client, export every page to dist/
npm run preview   # serve the exported dist/ on :4173
npm run validate  # data integrity checks only
npm run typecheck # client and build/server type checks
```

Stop `npm run dev` before running `npm run build`; the Vite watcher holds the project's build lock.

`npm run dev` runs three processes with `concurrently`: Vite rebuilds the client bundle,
`tsx watch` re-renders the static pages, and a tiny local preview server serves `dist/`.
The preview server is development tooling only; production is plain static files.

## GitHub Pages

`.github/workflows/pages.yml` builds and deploys `dist/` on every push to `main`.

1. Push the repository to GitHub.
2. **Settings → Pages → Source: GitHub Actions**.
3. Run the workflow.

The workflow sets `BASE_PATH=/<repository-name>` so asset and page links work under
`https://<user>.github.io/<repository-name>/`. For a user/organisation site or a custom domain,
change that environment value to the correct prefix (or leave it empty for the domain root).

Build locally with a prefix the same way:

```bash
BASE_PATH=/annamacharya-keerthanas npm run build
BASE_PATH=/annamacharya-keerthanas npm run preview
```

## Data

All content is JSON in `src/data/`:

```
src/data/keerthanas.json       songs, verses, tags, raga settings
src/data/ragas-carnatic.json   Carnatic ragas
src/data/ragas-hindustani.json Hindustani ragas
src/data/talas.json            tala reference
src/data/tags.json             controlled tag vocabulary
```

### Keerthana shape

```json
{
  "id": "bhavayami-gopalabalam",
  "titleTe": "భావయామి గోపాలబాలం",
  "titleLatin": "Bhavayami gopalabalam (Bhaavayaami gopaalabaalam)",
  "tags": ["bhakti", "praise"],
  "settings": [
    {
      "ragaId": "yamunakalyani",
      "talaId": "khanda-chapu",
      "tunedBy": "M. S. Subbulakshmi",
      "source": "https://annamayya-u.blogspot.com/..."
    }
  ],
  "verses": [
    { "label": "pallavi", "te": ["..."], "latin": ["..."] },
    { "label": "charanam", "te": ["..."], "latin": ["..."] }
  ],
  "source": "https://annamayya-u.blogspot.com/..."
}
```

`settings` is an array because a padam can be sung in different ragas by different musicians.
The first setting is the default shown in lists and print; the reader shows a **Raga settings**
selector when there is more than one. `tunedBy` records the musician associated with that
version. If a lyric source gives a different raga for the same padam, both settings are kept.

Raga IDs must exist in `ragas-carnatic.json`, and tala IDs in `talas.json`.
`npm run validate` checks IDs, references, bilingual fields, duplicate settings and verse lines.

### Ragas and talas

Carnatic raga entries use `arohanam`/`avarohanam` strings such as `S R2 G3 M1 P D2 N3 Ṡ`;
Hindustani entries use `aroh`/`avroh` with `S R G M′ P D N S′` (uppercase shuddha,
lowercase komal, `M′` tivra madhyam). Key phrases and pakad are short sargam phrases.

The raga phrases are a compact reference, not a complete lakshana. Traditions differ,
especially for vadi/samvadi and for the treatment of rare ragas.

## Search and indexing

Search runs in the browser over all titles, raga and tala names, tags, settings, and lyrics in
both scripts. It folds Telugu vowel signs and common roman variants (`aa/ee/oo`, `sh/s`, `th/t`,
etc.) so a query typed with a different transliteration still matches. There is no separate
index file; the searchable text is in the client bundle and is cached for offline use.

## Content sources

- Lyrics: public-domain padams of Tallapaka Annamacharya, from the
  [Annamayya lyrics archive](https://annamayya-u.blogspot.com/) and the
  [Annamacharya Samkirtanalu archive](https://annamacharya-lyrics.blogspot.com/).
- Raga and tala metadata: the [karnatik.com Annamacharya catalogue](https://www.karnatik.com/co1010.shtml)
  and [karnatik raga reference](https://www.karnatik.com/ragas.shtml), with the TTD padashitya
  index as a secondary check.
- Named renditions in `tunedBy` are the versions documented by the source or widely known
  recordings; they are attributions for the raga setting, not claims about who wrote the lyrics.

Annamacharya wrote the padams. `tunedBy` is the musician associated with a particular
raga setting or recorded version; it does not mean they composed the text.

## Project layout

```
src/client.ts                 Alpine stores/components, Unpoly wiring, search UI
src/search.ts                 bilingual search normalization and scoring
src/info.ts                   raga/tala/keerthana popups
src/i18n.ts                   English and Telugu UI strings
src/styles.css                screen, responsive, performance and print styles
src/data/                     all content
server/view.ts                builds each page's view model and renders Eta templates
server/templates/             layout and page templates
scripts/export-static.ts      writes every route to dist/
scripts/validate-data.ts      data integrity checks
scripts/serve-dist.ts         local static preview server
public/manifest.webmanifest   PWA manifest
public/sw.js                  offline shell and runtime cache
```

## Notes

- The romanization follows the source convention where available and a deterministic
  Telugu-to-roman transliteration elsewhere. It is meant for singing and searching, not for
  scholarly transliteration.
- The app has no runtime network calls: fonts are system fonts, there are no trackers, and the
  service worker caches the shell and visited pages.
- Print from a keerthana's toolbar, or use the performance view for a full-screen lyric sheet.
  Both respect the selected script and raga setting.
