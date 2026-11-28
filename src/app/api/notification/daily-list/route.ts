import { NextResponse } from 'next/server';
import { checkCargoRequest, rememberAnswered } from '@/server/cargo/requestSignature';
import { readAppURL } from '@/server/cargo/settings';
import { composeDailyList } from '@/server/data/live/notification/composeDailyList';

export const maxDuration = 60;

/** Where Cargo asks for a person's daily list, each day their subscription is due. */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const isFromCargo = await checkCargoRequest(request, rawBody);
  const appURL = readAppURL();
  const result = await composeDailyList({
    rawBody,
    isFromCargo,
    appURL: appURL !== undefined ? appURL : ''
  });
  rememberAnswered(request, { isFromCargo, status: result.status });
  return NextResponse.json(result.body, { status: result.status });
}
