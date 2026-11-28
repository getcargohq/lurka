import 'server-only';
import type { Api } from '@cargo-ai/api';
import { buildIndustryOptions } from '../../../lib/industries';
import { listMomentsForSignals } from '../../../lib/signals';
import type {
  Organization,
  OrganizationDetail,
  PersonalDailyList,
  ScoreInputs,
  Settings
} from '../../../types';
import type { CargoReads } from '../client.types';
import { buildCredits, readSubscription } from './billing/credits';
import { readConnectionLogos } from './crm/connectionLogos';
import { buildConnectURL, buildWorkspaceURL, loadConnections } from './crm/connections';
import { loadOwnerNames } from './crm/ownerNames';
import {
  buildWeeklyActivityCounts,
  formatUserName,
  mapActivity,
  mapContactRow,
  mapEventContactIDs,
  mapEvents,
  mapOrganizationRow
} from './mappers';
import { readStoredMessage } from './messages/messages';
import { readPersonalDailyList } from './notification/personalDailyList';
import { computedColumns, feedbackColumns, organizationColumns, tables } from './queries/columns';
import { buildContactListQuery, buildContactsQuery } from './queries/contactQueries';
import { buildEventsQuery, buildWeeklyActivityQuery } from './queries/eventQueries';
import {
  buildIndustriesQuery,
  buildOrganizationListQuery,
  buildOrganizationQuery,
  buildOrganizationsByIDQuery,
  noRecentSaves
} from './queries/organizationQueries';
import type { Row } from './queries/rows';
import { readBoolean, readNumber, readText } from './queries/rows';
import { quoteText, subtractDays } from './queries/sql';
import { loadScoreInputs as loadCachedScoreInputs } from './scores/scoreInputs';
import { readAppSettings } from './settings/appSettings';
import { readWorkspaceMembers } from './settings/members';
import { countFoundCompanies } from './signals/foundCompanies';
import { listSignalsIn } from './signals/signalModels';
import { readStateRecord } from './state/stateRecord';
import {
  buildTodayList,
  choosePrimaryContact,
  choosePriority,
  findWhyNow,
  todayWindowDays
} from './today';

const organizationContactLimit = 50;
const relatedContactLimit = 5;
const cachedReadTimeStepMs = 60_000;

export function roundDownForCachedReads(time: Date): Date {
  return new Date(Math.floor(time.getTime() / cachedReadTimeStepMs) * cachedReadTimeStepMs);
}

function buildFeedbackQuery(organizationID: string): string {
  return `SELECT ${feedbackColumns.isUseful} FROM ${tables.feedback} WHERE ${feedbackColumns.organizationID} = ${quoteText(organizationID)} ORDER BY ${feedbackColumns.answeredAt} DESC LIMIT 1`;
}

