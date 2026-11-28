import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { chooseCRMName } from '../lib/connections';
import { loadHome } from '../lib/home';
import { onboardingPath, signInPath, updatingPath } from '../lib/routes';
import type { ContactListQuery, IndustryOption, OrganizationListQuery } from '../types';
import { getCurrent, isWorkspaceSetUp, isWorkspaceUpdating } from './cargo/current';
import { AccessRefusedError, WorkspaceNotPickedError } from './cargo/errors';
import type { CargoClient } from './data/client.types';
import { openCargoSession } from './data/session';

/**
 * The client every product page reads through. Signed out goes to Cargo
 * sign-in; a workspace not picked yet, or where Tiltly was never
 * deployed, goes to onboarding; one missing models this version reads waits
 * on the updating page.
 */
async function openCargoClient(): Promise<CargoClient> {
  await connection();
  if ((await getCurrent()).outcome === 'signedOut') redirect(signInPath);
  if ((await isWorkspaceSetUp()) === false) redirect(onboardingPath);
  if ((await isWorkspaceUpdating()) === true) redirect(updatingPath);
  try {
    const { client } = await openCargoSession();
    return client;
  } catch (error) {
    if (error instanceof AccessRefusedError) redirect(signInPath);
    if (error instanceof WorkspaceNotPickedError) redirect(onboardingPath);
    throw error;
  }
}

function requireFound<Data>(data: Data | null): Data {
  if (data === null) notFound();
  return data;
}

export const readOrganizationPage = cache(async (query: OrganizationListQuery) => {
  const client = await openCargoClient();
  return client.listOrganizations(query);
});

export const readIndustryOptions = cache(async (): Promise<IndustryOption[]> => {
  try {
    const client = await openCargoClient();
    return await client.listIndustries();
  } catch {
    return [];
  }
});

export const readHome = cache(async () => {
  const client = await openCargoClient();
  return loadHome(client);
});

export const readOrganizationDetail = cache(async (organizationIDPromise: Promise<string>) => {
  const [client, organizationID] = await Promise.all([openCargoClient(), organizationIDPromise]);
  return requireFound(await client.getOrganization(organizationID));
});

export const readContactDetail = cache(async (contactIDPromise: Promise<string>) => {
  const [client, contactID] = await Promise.all([openCargoClient(), contactIDPromise]);
  return requireFound(await client.getContact(contactID));
});

export const readContactPage = cache(async (queryPromise: Promise<ContactListQuery>) => {
  const [client, query] = await Promise.all([openCargoClient(), queryPromise]);
  return client.listContacts(query);
});

export const readSettings = cache(async () => {
  const client = await openCargoClient();
  return client.getSettings();
});

export const readCRMName = cache(async () => chooseCRMName((await readSettings()).connections));
