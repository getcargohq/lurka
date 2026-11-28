import { z } from 'zod';
import { leadScoreSettings, organizationScoreSettings } from './scoreValidators';
import { sellerDescriptionLimit } from './settingsRules';
import { isValidTimeZone } from './timeZone';

const connectionSlugs = ['hubspot', 'salesforce', 'slack'] as const;

function wholeNumber(label: string): z.ZodString {
  return z.string().regex(/^\d+$/, `${label} must be a whole number.`);
}

const sellerDescriptionMessage = `Describe what you sell in up to ${sellerDescriptionLimit} characters.`;

const unreadableRequest = { error: 'We could not read that request.' };

const organizationID = z
  .string({ error: 'Choose a company.' })
  .min(1, { error: 'Choose a company.' });

export const organizationListQuery = z.object(
  {
    view: z
      .enum(['all', 'saved', 'fastest-growing', 'new'], { error: 'Choose a list to show.' })
      .default('all'),
    search: z.string({ error: 'Search must be text.' }).default(''),
    scoreBand: z
      .enum(['any', 'Excellent', 'Good', 'Fair', 'Not a fit'], {
        error: 'Choose a score to filter by.'
      })
      .default('any'),
    industry: z.string({ error: 'Choose an industry.' }).default(''),
    sortBy: z
      .enum(
        ['organizationScore', 'name', 'contactCount', 'contactGrowthPercent', 'employeeCount'],
        {
          error: 'Choose a column to sort by.'
        }
      )
      .default('organizationScore'),
    sortDirection: z
      .enum(['ascending', 'descending'], { error: 'Sort ascending or descending.' })
      .default('descending'),
    limit: wholeNumber('Page size').default('20'),
    offset: wholeNumber('Offset').default('0'),
    pageNumber: wholeNumber('Page number').default('1')
  },
  unreadableRequest
);

export const contactQuery = z.object(
  { contactID: z.string({ error: 'Choose a contact.' }).min(1, { error: 'Choose a contact.' }) },
  unreadableRequest
);

export const saveOrganizationBody = z.object(
  {
    organizationID,
    shouldSave: z.boolean({ error: 'Say whether to save the company or remove it from Saved.' })
  },
  unreadableRequest
);

export const organizationBody = z.object({ organizationID }, unreadableRequest);

export const feedbackBody = z.object(
  {
    organizationID,
    isUseful: z.boolean({ error: 'Say whether this company was useful.' })
  },
  unreadableRequest
);

export const settingsBody = z.object(
  {
    connections: z
      .partialRecord(
        z.enum(connectionSlugs),
        z.boolean({ error: 'Choose which tools are connected.' }),
        {
          error: 'Choose which tools are connected.'
        }
      )
      .optional(),
    alerts: z
      .object(
        {
          isEnabled: z.boolean({ error: 'Say whether to send instant alerts.' }),
          slackChannel: z
            .string({ error: 'Pick a Slack channel.' })
            .min(1, { error: 'Pick a Slack channel.' }),
          slackChannelLabel: z.string({ error: 'Pick a Slack channel.' }),
          timeZone: z
            .string({ error: 'Choose a time zone.' })
            .refine(isValidTimeZone, { error: 'Choose a time zone like Europe/Paris.' })
        },
        { error: 'Choose where alerts go.' }
      )
      .partial()
      .optional(),
    sellerDescription: z
      .string({ error: sellerDescriptionMessage })
      .trim()
      .max(sellerDescriptionLimit, { error: sellerDescriptionMessage })
      .optional(),
    scores: z
      .object({
        organization: organizationScoreSettings.optional(),
        lead: leadScoreSettings.optional()
      })
      .optional()
  },
  unreadableRequest
);

const pickedSlack = { error: 'Pick a Slack channel or person.' };

export const personalDailyListBody = z.object(
  {
    isEnabled: z.boolean({ error: 'Say whether to send your daily list.' }),
    hour: z
      .number({ error: 'Choose an hour.' })
      .int({ error: 'Choose an hour.' })
      .min(0, { error: 'Choose an hour.' })
      .max(23, { error: 'Choose an hour.' }),
    timeZone: z
      .string({ error: 'Choose a time zone.' })
      .refine(isValidTimeZone, { error: 'Choose a time zone like Europe/Paris.' }),
    destination: z.discriminatedUnion(
      'kind',
      [
        z.object({ kind: z.literal('email') }),
        z.object({
          kind: z.literal('slack'),
          channelId: z.string(pickedSlack).min(1, pickedSlack),
          channelLabel: z.string(pickedSlack)
        })
      ],
      { error: 'Choose where your daily list goes.' }
    )
  },
  unreadableRequest
);

export const connectorPickBody = z.object(
  {
    slug: z.enum(connectionSlugs, { error: 'Choose a tool.' }),
    connectorUuid: z.string({ error: 'Pick a connector.' }).min(1).nullable()
  },
  unreadableRequest
);

export const workspaceNameBody = z
  .string({ error: 'Name the workspace.' })
  .trim()
  .min(1, { error: 'Name the workspace.' })
  .max(80, { error: 'Keep the name under 80 characters.' });

const csvText = z
  .string({ error: 'Upload the file as text.' })
  .max(5_000_000, { error: 'That file is too large. Keep it under 5 MB.' });

export const csvImportBody = z
  .object(
    { organizationsCsv: csvText.optional(), contactsCsv: csvText.optional() },
    unreadableRequest
  )
  .refine(
    (body) =>
      (body.organizationsCsv !== undefined && body.organizationsCsv !== '') ||
      (body.contactsCsv !== undefined && body.contactsCsv !== ''),
    'Choose at least one file.'
  );
