  ],
};
```

**Clouds:** `baseCloud` is 0.22 unless an event sets it.

**The sun and moon** (ATMOSPHERE §5.2, adopted; P7's tests):
- recipe D at s 800 on the causeway: the sun within 1.5° of the Campanile's bearing (6.48 h);
- the moon at 273° in recipe G and at 90° in N.

### 11.2 Fog, haze and the horizon (ATMOSPHERE §5.3–5.5)

- **Fog density comes from each key** (`fogScale` 1).
- **The skyline haze** (ATMOSPHERE §5.4's GLSL) is the skyline batch's material (P2). It uses 0.5 × the total density until R3 lands. Test: the skyline at 2.2 km is fogged 45 % or less at 17.9 h.
- **No `backdrop`.** The built `BackdropDef` is a volcano only.
- **The Alps and the Euganean Hills** are **the low horizon ring** (ATMOSPHERE §5.5's fallback), one draw on every preset:
  - the Alps' crest 1.4–2.1° high from 300° through north to 60°, with `VENICE_ALPENGLOW` on the snow at low sun;
  - the Euganean crest table to the west-south-west, where the sunset sun sinks.

### 11.3 The event recipes (`sky.ts`: ATMOSPHERE §6.1, verbatim)

```ts
