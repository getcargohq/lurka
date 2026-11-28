import { readFileSync } from 'node:fs';
import type { NextConfig } from 'next';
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
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  experimental: {
    serverActions: { bodySizeLimit: '11mb' },
    staleTimes: { dynamic: 60 },
    exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === '1'
  }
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
    env: { TILTLY_STATE_VERSION: await computeStateVersion(process.cwd()) },
    // Onboarding's Set up step and the update route both run the deploy.
    outputFileTracingIncludes: {
      '/app/onboarding': deployFiles,
      '/api/state/update': deployFiles
    }
  };
}
