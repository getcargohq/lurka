import { readFileSync } from 'node:fs';
import type { NextConfig } from 'next';
import { CARGO_PRIVACY_URL, CARGO_TERMS_URL } from './src/lib/routes';
import { computeStateVersion } from './src/lib/stateVersion';

type LockedPackage = {
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

// The deploy runs in a child process the bundler never traces, so the deploy route ships the
// packages it loads by name: these and everything they depend on.
const deployPackages = ['@cargo-ai/cdk', '@cargo-ai/api', 'tsx'];

function listDeployPackages(): string[] {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
    packages: Record<string, LockedPackage>;
  };
  const found = new Set<string>();
  const pending = [...deployPackages];
  while (pending.length > 0) {
    const name = pending.pop();
    if (name === undefined || found.has(name) === true) continue;
    const locked = lock.packages[`node_modules/${name}`];
    if (locked === undefined) continue;
    found.add(name);
    pending.push(
      ...Object.keys(locked.dependencies !== undefined ? locked.dependencies : {}),
      ...Object.keys(locked.optionalDependencies !== undefined ? locked.optionalDependencies : {})
    );
  }
  return [...found].map((name) => `./node_modules/${name}/**/*`);
}

const nextConfig: NextConfig = {
  transpilePackages: ['@cargo-ai/ui'],
  // This folder is the project, even inside a parent folder with its own lockfile.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  // Lurka runs under Cargo's privacy policy and terms; its own addresses lead there.
  redirects: async () => [
    { source: '/privacy', destination: CARGO_PRIVACY_URL, permanent: false },
    { source: '/terms', destination: CARGO_TERMS_URL, permanent: false },
    // Result pages lived at /p/<id> before LinkedIn: links shared on X and pages search engines
    // know keep working, as the X address.
    { source: '/p/:postId(\\d{5,25})', destination: '/p/x/:postId', permanent: true },
    {
      source: '/p/:postId(\\d{5,25})/:rest*',
      destination: '/p/x/:postId/:rest*',
      permanent: true
    }
  ]
};

export default async function config(): Promise<NextConfig> {
  const deployFiles = [
    './cargo/**/*',
    './src/**/*',
    './package.json',
    './tsconfig.json',
    ...listDeployPackages()
  ];
  return {
    ...nextConfig,
    env: { LURKA_STATE_VERSION: await computeStateVersion(process.cwd()) },
    // Onboarding's set up step and the update route both run the deploy.
    outputFileTracingIncludes: {
      '/app/onboarding': deployFiles,
      '/api/state/update': deployFiles,
      '/p/[postId]/opengraph-image': ['./node_modules/@fontsource/inter/files/inter-latin-*-normal.woff'],
      '/p/[postId]/twitter-image': ['./node_modules/@fontsource/inter/files/inter-latin-*-normal.woff']
    }
  };
}
