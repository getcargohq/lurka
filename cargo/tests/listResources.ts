import { resetRegistry, resources } from '@cargo-ai/cdk';

resetRegistry();
await import('../infra/models');
process.stdout.write(JSON.stringify(resources()));
