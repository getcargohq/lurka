import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

type Resource = {
  kind: string;
  slug: string;
  spec: Record<string, unknown>;
};

const listResourcesPath = fileURLToPath(new URL('./listResources.ts', import.meta.url));

const freeNodeActions = [
  'start',
  'end',
  'script',
  'branch',
  'modelSearch',
  'modelInsert',
  'modelUpdate',
  'modelUpsert'
];

let allResources: Resource[] = [];

function readSpec(resource: Resource): Record<string, unknown> {
  return resource.spec;
}

function listResources(crm?: string, workspace?: Record<string, unknown>): Resource[] {
  const output = execFileSync(process.execPath, ['--import', 'tsx', listResourcesPath], {
    encoding: 'utf8',
    env: {
      ...process.env,
      TILTLY_CRM: crm !== undefined ? crm : '',
      TILTLY_WORKSPACE: workspace !== undefined ? JSON.stringify(workspace) : ''
    }
  });
  return JSON.parse(output) as Resource[];
}

function expectOnlyFreeSteps(play: Resource) {
  const spec = readSpec(play) as { nodes: { kind: string; actionSlug: string }[] };
  for (const node of spec.nodes) {
    expect(node.kind).toBe('native');
    expect(freeNodeActions).toContain(node.actionSlug);
  }
}

beforeAll(() => {
  allResources = listResources();
}, 30_000);

