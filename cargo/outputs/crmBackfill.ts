import { defineBatch } from '@cargo-ai/cdk';
import { crmSync } from '../infra/crm';

const backfillLimit = 10_000;

if (crmSync !== null) {
  defineBatch(`2026-11-19-${crmSync.slug}-accounts-backfill`, {
    workflow: crmSync.accountsPlay,
    data: { kind: 'filter', model: crmSync.accounts, limit: backfillLimit }
  });
  defineBatch(`2026-11-19-${crmSync.slug}-contacts-backfill`, {
    workflow: crmSync.contactsPlay,
    data: { kind: 'filter', model: crmSync.contacts, limit: backfillLimit }
  });
}
