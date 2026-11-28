import { defineWorkflow } from '@cargo-ai/cdk';
import { z } from 'zod';
import type { SlackConnector } from './connectors';
import { alertsInput, appURL, recordLimit } from './deliveryConfig';
import { deliveriesModel, feedCompaniesModel, feedEventsModel, feedPeopleModel } from './models';
import { buildAlertMessages } from './scripts/buildAlertMessages';
import { chooseSlackDestination } from './scripts/chooseSlackDestination';
import { listAlertOrganizations } from './scripts/listAlertOrganizations';
import { planAlerts } from './scripts/planAlerts';

export function buildAlertWorkflow(slack: SlackConnector) {
  return defineWorkflow(
    'tiltly-instant-alerts',
    {
      input: alertsInput,
      output: z.object({ companyCount: z.number() }),
      uses: { slack },
      imports: {
        appURL,
        recordLimit,
        feedEventsModel,
        feedCompaniesModel,
        feedPeopleModel,
        deliveriesModel,
        planAlerts,
        listAlertOrganizations,
        buildAlertMessages,
        chooseSlackDestination
      }
    },
    ({ input, model, uses }) => {
      const plan = planAlerts({ alerts: input });
      if (plan.shouldSend) {
        const eventRecords = model.search({
          modelUuid: feedEventsModel.uuid,
          filter: {
            conjonction: 'and',
            groups: [
              {
                conjonction: 'and',
                conditions: [
                  {
                    kind: 'date',
                    columnSlug: '_emitted_at',
                    operator: 'greaterThan',
                    value: plan.eventsSince
                  }
                ]
              }
            ]
          },
          limit: recordLimit
        });
        const alerts = listAlertOrganizations({ eventRecords });
        // The SDK types an array result without an iterator, though it compiles for…of into a
        // group node. Types are stripped before the SDK reads the body, so the cast is only for tsc.
        for (const organizationID of alerts.organizationIDs as unknown as string[]) {
          const deliveryKey = `alert:${organizationID}:${plan.day}`;
          const earlierDeliveries = model.search({
            modelUuid: deliveriesModel.uuid,
            filter: {
              conjonction: 'and',
              groups: [
                {
                  // Yesterday's key too while the window reaches back past midnight.
                  conjonction: 'or',
                  conditions: [
                    {
                      kind: 'string',
                      columnSlug: 'delivery_key',
                      operator: 'is',
                      values: deliveryKey
                    },
                    {
                      kind: 'string',
                      columnSlug: 'delivery_key',
                      operator: 'is',
                      values: `alert:${organizationID}:${plan.windowStartDay}`
                    }
                  ]
                }
              ]
            },
            limit: 1
          });
          if (earlierDeliveries.length === 0) {
            // The companies and people Today shows: the feed, not only the target accounts.
            const organizationRecords = model.search({
              modelUuid: feedCompaniesModel.uuid,
              filter: {
                conjonction: 'and',
                groups: [
                  {
                    conjonction: 'and',
                    conditions: [
                      {
                        kind: 'string',
                        columnSlug: 'id',
                        operator: 'is',
                        values: organizationID
                      }
                    ]
                  }
                ]
              },
              limit: 1
            });
            const contactRecords = model.search({
              modelUuid: feedPeopleModel.uuid,
              filter: {
                conjonction: 'and',
                groups: [
                  {
                    conjonction: 'and',
                    conditions: [
                      {
                        kind: 'string',
                        columnSlug: 'account_id',
                        operator: 'is',
                        values: organizationID
                      }
                    ]
                  }
                ]
              },
              limit: 50
            });
            const messages = buildAlertMessages({
              organizationID,
              organizationRecords,
              contactRecords,
              eventRecords,
              appURL
            });
            if (messages.isReady) {
              const channels = uses.slack.listChannels({
                includePrivate: true
              });
              const users = uses.slack.listUsers({});
              const destination = chooseSlackDestination({
                requested: plan.slackChannel,
                channels,
                users,
                destinations: plan.destinations
              });
              if (destination.isFound) {
                uses.slack.postMessage({
                  channelId: destination.channelID,
                  format: 'markdown',
                  body: messages.slackBody,
                  disableUnfurling: true
                });
              }
              model.insert({
                modelUuid: deliveriesModel.uuid,
                mappings: [
                  { columnSlug: 'delivery_key', value: deliveryKey },
                  { columnSlug: 'kind', value: 'alert' },
                  {
                    columnSlug: 'destinations',
                    value: destination.destinations
                  },
                  { columnSlug: 'sent_at', value: plan.sentAt }
                ]
              });
            }
          }
        }
        return { companyCount: alerts.organizationIDs.length };
      }
      return { companyCount: 0 };
    }
  );
}
