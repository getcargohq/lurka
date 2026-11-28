import { z } from 'zod';
import {
  companySizes,
  dailyLeadLimitMax,
  fundingStages,
  signalKindInfo,
  signalKindSlugs
} from './signalKinds';

const term = z.string().trim().min(1).max(80);
const terms = z.array(term).max(20, { error: 'Keep it to 20 or fewer.' });

export const signalDraft = z
  .object({
    kind: z.enum(signalKindSlugs, { error: 'Choose what to look out for.' }),
    name: z
      .string()
      .trim()
      .min(1, { error: 'Give the signal a name.' })
      .max(60, { error: 'Keep the name to 60 characters.' }),
    reach: z.enum(['market', 'watchlist']),
    filters: z.object({
      companySizes: z.array(z.enum(companySizes)),
      jobTitles: terms,
      keywords: terms,
      tool: z.string().trim().max(80),
      fundingStages: z.array(z.enum(fundingStages))
    }),
    dailyLeadLimit: z
      .number()
      .int()
      .min(1, { error: 'Deliver at least 1 lead a day.' })
      .max(dailyLeadLimitMax, { error: `Deliver at most ${dailyLeadLimitMax} leads a day.` })
  })
  .superRefine((draft, context) => {
    const info = signalKindInfo[draft.kind];
    if (draft.reach === 'watchlist' && info.canWatch === false) {
      context.addIssue({
        code: 'custom',
        path: ['reach'],
        message: `${info.title} runs market-wide only.`
      });
    }
    const required = info.requiredField;
    if (required === null) return;
    const value = draft.filters[required];
    const isEmpty = typeof value === 'string' ? value === '' : value.length === 0;
    if (isEmpty === true) {
      context.addIssue({
        code: 'custom',
        path: ['filters', required],
        message: requiredMessages[required]
      });
    }
  });

const requiredMessages: Record<string, string> = {
  jobTitles: 'Add at least one job title.',
  keywords: 'Add at least one keyword.',
  tool: 'Name the tool to look out for.'
};

export const signalID = z.string().min(1, { error: 'Choose a signal.' });
