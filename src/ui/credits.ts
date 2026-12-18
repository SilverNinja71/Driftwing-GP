// The in-game credits (the same as CREDITS.md).

import { CITIES } from '../cities';
import { el, button, LOGO_SVG } from './dom';
import { Page } from './menu';

interface Section { title: string; lines: [string, string][] }

const SECTIONS: Section[] = [
  {
    title: 'Made by',
    lines: [
      ['Design, direction and production', 'SilverNinja71 and Arjun Pandian'],
      ['Code, technical art and game design', 'Claude (Anthropic), as the project’s engineer'],
    ],
  },
  {
    title: 'Made in code',
    lines: [
      ['Cars', 'Built from cross-sections, with liveries painted at load time'],
      ...CITIES.flatMap((c) => c.credits),
      ['Sky, sea and weather', 'Shaders written for this game'],
      ['Engines, tyres, wind and interface sounds', 'Synthesised live with Web Audio'],
    ],
  },
  {
    title: 'Made ahead of time with AI tools',
    lines: [
      ['ElevenLabs', 'Crew chief and rival voices, sound effects, ambience and music'],
      ['fal.ai', 'Loading art, route postcards and portraits'],
      ['Meshy', 'Trackside landmarks and the trophy'],
      ['', 'Nothing calls an AI service while you play: every file ships with the game.'],
    ],
  },
  {
    title: 'Models',
    lines: [
      ['Formula car body', '“2026 Formula 1 Car” by Abu Saif (Sketchfab), CC BY 4.0. Simplified, repainted in the Driftwing livery and fitted with the game’s own wheels'],
      ['Shrine landmark', '“Ukiyo Sakura” by Blender IDK STH (Sketchfab), CC BY 4.0. Leaves thinned, jewellery removed and simplified for real-time'],
      ['Cherry trees', '“Old Tree”, made for Driftwing GP by Arjun Pandian with Google Gemini. Bark simplified, blossom rebuilt as puffs and flower cards, recoloured'],
    ],
  },
  {
    title: 'Music',
    lines: [
      ['Soundtrack', 'Original synthwave, synthesised in code for Driftwing GP (scripts/music)'],
    ],
  },
  {
    title: 'Libraries and fonts',
    lines: [
      ['three.js', 'MIT License'],
      ['postprocessing by Raoul van Rüschen', 'Zlib License'],
      ['Barlow and Barlow Condensed by Jeremy Tribby', 'SIL Open Font License 1.1'],
    ],
  },
  {
    title: 'Thanks',
    lines: [
      ['OpenGame Game Jam #1', 'For the excuse to build a world'],
      ['You', 'For driving it'],
    ],
  },
];

export class CreditsPage {
  readonly page: Page;
  private art: HTMLDivElement;

  constructor(parent: HTMLElement, back: () => void, trailer?: () => void) {
    this.page = new Page(parent, 'credits', 'Credits', back);
    const wrap = el('div', 'credits-wrap');
    this.art = el('div', 'credits-art', LOGO_SVG);
    const intro = el('p', 'credits-intro');
    intro.textContent = 'An original racing game made from scratch for OpenGame Game Jam #1, 3–18 December 2026. Every car, road, person and brand in it is invented.';
    wrap.append(this.art, intro);
    if (trailer) wrap.append(button('Watch trailer', 'btn credits-trailer', trailer));
    for (const s of SECTIONS) {
      const h = el('h2');
      h.textContent = s.title;
      const dl = el('dl');
      for (const [k, v] of s.lines) {
        const dt = el('dt');
        dt.textContent = k;
        const dd = el('dd');
        dd.textContent = v;
        dl.append(dt, dd);
      }
      wrap.append(h, dl);
    }
    const lic = el('p', 'credits-intro');
    lic.textContent = 'The game’s code is under the Mozilla Public License 2.0. CREDITS.md and SPONSOR_USAGE.md list every tool and file in detail.';
    wrap.append(lic);
    this.page.body.append(wrap);
  }

  /** Key art goes above the credits when it has been baked. */
  show(keyArt: string | null) {
    if (keyArt && !this.art.querySelector('img')) {
      const img = el('img');
      img.src = keyArt;
      img.alt = 'Driftwing GP key art';
      this.art.prepend(img);
      this.art.classList.add('with-art');
    }
    this.page.show();
    this.page.focusBack();
  }

  hide() {
    this.page.hide();
  }

  get visible() {
    return this.page.visible;
  }
}
