// The Driftwing GP garage: original cars named after seabirds.
// Each suggests a class without copying any real car.

export type CarClass = 'D' | 'C' | 'B' | 'A' | 'X';
export type Drive = 'RWD' | 'AWD' | 'FWD';

/** Body cross-section station: [u, bottom, shoulder, belt, crown, roof, halfW, cabW]
 *  u: 0 = nose, 1 = tail. Heights in metres above the ground at rest.
 *  roof = crown where there is no cabin. halfW and cabW are fractions of half the width. */
export type Station = [number, number, number, number, number, number, number, number];

export interface CarDef {
  id: string;
  name: string;
  cls: CarClass;
  blurb: string;
  price: number;
  length: number;
  width: number;
  axleF: number; // u of the front axle
  axleR: number; // u of the rear axle
  wheelR: number;
  tyreW: number;
  stations: Station[];
  wing: 'none' | 'duck' | 'big' | 'swan';
  lights: 'bar' | 'pods' | 'round';
  exhausts: number;
  flares: boolean;
  intakes: boolean;
  roofScoop?: boolean;
  rallyLights?: boolean;
  /** battery and motors: flat torque, one gear, no exhaust, a whine instead of an engine note */
  electric?: boolean;
  physics: {
    mass: number;
    powerKW: number;
    redline: number;
    idle: number;
    gears: number[];
    final: number;
    drive: Drive;
    grip: number;
    frontWeight: number; // 0..1
    cgHeight: number;
    drag: number; // P = drag * v^3 at top speed
    downforce: number; // extra grip per (m/s)^2
    steerLock: number; // radians
    brake: number; // m/s^2 at full brake (dry)
    driftiness: number; // 0..1: how readily the rear steps out
  };
  /** cylinders 0 for an electric car */
  sound: { cylinders: number; character: number; turbo: boolean };
  paint: string;
  accent: string;
}

