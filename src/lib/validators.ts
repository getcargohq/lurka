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

export const contactBody = z.object({
  handle: z.string().regex(/^\w{1,15}$/, 'That is not an X handle.'),
  kind: z.enum(['email', 'phone'], 'Ask for an email or a phone.')
});

/** The loop steps a browser reports itself: the clicks that leave the page. */
export const loopClickBody = z.object({ event: z.enum(['shareClicked', 'unlockClicked']) });
