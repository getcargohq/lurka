/** The steps of the share loop Lurka counts, in the order a visitor goes through them. */
export type LoopEvent =
  | 'checked'
  | 'shareClicked'
  | 'unlockClicked'
  | 'workspaceChosen'
  | 'unlocked';

export type LoopDay = { day: string; counts: Record<LoopEvent, number> };
