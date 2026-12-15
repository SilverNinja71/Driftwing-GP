import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { CITIES, ROUTE_ORDER } from '../src/cities';
import type { CityDef } from '../src/cities/types';
import { CREW_CHIEF, RIVALS } from '../src/game/roster';
import { RADIO } from '../src/game/radio';
import { findTrademarkedTerms, sanitizeOriginalIp } from '../scripts/sponsor/common';
import { DELIVERY, baseRadioGroup, deliveryTagFor, planVoiceJobs } from '../scripts/gen-voice';
import { planSfxJobs } from '../scripts/gen-sfx';
import { SHARED_RACE_DELIVERY, planMusicJobs } from '../scripts/gen-music';
import { planImageJobs } from '../scripts/gen-images';
import { planModelJobs } from '../scripts/gen-models';

const ROOT = path.resolve(import.meta.dirname, '..');
const TSX_BIN = path.join(ROOT, 'node_modules', '.bin', 'tsx');

const SECRET_SHAPED = [
  /\bsk_(?:live_|test_)?[A-Za-z0-9]{20,}/,
  /Bearer\s+[A-Za-z0-9._~+/-]{12,}/,
  /FAL_KEY/,
  /ELEVEN/,
  /MESHY/,
  /xi-api-key/i,
  /AIza[0-9A-Za-z_-]{30,}/,
];

function makeSyntheticCity(): CityDef {
  const land: CityDef['land'] = {
    height: () => 10,
    biome: () => 'canyon',
    trees: () => 0.3,
    noise: () => 0,
    seaLevel: 0,
    waters: [{ id: 'bay', kind: 'river', level: 0, colour: '#226688', calm: 0.3 }],
    waterAt: () => null,
    fine: () => false,
    ground: (_x, _z, _h, _ny, _rd, _t, out) => {
      out.r = 0.4; out.g = 0.3; out.b = 0.2; out.veg = 0.2; out.rock = 0.5; out.tone = 0.4;
    },
  };
  return {
    id: 'solis',
    name: 'Solis Coast',
    place: 'Redstone Bay',
    tagline: 'Race the canyon rim to the harbour light',
    land,
    routes: {
      'solis-ridge': () => ({
        id: 'solis-ridge',
        city: 'solis',
        name: 'Redstone Ridge',
        area: 'Sunspire Mesa',
        theme: 'mesas',
        land,
        closed: false,
        width: 12,
        barrier: 'wood',
        points: [{ x: 0, z: 0 }, { x: 0, z: 200 }, { x: 0, z: 400 }],
        driftZones: [{ from: 50, to: 180, name: 'Copper Switchbacks' }],
        wingGates: [{ launch: [0, 220], land: [0, 340] }],
      }),
      'solis-harbour': () => ({
        id: 'solis-harbour',
        city: 'solis',
        name: 'Harbour Quays',
        area: 'Old Wharf',
        theme: 'wharf',
        land,
        closed: true,
        width: 12,
        barrier: 'stone',
        points: [{ x: 0, z: 0 }, { x: 100, z: 0 }, { x: 100, z: 100 }, { x: 0, z: 100 }],
      }),
    },
    routeOrder: ['solis-ridge', 'solis-harbour'],
    events: [
      {
        id: 'solis-golden-rim',
        name: 'Golden Rim',
        type: 'sprint',
        route: 'solis-ridge',
        laps: 1,
        sweep: { from: 17.4, to: 19.2, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.2, fog: 0 }] },
        classes: ['A', 'B', 'C', 'D'],
        rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'],
        targets: [0, 0, 0, 90000],
        reward: 4000,
        blurb: 'Golden hour along Redstone Bay.',
      },
      {
        id: 'solis-harbour-night',
        name: 'Harbour Lights',
        type: 'circuit',
        route: 'solis-harbour',
        laps: 2,
        sweep: { from: 19.6, to: 21.2, weather: [{ t: 0, wet: 0.2, rain: 0.5, cloud: 0.6, fog: 0 }] },
        classes: ['A', 'B', 'C', 'D'],
        rivals: ['mags', 'nyx', 'dario', 'celeste', 'pia'],
        targets: [0, 0, 0, 120000],
        reward: 5000,
        blurb: 'Wet stone quays after dark.',
      },
    ],
    championships: [
      { id: 'solis-cup', name: 'Redstone Cup', blurb: 'Two events on the bay.', classes: ['A', 'B', 'C', 'D'], unlock: 0, events: ['solis-golden-rim', 'solis-harbour-night'], bonus: 10000 },
    ],
    firstEvent: 'solis-golden-rim',
    radio: {
      'glideClean_solis-ridge': [{ id: 'tess_solis_glide_1', who: 'tess', text: 'Clean across the mesa gap!' }],
      'win_solis-harbour-night': [{ id: 'tess_solis_win_1', who: 'tess', text: 'First on the quays!' }],
      respawn_solis: [{ id: 'tess_solis_reset_1', who: 'tess', text: 'Back on the canyon road.' }],
      passed_nyx_solis: [{ id: 'nyx_solis_pass_1', who: 'nyx', text: 'Watch the drop, sweetheart.' }],
    },
    sky: { keys: [{ h: 12, horizon: '#dfe8f0', zenith: '#3a78c9', away: '#c0d0e0', fog: '#c0d0e0', fogSun: '#e0e8ee', cloudLit: '#ffffff', cloudShade: '#a8b6c8' }] },
    water: { colour: '#1f5a70', wind: 0.3, calm: 0.1 },
    kit: {
      scenery: { kinds: ['pine'], radius: { pine: 2 }, shadowless: [], bands: {}, pick: () => 'pine', scale: () => 1, drop: () => 0 },
      props: { sizes: {}, wants: () => [] },
    },
    audio: {
      places: ['redstone_canyon', 'harbour_quays'],
      place: (r) => (r.theme === 'mesas' ? 'redstone_canyon' : 'harbour_quays'),
      beds: (r) => (r.theme === 'mesas' ? { water: 0.1, trees: 0.3 } : { water: 0.7, trees: 0.1 }),
    },
    credits: [['Redstone Bay', 'Synthetic city test fixture']],
  };
}

