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
  lights: 'bar' | 'pods' | 'round' | 'y';
  exhausts: number;
  flares: boolean;
  intakes: boolean;
  aero?: boolean;
  /** open-wheel Formula One style racer: front wing, halo, side pods, exposed wishbones */
  f1?: boolean;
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
    id: 'puffin', name: 'Puffin F4', cls: 'D', blurb: 'A nimble junior formula racer with planted grip and quick turn-in.', price: 0,
    length: 4.45, width: 1.92, axleF: 0.19, axleR: 0.79, wheelR: 0.34, tyreW: 0.29,
    stations: [
      [0.0, 0.14, 0.24, 0.33, 0.35, 0.35, 0.4, 0],
      [0.08, 0.12, 0.27, 0.39, 0.41, 0.41, 0.42, 0],
      [0.2, 0.11, 0.31, 0.47, 0.5, 0.5, 0.44, 0],
      [0.33, 0.1, 0.35, 0.55, 0.59, 0.63, 0.48, 0.35],
      [0.45, 0.1, 0.39, 0.62, 0.66, 0.86, 0.76, 0.34],
      [0.58, 0.1, 0.43, 0.66, 0.7, 0.94, 0.78, 0.3],
      [0.72, 0.11, 0.45, 0.68, 0.73, 0.86, 0.7, 0.24],
      [0.85, 0.12, 0.46, 0.66, 0.7, 0.7, 0.62, 0],
      [0.95, 0.14, 0.45, 0.64, 0.68, 0.68, 0.6, 0],
      [1.0, 0.18, 0.45, 0.63, 0.66, 0.66, 0.58, 0],
    ],
    wing: 'swan', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 860, powerKW: 165, redline: 8200, idle: 1200, gears: [3.4, 2.35, 1.75, 1.36, 1.1, 0.9], final: 4.2, drive: 'RWD', grip: 1.18, frontWeight: 0.47, cgHeight: 0.36, drag: 0.82, downforce: 0.00032, steerLock: 0.58, brake: 12.2, driftiness: 0.65 },
    sound: { cylinders: 4, character: 0.45, turbo: true },
    paint: '#1d5fd1', accent: '#ffb020',
  },
  {
    id: 'kittiwake', name: 'Kittiwake F4', cls: 'D', blurb: 'A featherweight club open-wheeler built for tight apexes and fast slides.', price: 9000,
    length: 4.38, width: 1.9, axleF: 0.185, axleR: 0.79, wheelR: 0.335, tyreW: 0.28,
    stations: [
      [0.0, 0.14, 0.24, 0.33, 0.34, 0.34, 0.39, 0],
      [0.07, 0.12, 0.27, 0.38, 0.4, 0.4, 0.41, 0],
      [0.19, 0.11, 0.3, 0.46, 0.49, 0.49, 0.43, 0],
      [0.32, 0.1, 0.34, 0.54, 0.58, 0.62, 0.47, 0.34],
      [0.44, 0.1, 0.38, 0.61, 0.65, 0.84, 0.74, 0.33],
      [0.57, 0.1, 0.42, 0.65, 0.69, 0.92, 0.76, 0.29],
      [0.71, 0.11, 0.44, 0.67, 0.72, 0.84, 0.68, 0.24],
      [0.85, 0.12, 0.45, 0.65, 0.69, 0.69, 0.6, 0],
      [0.95, 0.14, 0.44, 0.63, 0.67, 0.67, 0.59, 0],
      [1.0, 0.18, 0.44, 0.62, 0.65, 0.65, 0.58, 0],
    ],
    wing: 'swan', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 810, powerKW: 150, redline: 8000, idle: 1100, gears: [3.5, 2.4, 1.8, 1.4, 1.12, 0.92], final: 4.15, drive: 'RWD', grip: 1.2, frontWeight: 0.46, cgHeight: 0.35, drag: 0.74, downforce: 0.00034, steerLock: 0.6, brake: 12.5, driftiness: 0.72 },
    sound: { cylinders: 4, character: 0.52, turbo: false },
    paint: '#ff6f3c', accent: '#15171b',
  },
  {
    id: 'shearwater', name: 'Shearwater F3', cls: 'C', blurb: 'A sleek V8 formula racer with long-legged speed and rock-steady aero.', price: 18000,
    length: 4.78, width: 1.98, axleF: 0.195, axleR: 0.795, wheelR: 0.35, tyreW: 0.31,
    stations: [
      [0.0, 0.14, 0.25, 0.34, 0.35, 0.35, 0.38, 0],
      [0.06, 0.12, 0.27, 0.38, 0.4, 0.4, 0.4, 0],
      [0.18, 0.11, 0.3, 0.46, 0.49, 0.49, 0.43, 0],
      [0.32, 0.1, 0.35, 0.55, 0.59, 0.63, 0.47, 0.34],
      [0.44, 0.1, 0.39, 0.62, 0.66, 0.86, 0.79, 0.34],
      [0.57, 0.1, 0.43, 0.66, 0.7, 0.95, 0.8, 0.3],
      [0.71, 0.11, 0.45, 0.68, 0.74, 0.88, 0.72, 0.24],
      [0.85, 0.12, 0.46, 0.66, 0.71, 0.71, 0.63, 0],
      [0.95, 0.14, 0.46, 0.65, 0.69, 0.69, 0.61, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.59, 0],
    ],
    wing: 'big', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 960, powerKW: 330, redline: 9200, idle: 1500, gears: [3.2, 2.25, 1.7, 1.35, 1.1, 0.92, 0.78], final: 3.75, drive: 'RWD', grip: 1.24, frontWeight: 0.46, cgHeight: 0.34, drag: 0.78, downforce: 0.0004, steerLock: 0.56, brake: 13.4, driftiness: 0.54 },
    sound: { cylinders: 8, character: 0.78, turbo: false },
    paint: '#1f6b52', accent: '#e8d7a8',
  },
  {
    id: 'cormorant', name: 'Cormorant F3', cls: 'C', blurb: 'A muscular wide-track open-wheeler with thunderous V8 torque.', price: 16000,
    length: 4.82, width: 2.02, axleF: 0.19, axleR: 0.795, wheelR: 0.355, tyreW: 0.32,
    stations: [
      [0.0, 0.14, 0.25, 0.35, 0.36, 0.36, 0.41, 0],
      [0.06, 0.12, 0.28, 0.39, 0.41, 0.41, 0.43, 0],
      [0.18, 0.11, 0.31, 0.47, 0.5, 0.5, 0.45, 0],
      [0.32, 0.1, 0.36, 0.56, 0.6, 0.64, 0.49, 0.35],
      [0.45, 0.1, 0.4, 0.63, 0.67, 0.87, 0.82, 0.35],
      [0.58, 0.1, 0.44, 0.67, 0.71, 0.96, 0.82, 0.31],
      [0.72, 0.11, 0.46, 0.69, 0.74, 0.88, 0.74, 0.25],
      [0.85, 0.12, 0.47, 0.67, 0.71, 0.71, 0.65, 0],
      [0.95, 0.14, 0.46, 0.65, 0.69, 0.69, 0.63, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.61, 0],
    ],
    wing: 'big', lights: 'y', exhausts: 2, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 1020, powerKW: 360, redline: 8600, idle: 1400, gears: [3.1, 2.15, 1.62, 1.28, 1.04, 0.86], final: 3.85, drive: 'RWD', grip: 1.22, frontWeight: 0.47, cgHeight: 0.35, drag: 0.88, downforce: 0.00038, steerLock: 0.57, brake: 13.0, driftiness: 0.68 },
    sound: { cylinders: 8, character: 0.92, turbo: false },
    paint: '#e8a020', accent: '#15171b',
  },
  {
    id: 'gannet', name: 'Gannet F2', cls: 'B', blurb: 'A razor-sharp turbocharged F2 car: high grip, quick rotation, lethal pace.', price: 32000,
    length: 4.86, width: 2.02, axleF: 0.195, axleR: 0.8, wheelR: 0.355, tyreW: 0.32,
    stations: [
      [0.0, 0.14, 0.25, 0.34, 0.35, 0.35, 0.38, 0],
      [0.06, 0.12, 0.27, 0.38, 0.4, 0.4, 0.4, 0],
      [0.18, 0.11, 0.3, 0.46, 0.49, 0.49, 0.42, 0],
      [0.32, 0.1, 0.35, 0.55, 0.59, 0.63, 0.46, 0.34],
      [0.44, 0.1, 0.39, 0.62, 0.66, 0.86, 0.78, 0.34],
      [0.56, 0.1, 0.43, 0.66, 0.7, 0.95, 0.8, 0.3],
      [0.7, 0.11, 0.45, 0.68, 0.74, 0.88, 0.72, 0.24],
      [0.84, 0.12, 0.46, 0.66, 0.71, 0.71, 0.64, 0],
      [0.94, 0.14, 0.46, 0.65, 0.69, 0.69, 0.62, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.6, 0],
    ],
    wing: 'swan', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 890, powerKW: 420, redline: 10500, idle: 1800, gears: [3.3, 2.35, 1.8, 1.44, 1.18, 0.99, 0.85], final: 4.15, drive: 'RWD', grip: 1.3, frontWeight: 0.45, cgHeight: 0.33, drag: 0.78, downforce: 0.00046, steerLock: 0.55, brake: 14.2, driftiness: 0.52 },
    sound: { cylinders: 6, character: 0.62, turbo: true },
    paint: '#f2f0ea', accent: '#d9342b',
  },
  {
    id: 'skua', name: 'Skua F2', cls: 'B', blurb: 'A dark-carbon V10 open-wheeler with monstrous downforce and a banshee howl.', price: 38000,
    length: 4.88, width: 2.04, axleF: 0.195, axleR: 0.8, wheelR: 0.355, tyreW: 0.33,
    stations: [
      [0.0, 0.14, 0.25, 0.34, 0.35, 0.35, 0.39, 0],
      [0.06, 0.12, 0.27, 0.38, 0.4, 0.4, 0.41, 0],
      [0.18, 0.11, 0.3, 0.46, 0.49, 0.49, 0.43, 0],
      [0.32, 0.1, 0.35, 0.55, 0.59, 0.63, 0.46, 0.34],
      [0.44, 0.1, 0.39, 0.62, 0.66, 0.86, 0.8, 0.34],
      [0.56, 0.1, 0.43, 0.66, 0.7, 0.96, 0.81, 0.3],
      [0.7, 0.11, 0.45, 0.68, 0.74, 0.88, 0.73, 0.24],
      [0.84, 0.12, 0.46, 0.66, 0.71, 0.71, 0.64, 0],
      [0.94, 0.14, 0.46, 0.65, 0.69, 0.69, 0.62, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.6, 0],
    ],
    wing: 'big', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 870, powerKW: 440, redline: 11200, idle: 2000, gears: [3.2, 2.3, 1.78, 1.42, 1.17, 0.98, 0.85], final: 4.3, drive: 'RWD', grip: 1.32, frontWeight: 0.45, cgHeight: 0.32, drag: 0.82, downforce: 0.0005, steerLock: 0.55, brake: 14.6, driftiness: 0.5 },
    sound: { cylinders: 10, character: 0.78, turbo: false },
    paint: '#15171b', accent: '#e8a020',
  },
  {
    id: 'albatross', name: 'Albatross GP', cls: 'A', blurb: 'Your flagship ground-effect F1 racer: razor aero, V12 scream and glued-down traction.', price: 0,
    length: 4.98, width: 2.04, axleF: 0.195, axleR: 0.8, wheelR: 0.36, tyreW: 0.34,
    stations: [
      [0.0, 0.14, 0.25, 0.34, 0.35, 0.35, 0.38, 0],
      [0.06, 0.12, 0.27, 0.38, 0.4, 0.4, 0.4, 0],
      [0.18, 0.11, 0.3, 0.46, 0.49, 0.49, 0.42, 0],
      [0.32, 0.1, 0.35, 0.55, 0.59, 0.63, 0.46, 0.34],
      [0.44, 0.1, 0.39, 0.62, 0.66, 0.86, 0.79, 0.34],
      [0.56, 0.1, 0.43, 0.66, 0.7, 0.96, 0.81, 0.3],
      [0.7, 0.11, 0.45, 0.68, 0.74, 0.88, 0.72, 0.24],
      [0.84, 0.12, 0.46, 0.66, 0.71, 0.71, 0.64, 0],
      [0.94, 0.14, 0.46, 0.65, 0.69, 0.69, 0.62, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.6, 0],
    ],
    wing: 'big', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 1320, powerKW: 540, redline: 11200, idle: 2000, gears: [3.2, 2.35, 1.82, 1.46, 1.2, 1.02, 0.88], final: 4.1, drive: 'AWD', grip: 1.24, frontWeight: 0.45, cgHeight: 0.36, drag: 0.8, downforce: 0.00042, steerLock: 0.54, brake: 13.8, driftiness: 0.66 },
    sound: { cylinders: 12, character: 0.72, turbo: false },
    paint: '#141c38', accent: '#d9342b',
  },
  {
    id: 'petrel', name: 'Petrel FE', cls: 'A', blurb: 'An electric grand prix hyper-racer: instant launch torque and razor aero grip.', price: 65000,
    length: 4.94, width: 2.02, axleF: 0.195, axleR: 0.795, wheelR: 0.36, tyreW: 0.33,
    stations: [
      [0.0, 0.14, 0.25, 0.34, 0.35, 0.35, 0.38, 0],
      [0.06, 0.12, 0.27, 0.38, 0.4, 0.4, 0.4, 0],
      [0.18, 0.11, 0.3, 0.46, 0.49, 0.49, 0.42, 0],
      [0.32, 0.1, 0.35, 0.55, 0.59, 0.63, 0.46, 0.33],
      [0.44, 0.1, 0.39, 0.62, 0.66, 0.85, 0.78, 0.33],
      [0.56, 0.1, 0.43, 0.66, 0.7, 0.94, 0.79, 0.29],
      [0.7, 0.11, 0.45, 0.68, 0.74, 0.87, 0.71, 0.24],
      [0.84, 0.12, 0.46, 0.66, 0.71, 0.71, 0.63, 0],
      [0.94, 0.14, 0.46, 0.65, 0.69, 0.69, 0.61, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.59, 0],
    ],
    wing: 'swan', lights: 'y', exhausts: 0, flares: false, intakes: true, aero: true, f1: true, electric: true,
    physics: { mass: 1380, powerKW: 560, redline: 15000, idle: 0, gears: [1.0], final: 6.0, drive: 'AWD', grip: 1.36, frontWeight: 0.47, cgHeight: 0.32, drag: 0.66, downforce: 0.0005, steerLock: 0.54, brake: 14.8, driftiness: 0.48 },
    sound: { cylinders: 0, character: 0.2, turbo: false },
    paint: '#9aa3ad', accent: '#33e1ff',
  },
  {
    id: 'frigate', name: 'Frigate F1', cls: 'A', blurb: 'An ultra-light pure open-wheel grand prix machine with maximum ground-effect downforce.', price: 48000,
    length: 5.02, width: 2.04, axleF: 0.195, axleR: 0.8, wheelR: 0.36, tyreW: 0.34,
    stations: [
      [0.0, 0.14, 0.25, 0.34, 0.35, 0.35, 0.38, 0],
      [0.06, 0.12, 0.27, 0.38, 0.4, 0.4, 0.4, 0],
      [0.18, 0.11, 0.3, 0.46, 0.49, 0.49, 0.42, 0],
      [0.32, 0.1, 0.35, 0.55, 0.59, 0.63, 0.46, 0.34],
      [0.44, 0.1, 0.39, 0.62, 0.66, 0.86, 0.78, 0.34],
      [0.56, 0.1, 0.43, 0.66, 0.7, 0.95, 0.8, 0.3],
      [0.7, 0.11, 0.45, 0.68, 0.74, 0.88, 0.72, 0.24],
      [0.84, 0.12, 0.46, 0.66, 0.71, 0.71, 0.64, 0],
      [0.94, 0.14, 0.46, 0.65, 0.69, 0.69, 0.62, 0],
      [1.0, 0.18, 0.46, 0.64, 0.67, 0.67, 0.6, 0],
    ],
    wing: 'big', lights: 'y', exhausts: 1, flares: false, intakes: true, aero: true, f1: true,
    physics: { mass: 1020, powerKW: 510, redline: 12400, idle: 2400, gears: [3.4, 2.55, 2.02, 1.65, 1.38, 1.18, 1.02, 0.89], final: 4.35, drive: 'RWD', grip: 1.38, frontWeight: 0.46, cgHeight: 0.31, drag: 0.74, downforce: 0.0006, steerLock: 0.55, brake: 15.2, driftiness: 0.5 },
    sound: { cylinders: 10, character: 0.85, turbo: false },
    paint: '#d9342b', accent: '#ffb020',
  },
];

export const CAR_BY_ID: Record<string, CarDef> = Object.fromEntries(CARS.map((c) => [c.id, c]));

/** Each class is its own series: rivals race the player's class, so a car from a lower class is a
 *  different race (its own grid), not a downgrade. The names match the cars (F4, F3, F2, F1). */
export const CLASS_LABEL: Record<CarClass, string> = { D: 'Junior Formula', C: 'Formula 3', B: 'Formula 2', A: 'Grand Prix', X: 'Joke' };

export const PAINTS = ['#d9342b', '#1d5fd1', '#e8a020', '#1f6b52', '#f2f0ea', '#15171b', '#7a3cc2', '#33a6d6', '#ff6f3c', '#9aa3ad', '#c2185b', '#2e7d32'];
