import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        setupFiles: ['./test/setup.js'],
        // One in-memory MongoDB per file; files run one after the other.
        fileParallelism: false,
        hookTimeout: 120_000,
    },
});
