import { describe, expect, it } from 'vitest';
import {
  buildTodayFromRecords,
  findAlertItem,
  listAlertOrganizationIDs,
  listEventOrganizationIDs,
  readRecordRow
} from './deliveryRecords';

const now = new Date('2026-11-20T08:00:00.000Z');

const organizationRecord = {
  _id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
  _title: 'Acme',
  id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
  name: 'Acme',
  website: 'acme.com',
  organization_score: 72,
  first_seen_at: { value: '2026-10-01T00:00:00.000Z' },
  is_in_crm: false
};

const contactRecord = {
  _id: '568851d1-870c-433c-b834-b869b0c97104',
  _title: 'Sam Taylor',
  _emitted_at: { value: '2026-11-19T03:06:27.799Z' },
  id: '568851d1-870c-433c-b834-b869b0c97104',
  account_id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
  name: 'Sam Taylor',
  title: 'Solutions Engineer',
  email: '',
  linkedin_url: 'https://www.linkedin.com/in/sam-taylor-example/',
  tags: [],
  key_factors: []
};

function buildEventRecord(id: string, momentSlug: string, occurredAt: string) {
  return {
    _id: id,
    id,
    organization_id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
    contact_id: '',
    moment_slug: momentSlug,
    summary: 'Raised a $20M Series B',
    source_label: 'Funding news',
    source_url: '',
    signal_id: `signal-${id}`,
    occurred_at: { value: occurredAt }
  };
}

describe('reading model records', () => {
  it('keeps warehouse rows with flat custom columns as they are', () => {
    expect(readRecordRow(contactRecord)).toEqual(contactRecord);
  });

  it('flattens records that nest their custom columns', () => {
    expect(readRecordRow({ id: 'a', name: 'Acme', custom: { organization_score: 72 } })).toEqual({
      id: 'a',
      name: 'Acme',
      organization_score: 72
    });
  });
});

describe('building the daily list inside Cargo', () => {
  it('reads records shaped like a live model search: ISO dates, parsed objects, nulls', () => {
    const today = buildTodayFromRecords({
      organizationRecords: [
        {
          _id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
          _title: 'Northwind Labs',
          _time: null,
          id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
          name: 'Northwind Labs',
          website: 'northwind.example',
          number_of_employees: null,
          description: null,
          tags: [],
          organization_score: null,
          first_seen_at: '2026-11-19T00:18:03.311Z',
          is_saved: null,
          is_in_crm: true,
          crm_owner_id: '104459370'
        }
      ],
      contactRecords: [
        {
          _id: '037191c5-0f89-4dbd-a055-85ed22ad4923',
          id: '037191c5-0f89-4dbd-a055-85ed22ad4923',
          account_id: '06ec8e12-af01-49d4-8ed6-8c9224f3918c',
          first_name: null,
          name: 'Alex Morgan',
          title: 'Program Manager',
          email: '',
          lead_score: null,
          last_active_at: null
        }
      ],
      eventRecords: [
        {
          ...buildEventRecord('event-1', 'hiring', '2026-11-19T09:00:00.000Z'),
          occurred_at: '2026-11-19T09:00:00.000Z',
          summary: 'Hiring a Head of RevOps'
        }
      ],
      now
    });

    expect(today.items).toHaveLength(1);
    expect(today.items[0]).toMatchObject({
      priority: 'worth-a-look',
      reason: 'Hiring a Head of RevOps',
      organization: { name: 'Northwind Labs', organizationScore: 0, domain: 'northwind.example' },
      contact: { name: 'Alex Morgan', title: 'Program Manager' }
    });
  });

  it('ranks the same way the app does, from the records Cargo returns', () => {
    const today = buildTodayFromRecords({
      organizationRecords: [organizationRecord],
      contactRecords: [contactRecord],
      eventRecords: [buildEventRecord('event-1', 'raised-money', '2026-11-19T09:00:00.000Z')],
      now
    });

    expect(today.items).toHaveLength(1);
    expect(today.items[0]).toMatchObject({
      priority: 'call-today',
      reason: 'Raised a $20M Series B',
      organization: { organizationID: organizationRecord.id, name: 'Acme' },
      contact: { name: 'Sam Taylor', title: 'Solutions Engineer' }
    });
  });

  it('shows every moment, since events only come from the signals the workspace follows', () => {
    const today = buildTodayFromRecords({
      organizationRecords: [organizationRecord],
      contactRecords: [contactRecord],
      eventRecords: [buildEventRecord('event-2', 'hiring', '2026-11-19T09:00:00.000Z')],
      now
    });

    expect(today.items).toHaveLength(1);
    expect(today.items[0]?.priority).toBe('worth-a-look');
  });

  it('lists each company with a recent event once', () => {
    expect(
      listEventOrganizationIDs([
        buildEventRecord('event-1', 'raised-money', '2026-11-19T09:00:00.000Z'),
        buildEventRecord('event-2', 'hiring', '2026-11-18T09:00:00.000Z')
      ])
    ).toEqual([organizationRecord.id]);
  });
});

describe('choosing what an instant alert says', () => {
  const fundingRecord = buildEventRecord('event-1', 'raised-money', '2026-11-19T09:00:00.000Z');

  it('a fresh funding round at a company with a contact becomes a call-today alert', () => {
    const item = findAlertItem({
      organizationID: organizationRecord.id,
      organizationRecords: [organizationRecord],
      contactRecords: [contactRecord],
      eventRecords: [fundingRecord],
      now
    });

    expect(item).toMatchObject({ priority: 'call-today', organization: { name: 'Acme' } });
  });

  it('alerts for a call-today company with no contact yet, as Today shows it', () => {
    const item = findAlertItem({
      organizationID: organizationRecord.id,
      organizationRecords: [organizationRecord],
      contactRecords: [],
      eventRecords: [fundingRecord],
      now
    });

    expect(item?.priority).toBe('call-today');
    expect(item?.contact).toBeNull();
  });

  it('no alert for a company that is only worth a look', () => {
    expect(
      findAlertItem({
        organizationID: organizationRecord.id,
        organizationRecords: [organizationRecord],
        contactRecords: [contactRecord],
        eventRecords: [buildEventRecord('event-2', 'hiring', '2026-11-19T09:00:00.000Z')],
        now
      })
    ).toBeNull();
  });

  it('lists the companies a new event makes a call-today, each once', () => {
    expect(
      listAlertOrganizationIDs(
        [
          fundingRecord,
          buildEventRecord('event-3', 'fan-changed-jobs', '2026-11-19T10:00:00.000Z'),
          {
            ...buildEventRecord('event-4', 'hiring', '2026-11-19T09:00:00.000Z'),
            organization_id: 'b'
          },
          {
            ...buildEventRecord('event-5', 'raised-money', '2026-11-01T09:00:00.000Z'),
            organization_id: 'c'
          }
        ],
        now
      )
    ).toEqual([organizationRecord.id]);
  });
});
