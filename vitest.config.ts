import { defineConfig } from 'vitest/config';
// testTimeout: several tests race whole events or build whole routes, which on a busy machine can
// take longer than vitest's default 5 s
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30_000 } });
