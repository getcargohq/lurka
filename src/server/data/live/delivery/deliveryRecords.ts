import { momentSlugs } from '../../../../lib/momentSlugs';
import type {
  DeliveryRecords,
  MomentSlug,
  OrganizationEvent,
  TodayItem,
  TodayList
} from '../../../../types';
import {
  mapContactRow,
  mapEventContactIDs,
  mapEventRow,
  mapEvents,
  mapOrganizationRow
} from '../mappers';
import type { Row } from '../queries/rows';
import { buildTodayList, choosePriority } from '../today';

// Events only come from the workspace's own signals, so every moment they carry is followed.
const everyMoment = Object.fromEntries(momentSlugs.map((slug) => [slug, true])) as Record<
  MomentSlug,
  boolean
>;

export function readRecordRow(record: Row): Row {
  const { custom, ...columns } = record;
  if (typeof custom !== 'object' || custom === null || Array.isArray(custom) === true)
    return record;
  return { ...custom, ...columns };
}

export function listEventOrganizationIDs(eventRecords: Row[]): string[] {
  const organizationIDs = mapEvents(eventRecords.map(readRecordRow)).map(
    (event) => event.organizationID
  );
  return [...new Set(organizationIDs)];
}

function readEventRecord(eventRecord: Row): OrganizationEvent | null {
  return mapEventRow(readRecordRow(eventRecord));
}

function isAlertWorthy(event: OrganizationEvent, now: Date): boolean {
  return choosePriority(event, now) === 'call-today';
}

export function listAlertOrganizationIDs(eventRecords: Row[], now: Date): string[] {
  const organizationIDs = eventRecords.flatMap((eventRecord) => {
    const event = readEventRecord(eventRecord);
    return event !== null && isAlertWorthy(event, now) === true ? [event.organizationID] : [];
  });
  return [...new Set(organizationIDs)];
}

export function findAlertItem(
  records: DeliveryRecords & { organizationID: string }
): TodayItem | null {
  const alertItem = buildTodayFromRecords(records).items.find(
    (item) =>
      item.organization.organizationID === records.organizationID && item.priority === 'call-today'
  );
  return alertItem !== undefined ? alertItem : null;
}

export function buildTodayFromRecords(records: DeliveryRecords): TodayList {
  const eventRows = records.eventRecords.map(readRecordRow);
  return buildTodayList({
    organizations: records.organizationRecords.map((record) =>
      mapOrganizationRow(readRecordRow(record))
    ),
    contacts: records.contactRecords.map((record) => mapContactRow(readRecordRow(record))),
    events: mapEvents(eventRows),
    eventContactIDs: mapEventContactIDs(eventRows),
    settings: {
      userName: '',
      targetAccountCount: records.organizationRecords.length,
      moments: everyMoment
    },
    now: records.now
  });
}
