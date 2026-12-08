// Package P8's acceptance checks (CITY.md 15, P8): the assembled city. Each entry throws on a miss.

import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, all, type Spec } from './assert';
import { EVENTS, CHAMPIONSHIPS } from '../events';
import { RADIO, PENDING_RADIO } from '../radio';
import { greece } from '../index';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

export const SPECS: Spec[] = [
  {
    name: 'medal targets: races set only a Zenith time, the sunset rises bronze to Zenith, the drift falls',
    run: () => {
      for (const e of EVENTS) {
        const t = e.targets;
        check(t.length === 4, `${e.id} has four targets`);
        if (e.type === 'sprint' || e.type === 'circuit') check(t[0] === 0 && t[1] === 0 && t[2] === 0 && t[3] > 60000, `${e.id} race targets`);
        if (e.type === 'sunset') check(t[0] > t[1] && t[1] > t[2] && t[2] > t[3], `${e.id} times shrink towards Zenith`);
        if (e.type === 'drift') check(t[0] < t[1] && t[1] < t[2] && t[2] < t[3], `${e.id} scores grow towards Zenith`);
      }
    },
  },
  {
    name: 'the city is assembled: the Helionisos Cup holds all five events, the first event is Skala at Dawn',
    run: () => {
      check(greece.id === 'greece' && greece.firstEvent === 'greece-skala-dawn', 'first event');
      check(CHAMPIONSHIPS.length === 1 && CHAMPIONSHIPS[0].name === 'Helionisos Cup', 'cup name');
      check(CHAMPIONSHIPS[0].events.length === 5, 'five events in the cup');
      check(greece.credits.length >= 1, 'credits row');
    },
  },
  {
    name: 'radio: every line has a unique id, a speaker and plain text; no danger_ lines yet',
    run: () => {
      const ids = new Set<string>();
      for (const [key, lines] of [...Object.entries(RADIO), ...Object.entries(PENDING_RADIO)]) {
        check(!key.startsWith('danger_'), `${key}: danger lines wait for R12`);
        all(lines, (l) => {
          check(!ids.has(l.id), `${l.id} is unique`); ids.add(l.id);
          check(l.who.length > 0 && l.text.length > 0, `${l.id} has a speaker and text`);
        });
      }
      check(ids.size >= 20, 'at least 20 lines');
    },
  },
  {
    name: 'committed shots: at most 8 JPEGs, each at most 300 kB',
    run: () => {
      const dir = join(ROOT, 'docs/cities/greece/shots');
      const files = readdirSync(dir);
      check(files.length <= 8, `${files.length} shots`);
      all(files, (f) => {
        check(f.endsWith('.jpg'), `${f} is a JPEG`);
        check(statSync(join(dir, f)).size <= 300 * 1024, `${f} is at most 300 kB`);
      });
    },
  },
];
