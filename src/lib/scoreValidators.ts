import { z } from 'zod';
import { momentSlugs } from './momentSlugs';

const scorePoints = z
  .number({ error: 'Points go from -10 to 10.' })
  .int({ error: 'Points must be a whole number.' })
  .min(-10, { error: 'Points go from -10 to 10.' })
  .max(10, { error: 'Points go from -10 to 10.' });

const percentMessage = { error: 'Use a whole number from 0 to 100.' };

const percent = z
  .number(percentMessage)
  .int(percentMessage)
  .min(0, percentMessage)
  .max(100, percentMessage);

function wholeDays(minimum: number) {
  const message = { error: `Use a whole number of days from ${minimum} to 365.` };
  return z.number(message).int(message).min(minimum, message).max(365, message);
}

const ruleID = z.string().min(1).max(40);

const sizeMessage = { error: 'Use a whole number of people.' };

const employeeCountLimit = z.number(sizeMessage).int(sizeMessage).min(0, sizeMessage).nullable();

const fitRule = z.discriminatedUnion('field', [
  z.object({
    ruleID,
    field: z.enum(['industry', 'location']),
    values: z
      .array(z.string().min(1).max(80))
      .min(1, { error: 'Add at least one value to each fit rule.' })
      .max(20, { error: 'Keep each fit rule to 20 values.' }),
    points: scorePoints
  }),
  z.object({
    ruleID,
    field: z.literal('employeeCount'),
    minimum: employeeCountLimit,
    maximum: employeeCountLimit,
    points: scorePoints
  }),
  z.object({ ruleID, field: z.literal('isInCRM'), points: scorePoints })
]);

const scoreRanges = z
  .object({ excellent: percent, good: percent, fair: percent })
  .refine((ranges) => ranges.excellent > ranges.good && ranges.good > ranges.fair, {
    error: 'Excellent must start above Good, and Good above Fair.'
  });

export const organizationScoreSettings = z.object({
  behaviorWeightPercent: percent,
  windowDays: wholeDays(1),
  momentPoints: z.record(z.enum(momentSlugs), scorePoints),
  newContactPoints: scorePoints,
  contactGrowth: z.object({
    thresholdPercent: z.number(percentMessage).int(percentMessage).min(0, percentMessage),
    points: scorePoints
  }),
  notUseful: z.object({
    days: wholeDays(0),
    points: scorePoints.max(0, { error: 'Marked not useful can only take points off.' })
  }),
  fitRules: z
    .array(fitRule)
    .max(20)
    .refine((rules) => new Set(rules.map((rule) => rule.ruleID)).size === rules.length, {
      error: 'Each rule needs its own ID.'
    }),
  ranges: scoreRanges
});

const titleRule = z.object({
  ruleID,
  keywords: z
    .array(z.string().trim().min(1).max(60))
    .min(1, { error: 'Add at least one word to each title rule.' })
    .max(20, { error: 'Keep each title rule to 20 words.' }),
  points: scorePoints
});

export const leadScoreSettings = z.object({
  windowDays: wholeDays(1),
  momentPoints: z.record(z.enum(momentSlugs), scorePoints),
  newToCompanyPoints: scorePoints,
  organizationPoints: scorePoints.min(0, { error: 'Company score points go from 0 to 10.' }),
  titleRules: z
    .array(titleRule)
    .max(20)
    .refine((rules) => new Set(rules.map((rule) => rule.ruleID)).size === rules.length, {
      error: 'Each rule needs its own ID.'
    }),
  ranges: scoreRanges
});

export const scoreSettings = z.object({
  organization: organizationScoreSettings,
  lead: leadScoreSettings
});
