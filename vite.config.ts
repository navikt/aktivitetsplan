import { execSync } from 'child_process';
import { createRequire } from 'node:module';

/// <reference types="vitest" />
import react from '@vitejs/plugin-react';

import { defineConfig, normalizePath, UserConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import svgr from 'vite-plugin-svgr';
import * as path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import tailwindShadowDOM from 'vite-plugin-tailwind-shadowdom';

const require = createRequire(import.meta.url);
const cMapsDir = normalizePath(path.join(path.dirname(require.resolve('pdfjs-dist/package.json')), 'cmaps'));
const standardFontsDir = normalizePath(
    path.join(path.dirname(require.resolve('pdfjs-dist/package.json')), 'standard_fonts'),
);

export default defineConfig((
    { command, mode }
) => {
    const clusterByMode: Record<string, string | undefined> = {
        'dev-ekstern': 'dev-gcp',
        'prod-ekstern': 'prod-gcp',
    };
    const cluster = command === 'build' ? clusterByMode[mode] : undefined;
    const release = process.env.GITHUB_SHA ?? execSync('git rev-parse HEAD').toString().trim();

    return {
        appType: 'spa',
        define: {
            'process.env.NAIS_CLUSTER_NAME': JSON.stringify(cluster) ?? 'undefined',
            'process.env.GITHUB_SHA': JSON.stringify(release),
        },
        worker: {
            format: 'es',
        },
        build: {
            manifest: 'asset-manifest.json',
            outDir: 'build',
            sourcemap: true,
        },
        plugins: [
            react(),
            svgr(),
            tailwindcss(),
            tailwindShadowDOM(),
            viteStaticCopy({
                targets: [
                    { src: cMapsDir, dest: '' },
                    { src: standardFontsDir, dest: '' },
                ],
            }),
        ],
        server: {
            port: 3000,
        },
        test: {
            testTimeout: 3000,
            coverage: {
                reporter: 'lcov',
            },
            environment: 'jsdom',
            globals: true,
            setupFiles: ['./src/setupTests.jsx'],
        },
    } as UserConfig;
});
