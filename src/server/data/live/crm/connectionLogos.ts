import 'server-only';
import type { Api } from '@cargo-ai/api';
import { connections } from '../../../../lib/connections';
import type { ConnectionSlug } from '../../../../types';

/** Logos almost never change, so each is read from Cargo once per server. */
const cachedLogos = new Map<ConnectionSlug, Promise<string | null>>();

async function fetchLogo(api: Api, slug: ConnectionSlug): Promise<string | null> {
  try {
    const { integration } = await api.connection.integration.get({ slug });
    return integration.icon;
  } catch {
    cachedLogos.delete(slug);
    return null;
  }
}

function readLogo(api: Api, slug: ConnectionSlug): Promise<string | null> {
  const cached = cachedLogos.get(slug);
  if (cached !== undefined) return cached;
  const logo = fetchLogo(api, slug);
  cachedLogos.set(slug, logo);
  return logo;
}

/** Cargo's logo for each tool Tiltly works with, as SVG markup. */
export async function readConnectionLogos(
  api: Api
): Promise<Partial<Record<ConnectionSlug, string>>> {
  const logos = await Promise.all(
    connections.map(async (connection) => [connection.slug, await readLogo(api, connection.slug)])
  );
  return Object.fromEntries(logos.filter(([, logo]) => logo !== null));
}
