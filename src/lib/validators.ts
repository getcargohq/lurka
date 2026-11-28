import { z } from 'zod';

export const sellsToLimit = 160;

export const postURLBody = z
  .string({ error: 'Paste a link to an X post.' })
  .trim()
  .min(1, { error: 'Paste a link to an X post.' })
  .max(500, { error: 'That link is too long to be an X post.' });

export const sellsToBody = z
  .string({ error: 'Say who they sell to, in plain words.' })
  .trim()
  .max(sellsToLimit, { error: `Keep it under ${sellsToLimit} characters.` });

export const workspaceNameBody = z
  .string({ error: 'Name the workspace.' })
  .trim()
  .min(1, { error: 'Name the workspace.' })
  .max(80, { error: 'Keep the name under 80 characters.' });

export const leaderboardSchema = z.object({
  weekOf: z.string(),
  isSample: z.boolean(),
  note: z.string(),
  entries: z.array(
    z.object({
      postID: z.string(),
      launch: z.string(),
      handle: z.string(),
      views: z.number().nonnegative(),
      engaged: z.number().nonnegative(),
      couldBuy: z.number().nonnegative()
    })
  )
});
