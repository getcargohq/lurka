import type { CargoClient } from '../server/data/client.types';
import type { HomeData } from '../types';

export async function loadHome(
  client: Pick<CargoClient, 'getSettings' | 'getToday'>
): Promise<HomeData> {
  const todayRequest = client.getToday();
  todayRequest.catch(() => null);
  const settings = await client.getSettings();
  return { settings, todayRequest };
}
