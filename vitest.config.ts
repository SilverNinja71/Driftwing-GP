import { defineConfig } from 'vitest/config';
// Ten cities run the shared per-route tests on every route, and several tests race whole events;
// a busy machine slows those well past vitest's 5 s default: 30 s still catches a real hang.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30_000 } });
