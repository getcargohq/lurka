import { readServerActionData } from '@/lib/serverActionResult';
import { readContactAction } from '@/server/actions/contacts';
import { rewriteMessageAction, writeFirstMessageAction } from '@/server/actions/organizations';
import { readSettingsAction } from '@/server/actions/settings';
import { readTodayAction } from '@/server/actions/today';
import type { ContactDetail, Settings, SuggestedMessage, TodayList } from '@/types';

export async function fetchToday(): Promise<TodayList> {
  return readServerActionData(await readTodayAction());
}

export async function fetchContact(contactID: string): Promise<ContactDetail> {
  return readServerActionData(await readContactAction(contactID));
}

export async function fetchSettings(): Promise<Settings> {
  return readServerActionData(await readSettingsAction());
}

export async function requestFirstMessage(organizationID: string): Promise<SuggestedMessage> {
  return readServerActionData(await writeFirstMessageAction(organizationID));
}

export async function requestRewrittenMessage(organizationID: string): Promise<SuggestedMessage> {
  return readServerActionData(await rewriteMessageAction(organizationID));
}
