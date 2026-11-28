import { describe, expect, it } from 'vitest';
import type { SignalDraft } from '../../types';
import {
  buildDefaultSignalDraft,
  buildSignalConfig,
  estimateDailyCredits,
  listMomentsForSignals,
  readSignal,
  signalModelNamePrefix
} from './signalConfig';
import { signalKindInfo, signalKinds } from './signalKinds';

const models = { organizationsModelUuid: 'org-model', contactsModelUuid: 'contact-model' };

function draft(overrides: Partial<SignalDraft>): SignalDraft {
  const kind = overrides.kind !== undefined ? overrides.kind : 'fundraising';
  return { ...buildDefaultSignalDraft(kind), ...overrides };
}

describe('buildSignalConfig', () => {
  it('builds a market-wide funding signal with its filters', () => {
    const config = buildSignalConfig(
      draft({
        dailyLeadLimit: 5,
        filters: {
          ...buildDefaultSignalDraft('fundraising').filters,
          fundingStages: ['seed'],
          companySizes: ['11-50']
        }
      }),
      models
    );

    expect(config).toEqual({
      scope: {
        kind: 'market',
        filters: {
          event: { announcedPeriod: '7d', investmentTypes: ['seed'] },
          company: { companySizeFilters: ['11-50'] }
        }
      },
      advancedSettings: { dailyLeadLimit: 5, duplicateHandling: '30d' }
    });
  });

  it('watches the companies model for a watchlist job-post signal', () => {
    const config = buildSignalConfig(
      draft({
        kind: 'jobOffers',
        reach: 'watchlist',
        filters: {
          ...buildDefaultSignalDraft('jobOffers').filters,
          jobTitles: ['revops'],
          companySizes: ['11-50']
        }
      }),
      models
    );

    expect(config.scope).toEqual({
      kind: 'watchlist',
      entities: {
        source: 'model',
        modelUuid: 'org-model',
        nameColumnSlug: 'name',
        domainColumnSlug: 'website',
        linkedinUrlColumnSlug: 'linkedin_url',
        limit: 1000
      },
      filters: { job: { jobTitleInclude: ['revops'] } }
    });
  });

  it('watches the contacts model for a watchlist job-change signal', () => {
    const config = buildSignalConfig(draft({ kind: 'jobChanges', reach: 'watchlist' }), models);

    expect(config.scope).toEqual({
      kind: 'watchlist',
      entities: {
        source: 'model',
        modelUuid: 'contact-model',
        columnSlug: 'linkedin_url',
        titleColumnSlug: 'title',
        limit: 1000
      }
    });
  });

  it('puts market-only filters at the top level, without duplicate handling for tools', () => {
    const config = buildSignalConfig(
      draft({
        kind: 'techAdoption',
        filters: { ...buildDefaultSignalDraft('techAdoption').filters, tool: ' HubSpot ' }
      }),
      models
    );

    expect(config).toEqual({
      filters: { tool: { trackedTool: 'HubSpot' } },
      advancedSettings: { dailyLeadLimit: 10 }
    });
  });
});

describe('readSignal', () => {
  it.each(signalKinds.map((info) => info.kind))('reads back what it built for %s', (kind) => {
    const info = signalKindInfo[kind];
    const built = draft({
      kind,
      name: 'Mine',
      reach: info.canWatch === true ? 'watchlist' : 'market',
      dailyLeadLimit: 7,
      filters: {
        companySizes: info.canWatch === true ? [] : ['51-200'],
        jobTitles: info.fields.includes('jobTitles') === true ? ['revops'] : [],
        keywords: info.fields.includes('keywords') === true ? ['pipeline'] : [],
        tool: info.fields.includes('tool') === true ? 'HubSpot' : '',
        fundingStages: info.fields.includes('fundingStages') === true ? ['seed'] : []
      }
    });
    if (kind === 'jobChanges') built.filters.jobTitles = [];

    const signal = readSignal({
      uuid: 'model-1',
      name: `${signalModelNamePrefix}Mine`,
      extractorSlug: info.extractorSlug,
      config: buildSignalConfig(built, models)
    });

    expect(signal).toEqual({ ...built, id: 'model-1' });
  });

  it('skips a model the app did not build', () => {
    expect(
      readSignal({ uuid: 'm', name: 'x', extractorSlug: 'listenAiAdoption', config: {} })
    ).toBeNull();
  });
});

describe('estimateDailyCredits', () => {
  it('charges the watchlist price on a watchlist job-change signal', () => {
    expect(
      estimateDailyCredits({ kind: 'jobChanges', reach: 'watchlist', dailyLeadLimit: 10 })
    ).toBe(10);
    expect(estimateDailyCredits({ kind: 'jobChanges', reach: 'market', dailyLeadLimit: 10 })).toBe(
      20
    );
  });
});

describe('listMomentsForSignals', () => {
  it('turns on only the moments a signal feeds', () => {
    expect(listMomentsForSignals([{ kind: 'jobOffers' }, { kind: 'fundraising' }])).toEqual({
      'fan-changed-jobs': false,
      'raised-money': true,
      hiring: true,
      'posted-about-problem': false,
      'started-using-tool': false
    });
  });
});
