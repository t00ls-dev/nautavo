import { describe, expect, it } from 'vitest';
import { partId } from '../src/languages';
import { builtPages, readPage, readRepoFile } from './repo-files';

// What the public site says of the project itself (docs/INTERFACE.md, What the
// public site says): the repository and its license are not a subject of it.
// The credits and licenses of others stay, in the help and in
// THIRD_PARTY_NOTICES.txt, which is not read here.

/** Every text the site publishes about itself, by name. The pages have their
 * metadata, structured data and text in both languages. */
const texts = [
  ...builtPages().map((file) => [file, readPage(file)]),
  ...[
    'src/seo.ts',
    'public/llms.txt',
    'public/manifest.webmanifest',
    'src/brand/social-card.svg',
  ].map((file) => [file, readRepoFile(file)]),
].map(([name, text]) => [name, text.replace(/\s+/g, ' ')]);

describe('public site', () => {
  it.each(texts)('%s has no link to the repository of Nautavo', (_, text) => {
    expect(text).not.toMatch(/github\.com\/[\w-]+\/nautavo\b/i);
    expect(text).not.toMatch(/t00ls-dev/i);
  });

  it.each(texts)('%s does not present Nautavo as open source', (_, text) => {
    // The apps of others that the help and a guide name are open source.
    expect(text).not.toMatch(
      /open[- ]source(?! apps such as OsmAnd|-(en|pt)\b)|código aberto(?! como OsmAnd)|código[^.<]{0,20} é aberto/i,
    );
    expect(text).not.toMatch(
      /opensource\.org|(under the|sob a|,) (MIT license|licença MIT)|MIT[- ]licensed|licensed under (the )?MIT|(source code|código-fonte) (on|no) GitHub|software livre/i,
    );
  });

  it.each(texts)(
    '%s promises no price and no use without account',
    (_, text) => {
      // Facts of the account (what is kept only after signing in) are allowed.
      expect(text).not.toMatch(
        /\bfree (to use|of charge|forever|route|planner|app)\b|\b(for|100%|is|always|completely) free\b|\bat no cost\b|isAccessibleForFree|"price"|priceCurrency|gr[aá]tis|gratuit[oa]|\bde graça\b|\bsem custos?\b/i,
      );
      expect(text).not.toMatch(
        /\bno (account|sign-?up|login|registration)\b|\b(works?|use it|usable|plan) without (an account|signing in)|(not|n't) need an account|optional account|account[^.<]{0,20} optional/i,
      );
      expect(text).not.toMatch(
        /(funciona|use|usar|planeje) sem (uma )?conta\b|sem (precisar de |criar )(uma )?conta\b|\bsem (cadastro|login)\b|precis[ao] (de|ter|criar) (uma )?conta|conta[^.<]{0,15} opcional/i,
      );
    },
  );

  it('keeps the credits, attributions and licenses of others', () => {
    const page = new DOMParser().parseFromString(
      readPage('help.html'),
      'text/html',
    );
    for (const language of ['en-US', 'pt-BR'] as const) {
      const article = page.getElementById(partId('help', language))!;
      const text = article.textContent.replace(/\s+/g, ' ');
      for (const credit of [
        'OpenStreetMap',
        'ODbL',
        'OpenMapTiles',
        'OpenFreeMap',
        'Terrain Tiles (Mapzen)',
        'EOX',
        'CC BY-NC-SA 4.0',
        'Open-Meteo',
        'CC BY 4.0',
        'Copernicus DEM GLO-90',
        'World Magnetic Model',
        'MapLibre GL JS',
        'maplibre-contour',
        'fflate',
        'OSRM',
        'Valhalla',
        'Nominatim',
        'Photon',
      ])
        expect(text, `${language}: ${credit}`).toContain(credit);
      for (const link of [
        './THIRD_PARTY_NOTICES.txt',
        'https://www.openstreetmap.org/copyright',
        'https://open-meteo.com/',
        'https://creativecommons.org/licenses/by/4.0/',
        // The privacy page says the help links to these.
        'https://operations.osmfoundation.org/policies/nominatim/',
        'https://openfreemap.org/tos/',
        'https://open-meteo.com/en/terms',
        'https://routing.openstreetmap.de/about.html',
      ])
        expect(
          article.querySelector(`a[href="${link}"]`),
          `${language}: ${link}`,
        ).not.toBeNull();
    }
  });
});