describe('signal feed models', () => {
  const feedModels = () =>
    allResources.filter(
      (resource) => resource.kind === 'model' && String(resource.slug).startsWith('tiltly_feed_')
    );

  it('reads events, companies and people from the unified account events', () => {
    expect(
      feedModels()
        .map((model) => model.slug)
        .sort()
    ).toEqual(['tiltly_feed_companies', 'tiltly_feed_events', 'tiltly_feed_people']);
    for (const model of feedModels()) {
      const config = readSpec(model).config as { query: string };
      expect(readSpec(model).extractorSlug).toBe('defineQuery');
      expect(config.query).toContain('object.account_events');
      expect(config.query).toContain("LIKE 'tiltly_signal_%'");
      // Cargo Signals' placeholder row is not a lead.
      expect(config.query).toContain("!= 'sample-lead-id'");
    }
  });

  it('keeps every query inside what Cargo accepts', () => {
    for (const model of feedModels()) {
      const config = readSpec(model).config as { query: string };
      expect(config.query).not.toMatch(/UNION|#/);
      expect(config.query.length).toBeLessThan(10_000);
    }
  });

  it('keeps what the team did with a company in its own model, one row per account', () => {
    const companyState = allResources.find((resource) => resource.slug === 'tiltly_company_state');
    const config = readSpec(companyState as Resource).config as { columns: { slug: string }[] };
    expect(config.columns.map((column) => column.slug)).toContain('account_id');
    expect(config.columns.map((column) => column.slug)).toContain('is_saved');
  });
});

describe('CRM sync', () => {
  it('defines no CRM connector, model or play until a CRM is chosen', () => {
    expect(allResources.filter((resource) => resource.slug.includes('crm'))).toEqual([]);
    expect(
      allResources
        .filter((resource) => resource.kind === 'connector')
        .map((resource) => resource.slug)
        .sort()
    ).toEqual(['slack']);
  });

  it.each([
    ['hubspot', 'lifecyclestage'],
    ['salesforce', 'Type']
  ])(
    '%s target accounts leave customers out and sync with free steps',
    (crm, customerProperty) => {
      const resources = listResources(crm);
      const accounts = resources.find((resource) => resource.slug === `tiltly_crm_${crm}_accounts`);
      const filter = (accounts?.spec.config as { filter?: { groups: unknown[] } } | undefined)
        ?.filter;
      const plays = resources.filter(
        (resource) => resource.kind === 'play' && resource.slug.startsWith(`tiltly-${crm}-`)
      );

      expect(JSON.stringify(filter)).toContain(customerProperty);
      expect(filter?.groups).toHaveLength(2);
      expect(plays.map((play) => play.slug).sort()).toEqual([
        `tiltly-${crm}-accounts-to-organizations`,
        `tiltly-${crm}-contacts-to-contacts`
      ]);
      for (const play of plays) {
        const spec = readSpec(play) as {
          changeKinds: string[];
          schedule: unknown;
          isEnabled: boolean;
        };
        expect(spec.changeKinds).toEqual(['added', 'updated']);
        expect(spec.schedule).toEqual({ type: 'watch' });
        expect(spec.isEnabled).toBe(true);
        expectOnlyFreeSteps(play);
      }
    },
    30_000
  );

  it.each([
    ['hubspot', 'hubspot_owner_id'],
    ['salesforce', 'OwnerId']
  ])(
    '%s accounts bring their owner ID into crm_owner_id',
    (crm, ownerField) => {
      const resources = listResources(crm);
      const accounts = resources.find((resource) => resource.slug === `tiltly_crm_${crm}_accounts`);
      const play = resources.find(
        (resource) => resource.slug === `tiltly-${crm}-accounts-to-organizations`
      );

      expect(JSON.stringify(accounts?.spec.config)).toContain(ownerField);
      const writes = JSON.stringify(readSpec(play as Resource));
      expect(writes).toContain(ownerField);
      expect(writes).toContain('crm_owner_id');
    },
    30_000
  );

  it('a blank CRM value keeps the industry, LinkedIn page, size and location already stored', () => {
    const play = listResources('hubspot').find(
      (resource) => resource.slug === 'tiltly-hubspot-accounts-to-organizations'
    );
    const nodes = (
      readSpec(play as Resource) as { nodes: { actionSlug: string; config: unknown }[] }
    ).nodes;
    const update = JSON.stringify(nodes.find((node) => node.actionSlug === 'modelUpdate')?.config);

    for (const column of ['industry', 'linkedin_url', 'number_of_employees', 'custom__location']) {
      expect(update).toMatch(
        new RegExp(`(\\|\\||\\?\\?) nodes\\.modelSearch\\[0\\]\\.${column}\\)`)
      );
    }
  }, 30_000);

  it('contacts without an email match on their LinkedIn URL', () => {
    const play = listResources('hubspot').find(
      (resource) => resource.slug === 'tiltly-hubspot-contacts-to-contacts'
    );
    const upserts = (
      readSpec(play as Resource) as {
        nodes: { actionSlug: string; config: { matchingColumnSlug: string } }[];
      }
    ).nodes.filter((node) => node.actionSlug === 'modelUpsert');

    expect(upserts.map((node) => node.config.matchingColumnSlug).sort()).toEqual([
      'email',
      'linkedin_url'
    ]);
  }, 30_000);
});

describe('connectors picked in Tiltly', () => {
  it('uses the picked connectors without adopting them, in CRM models of their own', () => {
    const resources = listResources('hubspot', {
      integrationSlugs: ['hubspot', 'slack'],
      toolTriggers: {},
      connectorPicks: { hubspot: 'a1b2c3d4-hubspot', slack: 'e5f6a7b8-slack' }
    });
    const crmModels = resources.filter(
      (resource) => resource.kind === 'model' && resource.slug.startsWith('tiltly_crm_')
    );
    const alerts = resources.find((resource) => resource.slug === 'tiltly-instant-alerts');

    expect(resources.filter((resource) => resource.kind === 'connector')).toEqual([]);
    expect(crmModels.map((model) => [model.slug, model.spec.connectorUuid]).sort()).toEqual([
      ['tiltly_crm_hubspot_a1b2c3d4_accounts', 'a1b2c3d4-hubspot'],
      ['tiltly_crm_hubspot_a1b2c3d4_contacts', 'a1b2c3d4-hubspot']
    ]);
    expect(JSON.stringify(alerts?.spec)).toContain('e5f6a7b8-slack');
  }, 30_000);
});

describe('play schedules', () => {
  const watchableExtractors = ['fetchRecords'];

  it.each(['hubspot', 'salesforce'])(
    '%s plays run whenever the CRM sync changes a row, and only watch watchable models',
    (crm) => {
      const resources = listResources(crm);
      const extractorByModel = new Map(
        resources
          .filter((resource) => resource.kind === 'model')
          .map((model) => [`model:${model.slug}`, String(model.spec.extractorSlug)])
      );
      const plays = resources.filter((resource) => resource.kind === 'play');
      const watchingPlays = plays.filter(
        (play) => (play.spec.schedule as { type?: string } | undefined)?.type === 'watch'
      );

      expect(watchingPlays.map((play) => play.slug).sort()).toEqual([
        `tiltly-${crm}-accounts-to-organizations`,
        `tiltly-${crm}-contacts-to-contacts`
      ]);
      for (const play of watchingPlays) {
        const modelID = String((play.spec.modelUuid as { resourceId?: string }).resourceId);
        expect(watchableExtractors).toContain(extractorByModel.get(modelID));
      }
    },
    30_000
  );
});

describe('CRM backfill', () => {
  it('declares no CRM backfill until a CRM is chosen', () => {
    expect(
      allResources.filter((resource) => resource.kind === 'batch' && resource.slug.includes('crm'))
    ).toEqual([]);
  });

  it.each(['hubspot', 'salesforce'])(
    '%s backfills accounts and contacts once, each through its own play and model',
    (crm) => {
      const batches = listResources(crm).filter(
        (resource) => resource.kind === 'batch' && resource.slug.includes(crm)
      );

      expect(batches.map((batch) => batch.slug).sort()).toEqual([
        `2026-11-19-${crm}-accounts-backfill`,
        `2026-11-19-${crm}-contacts-backfill`
      ]);
      for (const [records, play] of [
        ['accounts', `tiltly-${crm}-accounts-to-organizations`],
        ['contacts', `tiltly-${crm}-contacts-to-contacts`]
      ]) {
        const batch = batches.find((resource) => resource.slug.includes(`-${records}-`));
        const spec = batch?.spec as {
          workflow: { kind: string; slug: string };
          data: { kind: string; model: string; limit: number };
        };
        expect(spec.workflow).toMatchObject({ kind: 'play', slug: play });
        expect(spec.data).toMatchObject({ kind: 'filter', model: `tiltly_crm_${crm}_${records}` });
        expect(spec.data.limit).toBeLessThanOrEqual(10_000);
      }
    },
    30_000
  );
});

describe('CRM rows', () => {
  type Script = (nodes: { start: Record<string, unknown> }) => Record<string, unknown>;

  function readScript(crm: string, play: string): Script {
    const spec = readSpec(
      listResources(crm).find((resource) => resource.slug === `tiltly-${crm}-${play}`) as Resource
    ) as { nodes: { actionSlug: string; config: { script: string } }[] };
    const script = spec.nodes.find((node) => node.actionSlug === 'script')?.config.script;
    return new Function('nodes', script as string) as Script;
  }

  let hubspotAccount: Script;
  let hubspotContact: Script;

  beforeAll(() => {
    hubspotAccount = readScript('hubspot', 'accounts-to-organizations');
    hubspotContact = readScript('hubspot', 'contacts-to-contacts');
  }, 30_000);

  it.each([
    ['acme.com', 'acme.com'],
    ['HTTPS://WWW.Acme.com/about?ref=1', 'acme.com'],
    ['acme.com:8080/path', 'acme.com'],
    ['  ', '']
  ])('account domain %j becomes %j', (domain, expected) => {
    expect(hubspotAccount({ start: { id: '101', name: 'Acme', domain } }).domain).toBe(expected);
  });

  it.each([
    ['a company ID property', { associatedcompanyid: '101' }],
    ['HubSpot association results', { associations: { companies: { results: [{ id: '101' }] } } }],
    [
      'HubSpot association results as text',
      {
        associations: JSON.stringify({
          companies: { results: [{ id: '101', type: 'contact_to_company' }] }
        })
      }
    ],
    ['a list of companies', { associations: { companies: [{ id: '101' }] } }],
    ['a list of association targets', { companies: [{ toObjectId: 101 }] }]
  ])('contact company comes from %s', (_shape, row) => {
    expect(hubspotContact({ start: { email: 'ann@acme.com', ...row } }).companyCrmID).toBe('101');
  });

  it('contact without a company or with unreadable associations gets no company', () => {
    expect(hubspotContact({ start: { email: 'ann@acme.com' } }).companyCrmID).toBe('');
    expect(
      hubspotContact({ start: { email: 'ann@acme.com', associations: 'not json' } }).companyCrmID
    ).toBe('');
  });
});

describe('instant alerts', () => {
  type Node = {
    slug: string;
    kind: string;
    actionSlug: string;
    uuid: string;
    childrenUuids: (string | null)[];
    config: Record<string, unknown> & { script?: string; _nodes?: Node[] };
  };
  type Script = (nodes: Record<string, unknown>) => Record<string, unknown>;

  const organizationID = '06ec8e12-af01-49d4-8ed6-8c9224f3918c';
  const alerts = { isEnabled: true, slackChannel: 'C0TESTCH01', timeZone: 'Europe/Paris' };
  const fundingEvent = {
    _id: 'event-1',
    _title: 'event-1',
    _time: null,
    _emitted_at: '2026-11-20T07:00:00.000Z',
    id: 'event-1',
    organization_id: organizationID,
    contact_id: '',
    moment_slug: 'raised-money',
    summary: 'Raised a $20M Series B',
    source_label: 'Funding',
    source_url: '',
    signal_id: 'signal-1',
    occurred_at: '2026-11-19T09:00:00.000Z'
  };

  let tool: Resource;
  let nodes: Node[] = [];
  let loopNodes: Node[] = [];

  function runScript(
    callName: string,
    nodeOutputs: Record<string, unknown>,
    parentOutputs: Record<string, unknown> = {}
  ) {
    const node = [...nodes, ...loopNodes].find((candidate) =>
      candidate.config.script?.includes(`return ${callName}(`)
    );
    (globalThis as { parentNodes?: unknown }).parentNodes = parentOutputs;
    return (new Function('nodes', node?.config.script as string) as Script)(nodeOutputs);
  }

  beforeAll(() => {
    tool = allResources.find((resource) => resource.slug === 'tiltly-instant-alerts') as Resource;
    nodes = (tool.spec as { nodes: Node[] }).nodes;
    const loop = nodes.find((node) => node.actionSlug === 'group');
    loopNodes = loop?.config._nodes ?? [];
  });

  afterEach(() => {
    vi.useRealTimers();
    delete (globalThis as { parentNodes?: unknown }).parentNodes;
  });

  it('is a tool with no trigger of its own: the app adds the 15-minute one when the rep turns alerts on', () => {
    expect(tool.kind).toBe('tool');
    expect(tool.spec.triggers).toEqual([]);
  });

  it('reads the events added since the last runs and loops over their companies', () => {
    const eventSearch = nodes.find((node) => node.actionSlug === 'modelSearch');
    const loop = nodes.find((node) => node.actionSlug === 'group');

    expect(JSON.stringify(eventSearch?.config)).toContain('model:tiltly_feed_events');
    expect(JSON.stringify(eventSearch?.config)).toContain('"columnSlug":"_emitted_at"');
    expect(JSON.stringify(loop?.config.items)).toContain('result.organizationIDs');
  });

  it('reads each company and its people from the feed Today shows, not only the target accounts', () => {
    const searched = JSON.stringify(
      loopNodes.filter((node) => node.actionSlug === 'modelSearch').map((node) => node.config)
    );

    expect(searched).toContain('model:tiltly_feed_companies');
    expect(searched).toContain('model:tiltly_feed_people');
    expect(searched).not.toContain('model:tiltly_organizations');
  });

  it('posts to Slack only when the company was not alerted today, the message is ready and the channel is found', () => {
    const conditions: string[] = [];
    let current = loopNodes.find((node) => node.actionSlug === 'postMessage');
    while (current) {
      const child = current;
      current = loopNodes.find((node) => node.childrenUuids[0] === child.uuid);
      if (current?.actionSlug === 'branch') conditions.push(JSON.stringify(current.config));
    }

    expect(conditions.join(' ')).toContain('isFound');
    expect(conditions.join(' ')).toContain('isReady');
    expect(conditions.join(' ')).toContain('modelSearch.length');
  });

  it('plans from the choices in the trigger, looking back over the time Cargo takes to unify', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T07:10:00Z'));

    const plan = runScript('planAlerts', { start: alerts });

    expect(plan).toMatchObject({
      shouldSend: true,
      day: '2026-11-20',
      windowStartDay: '2026-11-20',
      eventsSince: '2026-11-20T04:10:00.000Z',
      slackChannel: 'C0TESTCH01',
      destinations: 'slack:C0TESTCH01'
    });
    expect(runScript('planAlerts', { start: { ...alerts, isEnabled: false } })).toMatchObject({
      shouldSend: false
    });
  });

  it('records where each alert went, from the Slack channel it found or did not', () => {
    const chooser = loopNodes.find((node) =>
      node.config.script?.includes('return chooseSlackDestination(')
    );
    const insertedDestinations = loopNodes
      .filter((node) => node.actionSlug === 'modelInsert')
      .map(
        (node) =>
          JSON.stringify(node.config).match(/"destinations".*?\{\{ (nodes\.[\w.]+) \}\}/)?.[1]
      );

    expect(insertedDestinations).toEqual([`nodes.${chooser?.slug}.result.destinations`]);
  });

  it('alerts for a fresh funding round, not for a hiring event or an old event', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T07:10:00Z'));

    const alerts = runScript('listAlertOrganizations', {
      modelSearch: [
        fundingEvent,
        { ...fundingEvent, id: 'event-2', organization_id: 'hiring-co', moment_slug: 'hiring' },
        {
          ...fundingEvent,
          id: 'event-3',
          organization_id: 'old-co',
          occurred_at: '2026-11-10T09:00:00.000Z'
        }
      ]
    });

    expect(alerts.organizationIDs).toEqual([organizationID]);
  });

  it('looks for an alert sent the day the window starts, so midnight does not alert twice', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-21T01:00:00Z'));

    expect(runScript('planAlerts', { start: { ...alerts, timeZone: 'UTC' } })).toMatchObject({
      day: '2026-11-21',
      windowStartDay: '2026-11-20'
    });
    const searches = loopNodes.filter((node) =>
      JSON.stringify(node.config).includes('delivery_key')
    );
    expect(JSON.stringify(searches[0]?.config)).toContain(
      'alert:{{ nodes.start }}:{{ parentNodes.script.result.windowStartDay }}'
    );
  });

  it('keys each delivery by company and local day, so a company is alerted once a day', () => {
    const inserts = loopNodes.filter((node) => node.actionSlug === 'modelInsert');

    expect(inserts).toHaveLength(1);
    expect(JSON.stringify(inserts[0]?.config)).toContain(
      'alert:{{ nodes.start }}:{{ parentNodes.script.result.day }}'
    );
  });

  it('writes the alert from the company and the person to talk to', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T07:10:00Z'));

    const messages = runScript(
      'buildAlertMessages',
      {
        start: organizationID,
        modelSearch_2: [
          { id: organizationID, name: 'Northwind Labs', custom__organization_score: null }
        ],
        modelSearch_3: [
          {
            id: 'contact-1',
            account_id: organizationID,
            name: 'Alex Morgan',
            title: 'Program Manager'
          }
        ]
      },
      { modelSearch: [fundingEvent] }
    );

    expect(messages).toMatchObject({
      isReady: true,
      slackBody:
        '*Call today: Northwind Labs*\nRaised a $20M Series B. Talk to Alex Morgan, Program Manager.'
    });
  });
});
