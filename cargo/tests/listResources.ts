import { createRequire } from 'node:module';
import { resetRegistry, resources } from '@cargo-ai/cdk';

const cdkEntry = createRequire(import.meta.url).resolve('@cargo-ai/cdk');
const { executions } = (await import(new URL('./executions.js', `file://${cdkEntry}`).href)) as {
  executions: () => { id: string; kind: string; spec: unknown }[];
};

resetRegistry();
await import('../infra/models');
await import('../infra/crm');
await import('../infra/delivery');
await import('../outputs/crmBackfill');
const declaredExecutions = executions().map((execution) => ({
  kind: execution.kind,
  slug: execution.id,
  spec: execution.spec
}));
process.stdout.write(JSON.stringify([...resources(), ...declaredExecutions]));
