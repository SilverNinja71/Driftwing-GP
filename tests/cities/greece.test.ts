import { describe, it } from 'vitest';
import type { Spec } from '../../src/cities/greece/spec/assert';
import { SPECS as P1 } from '../../src/cities/greece/spec/p1';
import { SPECS as P2 } from '../../src/cities/greece/spec/p2';
import { SPECS as P3 } from '../../src/cities/greece/spec/p3';
import { SPECS as P4 } from '../../src/cities/greece/spec/p4';
import { SPECS as P5 } from '../../src/cities/greece/spec/p5';
import { SPECS as P6 } from '../../src/cities/greece/spec/p6';
import { SPECS as P7 } from '../../src/cities/greece/spec/p7';
import { SPECS as P8 } from '../../src/cities/greece/spec/p8';

// Helionisos: each build package's acceptance checks live in src/cities/greece/spec/pN.ts as plain
// data, so each package edits only its own spec file and this file never changes (CITY.md 2.1).

const block = (name: string, specs: Spec[]) =>
  describe(name, () => {
    if (!specs.length) it.todo('no checks yet');
    for (const s of specs) it(s.name, s.run, s.timeout);
  });

block('P1 ground, routes and events', P1);
block('P2 look core and the Akropolis', P2);
block('P3 theatre, east and cape sites', P3);
block('P4 villages', P4);
block('P5 harbour and crowds', P5);
block('P6 nature', P6);
block('P7 sky, sea and light', P7);
block('P8 assembly', P8);
