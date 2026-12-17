import { defineConfig } from 'vitest/config';
// Ten cities run the shared per-route tests on every route, and several tests race whole events;
// a busy machine slows those well past vitest's 5 s default: 60 s gives them twice the old 30 s
// of headroom and still catches a real hang.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60_000 } });
