import type {
  CompanySize,
  FundingStage,
  MomentSlug,
  Signal,
  SignalDraft,
  SignalFilters,
  SignalKind
} from '../../types';
import {
  companySizes,
  findSignalKindByExtractor,
  fundingStages,
  signalKindInfo
} from './signalKinds';

/** The models a watchlist signal reads its companies and people from. */
type WatchlistModels = {
  organizationsModelUuid: string;
  contactsModelUuid: string;
};

type Config = Record<string, unknown>;

/** How many records Cargo sends to watch. */
const watchlistLimit = 1000;
/** The same lead firing again within 30 days is skipped. */
const duplicateHandling = '30d';

export const emptySignalFilters: SignalFilters = {
  companySizes: [],
  jobTitles: [],
  keywords: [],
  tool: '',
  fundingStages: []
};

export function buildDefaultSignalDraft(kind: SignalKind): SignalDraft {
  return {
    kind,
    name: signalKindInfo[kind].title,
    reach: 'market',
    filters: emptySignalFilters,
    dailyLeadLimit: 10
  };
}

/** Whether the draft answers what its moment needs, such as the roles for a hiring signal. */
export function isSignalDraftReady(draft: Pick<SignalDraft, 'kind' | 'filters' | 'name'>): boolean {
  if (draft.name.trim() === '') return false;
  const required = signalKindInfo[draft.kind].requiredField;
  if (required === null) return true;
  const value = draft.filters[required];
  return typeof value === 'string' ? value.trim() !== '' : value.length > 0;
}

export function estimateDailyCredits(
  draft: Pick<SignalDraft, 'kind' | 'reach' | 'dailyLeadLimit'>
): number {
  return draft.dailyLeadLimit * signalKindInfo[draft.kind].creditsPerLead[draft.reach];
}

/** Keeps a key only when it holds something, as Cargo Signals rejects empty lists. */
function compact(entries: Record<string, unknown>): Config | undefined {
  const kept = Object.entries(entries).filter(([, value]) =>
    Array.isArray(value) === true ? value.length > 0 : value !== undefined && value !== ''
  );
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

function buildFilters(draft: SignalDraft): Config | undefined {
  const { filters, reach } = draft;
  const company =
    reach === 'market' ? compact({ companySizeFilters: filters.companySizes }) : undefined;
  switch (draft.kind) {
    case 'fundraising':
      return compact({
        event: compact({ announcedPeriod: '7d', investmentTypes: filters.fundingStages }),
        company
      });
    case 'jobOffers':
      return compact({
        job: compact({
          jobTitleInclude: filters.jobTitles,
          publishedDate: reach === 'market' ? '7d' : undefined
        }),
        company
      });
    case 'jobChanges':
      return reach === 'market'
        ? compact({ titles: compact({ customTitles: filters.jobTitles }), company })
        : undefined;
    case 'socialMentions':
      return compact({ source: compact({ keywords: filters.keywords }), company });
    case 'techAdoption':
      return compact({
        tool: compact({ trackedTool: filters.tool.trim() }),
        company: compact({ companyEmployeeSizeRanges: filters.companySizes })
      });
  }
}

function buildWatchlistEntities(kind: SignalKind, models: WatchlistModels): Config {
  if (kind === 'jobChanges') {
    return {
      source: 'model',
      modelUuid: models.contactsModelUuid,
      columnSlug: 'linkedin_url',
      titleColumnSlug: 'title',
      limit: watchlistLimit
    };
  }
  return {
    source: 'model',
    modelUuid: models.organizationsModelUuid,
    nameColumnSlug: 'name',
    domainColumnSlug: 'website',
    linkedinUrlColumnSlug: 'linkedin_url',
    limit: watchlistLimit
  };
}

/** The Cargo Signals model config for a signal. */
export function buildSignalConfig(draft: SignalDraft, models: WatchlistModels): Config {
  const info = signalKindInfo[draft.kind];
  const filters = buildFilters(draft);
  const advancedSettings =
    draft.kind === 'techAdoption'
      ? { dailyLeadLimit: draft.dailyLeadLimit }
      : { dailyLeadLimit: draft.dailyLeadLimit, duplicateHandling };
  if (info.canWatch === false) {
    return filters !== undefined ? { filters, advancedSettings } : { advancedSettings };
  }
  const scope =
    draft.reach === 'watchlist'
      ? { kind: 'watchlist', entities: buildWatchlistEntities(draft.kind, models), filters }
      : { kind: 'market', filters };
  return { scope: compact(scope), advancedSettings };
}

function readObject(value: unknown): Config {
  return typeof value === 'object' && value !== null && Array.isArray(value) === false
    ? (value as Config)
    : {};
}

function readStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return Array.isArray(value) === true ? value.filter((item) => typeof item === 'string') : [];
}

function readAllowed<Value extends string>(value: unknown, allowed: readonly Value[]): Value[] {
  return readStrings(value).filter((item): item is Value =>
    (allowed as readonly string[]).includes(item)
  );
}

function readFilters(kind: SignalKind, filters: Config): SignalFilters {
  const company = readObject(filters.company);
  const sizes =
    kind === 'techAdoption' ? company.companyEmployeeSizeRanges : company.companySizeFilters;
  const jobTitles =
    kind === 'jobChanges'
      ? readObject(filters.titles).customTitles
      : readObject(filters.job).jobTitleInclude;
  const trackedTool = readObject(filters.tool).trackedTool;
  return {
    companySizes: readAllowed<CompanySize>(sizes, companySizes),
    jobTitles: readStrings(jobTitles),
    keywords: readStrings(readObject(filters.source).keywords),
    tool: typeof trackedTool === 'string' ? trackedTool : '',
    fundingStages: readAllowed<FundingStage>(
      readObject(filters.event).investmentTypes,
      fundingStages
    )
  };
}

export type SignalModel = {
  uuid: string;
  name: string;
  extractorSlug: string;
  config: Config;
};

/** The model's name, without the app's prefix. */
export const signalModelNamePrefix = 'Tiltly: ';

/** A signal read back from its Cargo model, or null for a model the app did not build. */
export function readSignal(model: SignalModel): Signal | null {
  const info = findSignalKindByExtractor(model.extractorSlug);
  if (info === undefined) return null;
  const scope = readObject(model.config.scope);
  const reach = scope.kind === 'watchlist' ? 'watchlist' : 'market';
  const filters =
    info.canWatch === true ? readObject(scope.filters) : readObject(model.config.filters);
  const limit = readObject(model.config.advancedSettings).dailyLeadLimit;
  const name =
    model.name.startsWith(signalModelNamePrefix) === true
      ? model.name.slice(signalModelNamePrefix.length)
      : model.name;
  return {
    id: model.uuid,
    kind: info.kind,
    name,
    reach,
    filters: readFilters(info.kind, filters),
    dailyLeadLimit: typeof limit === 'number' ? limit : 100
  };
}

/** A moment is on while at least one signal feeds it. */
export function listMomentsForSignals(
  signals: Pick<Signal, 'kind'>[]
): Record<MomentSlug, boolean> {
  const fed = new Set(signals.map((signal) => signalKindInfo[signal.kind].moment));
  return {
    'fan-changed-jobs': fed.has('fan-changed-jobs'),
    'raised-money': fed.has('raised-money'),
    hiring: fed.has('hiring'),
    'posted-about-problem': fed.has('posted-about-problem'),
    'started-using-tool': fed.has('started-using-tool')
  };
}
