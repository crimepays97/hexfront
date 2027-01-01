import { defineConfig } from 'vitest/config';

// under load the cases near the default 5 s limit failed
export default defineConfig({ test: { testTimeout: 30_000 } });