export const CARS: CarDef[] = [
  {
    id: 'puffin', name: 'Puffin', cls: 'D', blurb: 'A boxy little rally hatch that slides like a dream.', price: 0,
    length: 3.95, width: 1.8, axleF: 0.17, axleR: 0.80, wheelR: 0.31, tyreW: 0.22,
    stations: [
      [0.0, 0.26, 0.48, 0.62, 0.64, 0.64, 0.82, 0],
      [0.03, 0.2, 0.5, 0.72, 0.75, 0.75, 0.95, 0],
      [0.12, 0.2, 0.52, 0.8, 0.84, 0.84, 1.0, 0],
      [0.28, 0.2, 0.54, 0.86, 0.9, 0.92, 1.0, 0.8],
      [0.4, 0.2, 0.55, 0.9, 0.94, 1.36, 1.0, 0.8],
      [0.6, 0.2, 0.56, 0.92, 0.96, 1.4, 1.0, 0.79],
      [0.85, 0.22, 0.57, 0.94, 0.98, 1.34, 1.0, 0.76],
      [0.96, 0.27, 0.58, 0.95, 0.98, 1.12, 0.98, 0.7],
      [1.0, 0.34, 0.58, 0.94, 0.96, 0.96, 0.95, 0],
    ],
    wing: 'duck', lights: 'round', exhausts: 1, flares: true, intakes: false, roofScoop: true, rallyLights: true,
    physics: { mass: 1080, powerKW: 165, redline: 7600, idle: 900, gears: [3.4, 2.3, 1.7, 1.32, 1.06, 0.88], final: 4.1, drive: 'AWD', grip: 1.0, frontWeight: 0.58, cgHeight: 0.52, drag: 0.82, downforce: 0.00008, steerLock: 0.58, brake: 10.5, driftiness: 0.75 },
    sound: { cylinders: 4, character: 0.35, turbo: true },
    paint: '#1d5fd1', accent: '#f4f1ea',
  },
  {
    id: 'kittiwake', name: 'Kittiwake', cls: 'D', blurb: 'A featherweight hardtop roadster. Small engine, big grin.', price: 9000,
    length: 3.9, width: 1.72, axleF: 0.17, axleR: 0.8, wheelR: 0.3, tyreW: 0.21,
    stations: [
      [0.0, 0.24, 0.4, 0.52, 0.53, 0.53, 0.76, 0],
      [0.03, 0.17, 0.43, 0.6, 0.62, 0.62, 0.93, 0],
      [0.14, 0.16, 0.46, 0.68, 0.71, 0.71, 1.0, 0],
      [0.4, 0.16, 0.48, 0.74, 0.77, 0.78, 1.0, 0.72],
      [0.52, 0.16, 0.48, 0.76, 0.79, 1.2, 0.98, 0.7],
      [0.66, 0.16, 0.5, 0.78, 0.81, 1.18, 1.0, 0.68],
      [0.78, 0.17, 0.52, 0.8, 0.83, 0.92, 1.0, 0.6],
      [0.92, 0.2, 0.54, 0.8, 0.83, 0.83, 0.97, 0],
      [1.0, 0.3, 0.54, 0.78, 0.8, 0.8, 0.9, 0],
    ],
    wing: 'duck', lights: 'round', exhausts: 2, flares: false, intakes: false,
    physics: { mass: 960, powerKW: 135, redline: 7400, idle: 850, gears: [3.5, 2.4, 1.8, 1.4, 1.12, 0.92], final: 4.0, drive: 'RWD', grip: 1.0, frontWeight: 0.5, cgHeight: 0.46, drag: 0.72, downforce: 0.00005, steerLock: 0.6, brake: 10.8, driftiness: 0.85 },
    sound: { cylinders: 4, character: 0.45, turbo: false },
    paint: '#ff6f3c', accent: '#f4f1ea',
  },
  {
    id: 'shearwater', name: 'Shearwater', cls: 'C', blurb: 'A long-bonnet grand tourer built for coast roads.', price: 18000,
    length: 4.6, width: 1.92, axleF: 0.2, axleR: 0.76, wheelR: 0.34, tyreW: 0.26,
    stations: [
      [0.0, 0.24, 0.42, 0.55, 0.56, 0.56, 0.78, 0],
      [0.03, 0.18, 0.45, 0.64, 0.66, 0.66, 0.94, 0],
      [0.15, 0.16, 0.48, 0.72, 0.76, 0.76, 1.0, 0],
      [0.38, 0.16, 0.5, 0.78, 0.82, 0.84, 1.0, 0.74],
      [0.5, 0.16, 0.5, 0.8, 0.84, 1.26, 0.99, 0.73],
      [0.62, 0.16, 0.52, 0.82, 0.86, 1.26, 1.0, 0.72],
      [0.78, 0.17, 0.53, 0.84, 0.88, 1.0, 1.0, 0.62],
      [0.92, 0.2, 0.55, 0.84, 0.88, 0.88, 0.97, 0],
      [1.0, 0.3, 0.55, 0.82, 0.84, 0.84, 0.9, 0],
    ],
    wing: 'duck', lights: 'bar', exhausts: 4, flares: false, intakes: false,
    physics: { mass: 1480, powerKW: 330, redline: 7200, idle: 750, gears: [3.2, 2.2, 1.65, 1.3, 1.05, 0.86, 0.72], final: 3.4, drive: 'RWD', grip: 1.04, frontWeight: 0.52, cgHeight: 0.48, drag: 0.78, downforce: 0.00012, steerLock: 0.55, brake: 11, driftiness: 0.6 },
    sound: { cylinders: 8, character: 0.75, turbo: false },
    paint: '#1f6b52', accent: '#e8d7a8',
  },
  {
    id: 'cormorant', name: 'Cormorant', cls: 'C', blurb: 'Wide, loud and proud. A muscle coupe that loves a slide.', price: 16000,
    length: 4.75, width: 1.98, axleF: 0.19, axleR: 0.77, wheelR: 0.35, tyreW: 0.29,
    stations: [
      [0.0, 0.3, 0.5, 0.66, 0.67, 0.67, 0.86, 0],
      [0.03, 0.22, 0.52, 0.72, 0.74, 0.74, 0.97, 0],
      [0.18, 0.2, 0.54, 0.8, 0.84, 0.84, 1.0, 0],
      [0.4, 0.2, 0.55, 0.84, 0.88, 0.9, 1.0, 0.76],
      [0.52, 0.2, 0.55, 0.86, 0.9, 1.3, 0.99, 0.74],
      [0.66, 0.2, 0.56, 0.88, 0.92, 1.24, 1.0, 0.72],
      [0.8, 0.21, 0.57, 0.9, 0.94, 0.98, 1.0, 0.6],
      [0.93, 0.24, 0.58, 0.9, 0.93, 0.93, 0.98, 0],
      [1.0, 0.32, 0.58, 0.88, 0.9, 0.9, 0.94, 0],
    ],
    wing: 'duck', lights: 'pods', exhausts: 2, flares: true, intakes: false, roofScoop: false,
    physics: { mass: 1620, powerKW: 360, redline: 6600, idle: 700, gears: [3.0, 2.0, 1.5, 1.2, 1.0, 0.8], final: 3.55, drive: 'RWD', grip: 0.98, frontWeight: 0.54, cgHeight: 0.52, drag: 0.9, downforce: 0.00006, steerLock: 0.57, brake: 10.2, driftiness: 0.9 },
    sound: { cylinders: 8, character: 0.95, turbo: false },
    paint: '#e8a020', accent: '#15171b',
  },
  {
    id: 'gannet', name: 'Gannet', cls: 'B', blurb: 'A mid-engine sports car: light, sharp, honest.', price: 32000,
    length: 4.4, width: 1.95, axleF: 0.2, axleR: 0.78, wheelR: 0.34, tyreW: 0.27,
    stations: [
      [0.0, 0.2, 0.34, 0.42, 0.43, 0.43, 0.72, 0],
      [0.03, 0.14, 0.36, 0.5, 0.52, 0.52, 0.92, 0],
      [0.14, 0.13, 0.4, 0.6, 0.63, 0.63, 1.0, 0],
      [0.3, 0.13, 0.43, 0.7, 0.73, 0.76, 1.0, 0.68],
      [0.44, 0.13, 0.45, 0.76, 0.79, 1.17, 0.98, 0.66],
      [0.58, 0.13, 0.47, 0.8, 0.83, 1.16, 0.99, 0.64],
      [0.72, 0.14, 0.5, 0.86, 0.9, 1.0, 1.0, 0.5],
      [0.88, 0.16, 0.52, 0.88, 0.92, 0.92, 1.0, 0],
      [1.0, 0.3, 0.54, 0.86, 0.88, 0.88, 0.93, 0],
    ],
    wing: 'swan', lights: 'bar', exhausts: 2, flares: false, intakes: true,
    physics: { mass: 1300, powerKW: 420, redline: 8400, idle: 950, gears: [3.3, 2.3, 1.75, 1.4, 1.15, 0.97, 0.84], final: 3.7, drive: 'RWD', grip: 1.1, frontWeight: 0.42, cgHeight: 0.44, drag: 0.76, downforce: 0.0002, steerLock: 0.54, brake: 12, driftiness: 0.55 },
    sound: { cylinders: 6, character: 0.55, turbo: true },
    paint: '#f2f0ea', accent: '#d9342b',
  },
  {
    id: 'skua', name: 'Skua', cls: 'B', blurb: 'A cab-forward track special with a screaming V10 and a wing like a table.', price: 38000,
    length: 4.3, width: 2.0, axleF: 0.2, axleR: 0.79, wheelR: 0.34, tyreW: 0.29,
    stations: [
      [0.0, 0.16, 0.26, 0.32, 0.33, 0.33, 0.6, 0],
      [0.025, 0.11, 0.29, 0.4, 0.42, 0.42, 0.86, 0],
      [0.1, 0.1, 0.33, 0.5, 0.53, 0.53, 0.98, 0],
      [0.2, 0.1, 0.37, 0.6, 0.63, 0.66, 1.0, 0.64],
      [0.33, 0.1, 0.41, 0.7, 0.73, 1.1, 0.97, 0.6],
      [0.47, 0.1, 0.44, 0.75, 0.78, 1.1, 0.97, 0.56],
      [0.6, 0.11, 0.48, 0.84, 0.88, 0.98, 1.0, 0.44],
      [0.76, 0.12, 0.51, 0.92, 0.96, 0.96, 1.0, 0],
      [0.92, 0.15, 0.54, 0.96, 0.99, 0.99, 0.99, 0],
      [1.0, 0.3, 0.54, 0.95, 0.97, 0.97, 0.94, 0],
    ],
    wing: 'big', lights: 'pods', exhausts: 2, flares: true, intakes: true, roofScoop: true,
    physics: { mass: 1150, powerKW: 400, redline: 8600, idle: 1050, gears: [3.2, 2.3, 1.78, 1.42, 1.17, 0.98, 0.85], final: 3.8, drive: 'RWD', grip: 1.12, frontWeight: 0.42, cgHeight: 0.4, drag: 0.82, downforce: 0.00026, steerLock: 0.55, brake: 12.8, driftiness: 0.5 },
    sound: { cylinders: 10, character: 0.7, turbo: false },
    paint: '#15171b', accent: '#e8a020',
  },
  {
    id: 'albatross', name: 'Albatross', cls: 'A', blurb: 'A wedge-shaped hypercar with a wing for every occasion.', price: 0,
    length: 4.62, width: 2.04, axleF: 0.205, axleR: 0.79, wheelR: 0.355, tyreW: 0.3,
    stations: [
      [0.0, 0.17, 0.26, 0.33, 0.34, 0.34, 0.62, 0],
      [0.025, 0.12, 0.29, 0.42, 0.44, 0.44, 0.88, 0],
      [0.1, 0.11, 0.33, 0.52, 0.55, 0.55, 0.99, 0],
      [0.24, 0.11, 0.37, 0.64, 0.66, 0.68, 1.0, 0.62],
      [0.4, 0.11, 0.41, 0.72, 0.74, 1.1, 0.97, 0.6],
      [0.52, 0.11, 0.44, 0.76, 0.78, 1.1, 0.97, 0.58],
      [0.66, 0.12, 0.48, 0.84, 0.87, 1.0, 1.0, 0.48],
      [0.8, 0.13, 0.5, 0.9, 0.93, 0.93, 1.0, 0],
      [0.93, 0.16, 0.52, 0.92, 0.94, 0.94, 0.99, 0],
      [1.0, 0.3, 0.52, 0.9, 0.91, 0.91, 0.93, 0],
    ],
    wing: 'big', lights: 'bar', exhausts: 2, flares: false, intakes: true,
    physics: { mass: 1360, powerKW: 560, redline: 8800, idle: 1000, gears: [3.1, 2.2, 1.7, 1.38, 1.15, 0.98, 0.85], final: 3.45, drive: 'AWD', grip: 1.16, frontWeight: 0.44, cgHeight: 0.42, drag: 0.8, downforce: 0.00028, steerLock: 0.52, brake: 13, driftiness: 0.6 },
    sound: { cylinders: 8, character: 0.6, turbo: true },
    paint: '#d9342b', accent: '#15171b',
  },
  {
    id: 'petrel', name: 'Petrel', cls: 'A', blurb: 'An electric hypercar: silent, savage, and all torque from a standstill.', price: 65000,
    length: 4.75, width: 2.02, axleF: 0.2, axleR: 0.78, wheelR: 0.36, tyreW: 0.3,
    stations: [
      [0.0, 0.17, 0.25, 0.31, 0.32, 0.32, 0.6, 0],
      [0.025, 0.12, 0.28, 0.39, 0.41, 0.41, 0.86, 0],
      [0.1, 0.11, 0.32, 0.48, 0.51, 0.51, 0.98, 0],
      [0.26, 0.11, 0.36, 0.6, 0.63, 0.65, 1.0, 0.56],
      [0.4, 0.11, 0.4, 0.68, 0.71, 1.08, 0.97, 0.5],
      [0.52, 0.11, 0.42, 0.72, 0.75, 1.07, 0.97, 0.48],
      [0.66, 0.12, 0.46, 0.78, 0.81, 0.95, 1.0, 0.4],
      [0.82, 0.13, 0.48, 0.82, 0.85, 0.85, 1.0, 0],
      [0.94, 0.16, 0.5, 0.82, 0.84, 0.84, 0.97, 0],
      [1.0, 0.28, 0.49, 0.78, 0.8, 0.8, 0.88, 0],
    ],
    wing: 'swan', lights: 'bar', exhausts: 0, flares: false, intakes: false, electric: true,
    physics: { mass: 1700, powerKW: 600, redline: 15000, idle: 0, gears: [1.0], final: 6.0, drive: 'AWD', grip: 1.18, frontWeight: 0.47, cgHeight: 0.38, drag: 0.7, downforce: 0.00024, steerLock: 0.52, brake: 13.2, driftiness: 0.45 },
    sound: { cylinders: 0, character: 0.2, turbo: false },
    paint: '#9aa3ad', accent: '#33a6d6',
  },
];

export const CAR_BY_ID: Record<string, CarDef> = Object.fromEntries(CARS.map((c) => [c.id, c]));

export const CLASS_LABEL: Record<CarClass, string> = { D: 'Street', C: 'Grand Touring', B: 'Sport', A: 'Hyper', X: 'Joke' };

export const PAINTS = ['#d9342b', '#1d5fd1', '#e8a020', '#1f6b52', '#f2f0ea', '#15171b', '#7a3cc2', '#33a6d6', '#ff6f3c', '#9aa3ad', '#c2185b', '#2e7d32'];