/** The person's daily list for this workspace's state, or null when Cargo cannot say. */
async function readPersonalDailyListOrNull(api: Api): Promise<PersonalDailyList | null> {
  try {
    const record = await readStateRecord(api);
    return record !== null ? await readPersonalDailyList(api, record.stateUuid) : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function createLiveReads(
  api: Api,
  getNow: () => Date,
  runQuery: (query: string) => Promise<Row[]>
): CargoReads & {
  findOrganization: (organizationID: string, freshRecord?: Row) => Promise<Organization | null>;
} {
  function loadScoreInputs(): Promise<ScoreInputs> {
    return loadCachedScoreInputs(api, getNow().getTime());
  }

  async function getSettings(): Promise<Settings> {
    const [
      appSettings,
      countRows,
      userResult,
      workspaceResult,
      modelsResult,
      connectionResult,
      subscription,
      connectionLogos,
      personalDailyList,
      members
    ] = await Promise.all([
      readAppSettings(api),
      runQuery(`SELECT COUNT(*) AS ${computedColumns.totalCount} FROM ${tables.organizations}`),
      api.userManagement.user.getCurrent(),
      api.workspaceManagement.workspace.getCurrent(),
      api.storage.model.all(),
      loadConnections(api),
      readSubscription(api),
      readConnectionLogos(api),
      readPersonalDailyListOrNull(api),
      readWorkspaceMembers(api)
    ]);
    const signals = listSignalsIn(modelsResult.models);
    return {
      ...appSettings,
      userName: formatUserName(userResult.user),
      userFirstName: typeof userResult.user.firstName === 'string' ? userResult.user.firstName : '',
      userPicture: typeof userResult.user.picture === 'string' ? userResult.user.picture : null,
      workspaceName: workspaceResult.workspace.name,
      connections: connectionResult.connections,
      connectorChoices: connectionResult.connectorChoices,
      connectURL: buildConnectURL(workspaceResult.workspace.uuid),
      workspaceURL: buildWorkspaceURL(workspaceResult.workspace.uuid),
      connectionLogos,
      personalDailyList,
      members,
      credits:
        subscription !== null ? buildCredits(subscription, workspaceResult.workspace.uuid) : null,
      targetAccountCount: readNumber(
        countRows[0] !== undefined ? countRows[0] : {},
        computedColumns.totalCount
      ),
      signals,
      moments: listMomentsForSignals(signals),
      isDemo: false,
      canSignOut: true
    };
  }

  async function findOrganization(
    organizationID: string,
    freshRecord: Row = {}
  ): Promise<Organization | null> {
    const [scoreInputs, ownerNames] = await Promise.all([loadScoreInputs(), loadOwnerNames(api)]);
    const rows = await runQuery(buildOrganizationQuery(organizationID, scoreInputs, getNow()));
    const scoreRanges = scoreInputs.scoreSettings.ranges;
    return rows[0] !== undefined
      ? mapOrganizationRow({ ...rows[0], ...freshRecord }, { ownerNames, scoreRanges })
      : null;
  }

  async function getOrganization(organizationID: string): Promise<OrganizationDetail | null> {
    const now = getNow();
    const scoreInputs = await loadScoreInputs();
    const [
      organizationRows,
      eventRows,
      contactRows,
      activityRows,
      feedbackRows,
      settings,
      ownerNames
    ] = await Promise.all([
      runQuery(buildOrganizationQuery(organizationID, scoreInputs, now)),
      runQuery(buildEventsQuery({ organizationID }, now)),
      runQuery(
        buildContactsQuery(
          { organizationIDs: [organizationID] },
          organizationContactLimit,
          scoreInputs,
          now
        )
      ),
      runQuery(buildWeeklyActivityQuery([organizationID], now)),
      runQuery(buildFeedbackQuery(organizationID)),
      getSettings(),
      loadOwnerNames(api)
    ]);
    const organizationRow = organizationRows[0];
    if (organizationRow === undefined) return null;
    const contacts = contactRows.map((row) =>
      mapContactRow(row, scoreInputs.leadScoreSettings.ranges)
    );
    const events = mapEvents(eventRows).filter((event) => settings.moments[event.momentSlug]);
    const whyNow = findWhyNow(events, settings, now);
    return {
      organization: mapOrganizationRow(organizationRow, {
        weeklyActivityCounts: buildWeeklyActivityCounts(activityRows, organizationID),
        ownerNames,
        scoreRanges: scoreInputs.scoreSettings.ranges
      }),
      priority: whyNow !== null ? choosePriority(whyNow, now) : null,
      whyNow,
      whyNowReason: whyNow !== null ? whyNow.summary : null,
      suggestedMessage: whyNow !== null ? readStoredMessage(organizationRow) : null,
      recentEvents: events.filter((event) => whyNow === null || event.eventID !== whyNow.eventID),
      contacts,
      primaryContact:
        whyNow !== null
          ? choosePrimaryContact(contacts, whyNow, mapEventContactIDs(eventRows))
          : null,
      feedback:
        feedbackRows[0] !== undefined
          ? readBoolean(feedbackRows[0], feedbackColumns.isUseful)
          : null
    };
  }
  return {
    findOrganization,
    getSettings,
    getToday: async () => {
      const now = getNow();
      const [settings, scoreInputs] = await Promise.all([getSettings(), loadScoreInputs()]);
      const scoreRanges = scoreInputs.scoreSettings.ranges;
      const eventRows = await runQuery(
        buildEventsQuery({ since: subtractDays(now, todayWindowDays) }, now)
      );
      const events = mapEvents(eventRows);
      const organizationIDs = [...new Set(events.map((event) => event.organizationID))];
      const [organizationRows, contactRows, ownerNames] = await Promise.all([
        runQuery(buildOrganizationsByIDQuery(organizationIDs, scoreInputs, now)),
        runQuery(
          buildContactsQuery({ organizationIDs }, organizationIDs.length * 20 + 1, scoreInputs, now)
        ),
        loadOwnerNames(api)
      ]);
      const today = buildTodayList({
        organizations: organizationRows.map((row) =>
          mapOrganizationRow(row, { ownerNames, scoreRanges })
        ),
        contacts: contactRows.map((row) =>
          mapContactRow(row, scoreInputs.leadScoreSettings.ranges)
        ),
        events,
        eventContactIDs: mapEventContactIDs(eventRows),
        settings,
        now
      });
      const isEmpty = today.items.length === 0 && today.quietOrganizationCount === 0;
      return isEmpty === true
        ? { ...today, foundCompanyCount: await countFoundCompanies(api, runQuery) }
        : today;
    },
    listOrganizations: async (query, recentSaves = noRecentSaves) => {
      const now = getNow();
      const [scoreInputs, ownerNames] = await Promise.all([loadScoreInputs(), loadOwnerNames(api)]);
      const scoreRanges = scoreInputs.scoreSettings.ranges;
      const rows = await runQuery(buildOrganizationListQuery(query, recentSaves, scoreInputs, now));
      const organizationIDs = rows.map((row) => readText(row, organizationColumns.id));
      const activityRows = await runQuery(buildWeeklyActivityQuery(organizationIDs, now));
      return {
        items: rows.map((row) =>
          mapOrganizationRow(row, {
            weeklyActivityCounts: buildWeeklyActivityCounts(
              activityRows,
              readText(row, organizationColumns.id)
            ),
            ownerNames,
            scoreRanges
          })
        ),
        totalCount: readNumber(rows[0] !== undefined ? rows[0] : {}, computedColumns.totalCount)
      };
    },
    listIndustries: async () => {
      const rows = await runQuery(buildIndustriesQuery());
      return buildIndustryOptions(rows.map((row) => readText(row, organizationColumns.industry)));
    },
    getOrganization,
    listContacts: async (query) => {
      const scoreInputs = await loadScoreInputs();
      const rows = await runQuery(buildContactListQuery(query, scoreInputs, getNow()));
      return {
        items: rows.map((row) => mapContactRow(row, scoreInputs.leadScoreSettings.ranges)),
        totalCount: readNumber(rows[0] !== undefined ? rows[0] : {}, computedColumns.totalCount)
      };
    },
    getContact: async (contactID) => {
      const now = getNow();
      const scoreInputs = await loadScoreInputs();
      const leadRanges = scoreInputs.leadScoreSettings.ranges;
      const contactRow = (
        await runQuery(buildContactsQuery({ contactID }, 1, scoreInputs, now))
      )[0];
      if (contactRow === undefined) return null;
      const contact = mapContactRow(contactRow, leadRanges);
      const [organizationRows, eventRows, relatedRows, ownerNames] = await Promise.all([
        runQuery(buildOrganizationQuery(contact.organizationID, scoreInputs, now)),
        runQuery(buildEventsQuery({ contactID }, now)),
        runQuery(
          buildContactsQuery(
            { organizationIDs: [contact.organizationID] },
            relatedContactLimit + 1,
            scoreInputs,
            now
          )
        ),
        loadOwnerNames(api)
      ]);
      const organizationRow = organizationRows[0];
      if (organizationRow === undefined) return null;
      return {
        contact,
        organization: mapOrganizationRow(organizationRow, {
          ownerNames,
          scoreRanges: scoreInputs.scoreSettings.ranges
        }),
        activities: mapEvents(eventRows).map((event) => mapActivity(event, contactID)),
        relatedContacts: relatedRows
          .map((row) => mapContactRow(row, leadRanges))
          .filter((candidate) => candidate.contactID !== contactID)
          .slice(0, relatedContactLimit)
      };
    }
  };
}