describe('sponsor dry-run planners across all World Tour cities', () => {
  it('applies ElevenLabs delivery tags dynamically to every city-scoped radio line', () => {
    const plan = planVoiceJobs({ model: 'eleven_v4' });
    const allRadioLines = Object.values(RADIO).flat();
    expect(plan.lines.length).toBe(allRadioLines.length);
    expect(new Set(plan.lines.map((l) => l.id)).size).toBe(plan.lines.length);

    for (const line of plan.lines) {
      const expectedBase = baseRadioGroup(line.group, CITIES);
      const expectedDelivery = DELIVERY[line.group] ?? DELIVERY[expectedBase];
      if (expectedDelivery) {
        expect(line.tag, `${line.id} (${line.group})`).toBe(`[${expectedDelivery}] `);
        expect(line.sent.startsWith(`[${expectedDelivery}] `), line.id).toBe(true);
      } else {
        expect(line.tag, `${line.id} (${line.group})`).toBe('');
      }
      expect(deliveryTagFor(line.group, 'eleven_multilingual_v2', CITIES)).toBe('');
    }

    // Spot-check city-scoped lines across multiple registered cities (Japan and Amazon)
    const byId = Object.fromEntries(plan.lines.map((l) => [l.id, l]));
    expect(byId.tess_jp_glide_gates_1.tag).toBe('[excited] ');
    expect(byId.tess_jp_gate_refused_1.tag).toBe('[sighs] ');
    expect(byId.mags_jp_pass_1.tag).toBe('[sarcastic] ');
    expect(byId.tess_amz_glide_1.tag).toBe('[excited] ');
    expect(byId.tess_amz_respawn_1.tag).toBe('[calm] ');
    expect(byId.tess_amz_night_win_1.tag).toBe('[excited] ');
    // Mags's flight line is a dry jab, not a cheer
    expect(byId.mags_flight_1.tag).toBe('[sarcastic] ');
    // the angle scope main.ts adds keeps the refusal's tag
    expect(byId.tess_gate_angle.baseGroup).toBe('gateRefused');
    expect(byId.tess_gate_angle.tag).toBe('[sighs] ');
  });

  it('plans ElevenLabs SFX beds for every place in CITIES plus all shared beds and one-shots', () => {
    const jobs = planSfxJobs(CITIES);
    const ids = new Set(jobs.map((j) => j.id));

    const expectedPlaces = [...new Set(CITIES.flatMap((c) => c.audio.places))];
    expect(expectedPlaces.length).toBeGreaterThanOrEqual(3);
    for (const place of expectedPlaces) {
      const id = `amb_${place}`;
      expect(ids.has(id), `missing ${id}`).toBe(true);
      const job = jobs.find((j) => j.id === id)!;
      expect(job.sound.loop).toBe(true);
      expect(job.sound.prompt.toLowerCase()).toContain('no music');
      expect(job.sound.prompt.toLowerCase()).toContain('no voices');
    }

    for (const shared of [
      'amb_night', 'amb_rain', 'amb_crowd', 'amb_glide',
      'sfx_wing_deploy', 'sfx_glide_land', 'sfx_gate_ready', 'sfx_crowd_win',
      'sfx_shutter', 'sfx_crowd_start', 'sfx_crowd_gate', 'sfx_crowd_flight',
    ]) {
      expect(ids.has(shared), `missing shared SFX ${shared}`).toBe(true);
    }
  });

  it('plans ElevenLabs world-tour music tracks aligned with CITIES and shared tempo/key tags', () => {
    const jobs = planMusicJobs(CITIES);
    expect(jobs.map((j) => j.id)).toEqual([
      'music_title', 'music_race_day', 'music_race_dusk', 'music_race_night', 'music_results',
    ]);
    for (const job of jobs) {
      expect(job.track.prompt).toContain('Instrumental only');
      if (job.id.startsWith('music_race_')) {
        expect(job.track.prompt).toContain(SHARED_RACE_DELIVERY);
      }
      if (job.id === 'music_title' || job.id === 'music_race_day' || job.id === 'music_race_night' || job.id === 'music_results') {
        for (const city of CITIES) {
          expect(job.track.prompt).toContain(city.place);
        }
      }
    }
  });

  it('plans fal.ai boot art, all character portraits, and a postcard for every route in CITIES', () => {
    const jobs = planImageJobs(CITIES);
    const ids = new Set(jobs.map((j) => j.id));

    expect(ids.has('boot')).toBe(true);
    expect(ids.has(`portrait_${CREW_CHIEF.id}`)).toBe(true);
    for (const rival of RIVALS) {
      expect(ids.has(`portrait_${rival.id}`), `missing portrait_${rival.id}`).toBe(true);
    }
    for (const routeId of ROUTE_ORDER) {
      const id = `postcard_${routeId}`;
      expect(ids.has(id), `missing ${id}`).toBe(true);
      const job = jobs.find((j) => j.id === id)!;
      expect(job.pic.w).toBe(1024);
      expect(job.pic.h).toBe(640);
      expect(job.pic.prompt).toContain('No text, no letters, no logos');
    }
  });

  it('plans Meshy models without touching public/models during planning', () => {
    const jobs = planModelJobs();
    expect(jobs.map((j) => j.id)).toContain('trophy');
    const trophy = jobs.find((j) => j.id === 'trophy')!;
    expect(trophy.prop.polys).toBe(12000);
    expect(trophy.prop.prompt).toContain('no text or logos');
  });

  it('automatically covers newly merged future cities without hardcoding', () => {
    const future = makeSyntheticCity();
    const expanded = [...CITIES, future];

    const voice = planVoiceJobs({ cities: expanded, model: 'eleven_v4' });
    const byId = Object.fromEntries(voice.lines.map((l) => [l.id, l]));
    expect(byId.tess_solis_glide_1.tag).toBe('[excited] ');
    expect(byId.tess_solis_win_1.tag).toBe('[excited] ');
    expect(byId.tess_solis_reset_1.tag).toBe('[calm] ');
    expect(byId.nyx_solis_pass_1.tag).toBe('[mischievously] ');

    const sfxIds = new Set(planSfxJobs(expanded).map((j) => j.id));
    expect(sfxIds.has('amb_redstone_canyon')).toBe(true);
    expect(sfxIds.has('amb_harbour_quays')).toBe(true);

    const music = planMusicJobs(expanded);
    expect(music.find((j) => j.id === 'music_race_day')!.track.prompt).toContain('Redstone Bay');

    const images = planImageJobs(expanded);
    const ridgeCard = images.find((j) => j.id === 'postcard_solis-ridge');
    const harbourCard = images.find((j) => j.id === 'postcard_solis-harbour');
    expect(ridgeCard?.pic.prompt).toContain('Sunspire Mesa');
    expect(ridgeCard?.pic.prompt).toContain('Copper Switchbacks');
    expect(ridgeCard?.pic.prompt).toContain('No text, no letters, no logos');
    expect(harbourCard?.pic.prompt).toContain('Old Wharf');
    expect(harbourCard?.pic.prompt).toContain('Redstone Bay');
  });

  it('enforces original-IP wording and zero secret-shaped strings across all prompts', () => {
    const fetchSpy = vi.fn(() => {
      throw new Error('Network call attempted during dry-run planning');
    });
    vi.stubGlobal('fetch', fetchSpy);
    try {
      const expanded = [...CITIES, makeSyntheticCity()];
      const allPrompts = [
        ...planVoiceJobs({ cities: expanded }).lines.map((l) => l.sent),
        ...planSfxJobs(expanded).flatMap((j) => [j.sound.prompt, j.sound.use]),
        ...planMusicJobs(expanded).flatMap((j) => [j.track.prompt, j.track.use]),
        ...planImageJobs(expanded).flatMap((j) => [j.pic.prompt, j.pic.use]),
        ...planModelJobs().flatMap((j) => [j.prop.prompt, j.prop.use]),
      ];

      for (const text of allPrompts) {
        expect(findTrademarkedTerms(text), text).toEqual([]);
        for (const re of SECRET_SHAPED) {
          expect(re.test(text), `secret pattern ${re} in ${text}`).toBe(false);
        }
      }
      expect(sanitizeOriginalIp('Race past Mount Fuji, Golden Gate Bridge, Empire State Building, and Formula 1 Ferrari'))
        .not.toMatch(/Mount Fuji|Golden Gate|Empire State|Formula 1|Ferrari/i);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('runs all five CLI --dry-run scripts with zero env keys and zero network calls', () => {
    const cleanEnv = { ...process.env };
    for (const k of ['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY', 'FAL_KEY', 'FAL_API_KEY', 'MESHY_API_KEY', 'MESHY_KEY']) {
      delete cleanEnv[k];
    }
    const scripts = [
      'scripts/gen-voice.ts',
      'scripts/gen-sfx.ts',
      'scripts/gen-music.ts',
      'scripts/gen-images.ts',
      'scripts/gen-models.ts',
    ];
    const preload = 'data:text/javascript,globalThis.fetch=()=>{throw new Error("Network forbidden in dry-run")};';
    for (const script of scripts) {
      const out = execFileSync(TSX_BIN, ['--import', preload, script, '--dry-run'], {
        cwd: ROOT,
        env: cleanEnv,
        encoding: 'utf8',
      });
      expect(out, script).toContain('dry run');
    }
  });
});
