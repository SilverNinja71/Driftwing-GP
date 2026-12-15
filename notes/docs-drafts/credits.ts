// The in-game credits (the same as CREDITS.md).

import { CITIES } from '../cities';
import { el, LOGO_SVG } from './dom';
import { Page } from './menu';

interface Section { title: string; lines: [string, string][] }

const SECTIONS: Section[] = [
  {
    title: 'Made by',
    lines: [
      ['Design, direction and production', 'SilverNinja71'],
      ['Code, technical art and game design', 'Claude (Anthropic), as the project’s engineer'],
    ],
  },
  {
    title: 'Made in Blender',
    lines: [
      ['Car body, trophy and garage turntable', 'The project’s own 3D models, made in Blender 5.3'],
    ],
  },
  {
    title: 'Made in code',
    lines: [
      ['Cars', 'Wheels, Driftwings and nitro flames, on the Blender body in your colours'],
      ...CITIES.flatMap((c) => c.credits),
      ['Sky, sea and weather', 'Shaders written for this game'],
      ['Engines, tyres, wind, crowd and interface sounds', 'Synthesised live with Web Audio'],
    ],
  },
  {
    title: 'AI tools',
    lines: [
      ['ElevenLabs', 'Radio voices of the crew chief and four rivals, to be made ahead of time (not in this build yet)'],
      ['', 'Nothing calls an AI service while you play, and no AI-made sound, picture or model is in this build.'],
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

  constructor(parent: HTMLElement, back: () => void) {
    this.page = new Page(parent, 'credits', 'Credits', back);
    const wrap = el('div', 'credits-wrap');
    this.art = el('div', 'credits-art', LOGO_SVG);
    const intro = el('p', 'credits-intro');
    intro.textContent = 'An original racing game made from scratch for OpenGame Game Jam #1, 3–18 December 2026. The tour visits real places and invented ones, but every route, event, car and character in it is original.';
    wrap.append(this.art, intro);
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
    lic.textContent = 'The game’s code is under the Mozilla Public License 2.0. CREDITS.md lists the libraries, fonts and tools, and SPONSOR_USAGE.md how the radio voices are made with ElevenLabs.';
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
