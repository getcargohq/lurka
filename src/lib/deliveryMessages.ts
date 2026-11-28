import type { DeliveryEmail, TodayItem, TodayList } from '../types';
import { priorityLabels } from './copy';
import { buildOrganizationPath, todayPath } from './routes';

const quietListText = 'Nothing new today. Your companies were quiet.';

function buildAppURL(appURL: string, path: string): string {
  return `${appURL.replace(/\/+$/, '')}${path}`;
}

function buildOrganizationURL(appURL: string, organizationID: string): string {
  return buildAppURL(appURL, buildOrganizationPath(organizationID));
}

function isSamePlace(first: string, second: string): boolean {
  return first.trim().toLowerCase() === second.trim().toLowerCase();
}

function describeAdvice(item: TodayItem): string {
  const name = item.contact !== null ? item.contact.name.trim() : '';
  if (name === '' || isSamePlace(name, item.organization.name) === true) return 'No contact yet.';
  const title = item.contact !== null ? item.contact.title.trim() : '';
  return `Talk to ${title === '' ? name : `${name}, ${title}`}.`;
}

function describeItem(item: TodayItem): string {
  const reason = item.reason.trim().replace(/\.+$/, '');
  const advice = describeAdvice(item);
  return reason === '' ? advice : `${reason}. ${advice}`;
}

function escapeSlack(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function linkSlack(text: string, url: string): string {
  const label = escapeSlack(text).replace(/\|/g, '/');
  return url === '' ? label : `<${url}|${label}>`;
}

function linkOrganizationSlack(item: TodayItem, appURL: string): string {
  const url = appURL === '' ? '' : buildOrganizationURL(appURL, item.organization.organizationID);
  return linkSlack(item.organization.name, url);
}

function countCompanies(count: number): string {
  return count === 1 ? '1 company' : `${count} companies`;
}

function describeWorthAHello(count: number): string {
  return `${countCompanies(count)} ${count === 1 ? 'is' : 'are'} worth a hello today.`;
}

function groupItems(items: TodayItem[]): [string, TodayItem[]][] {
  const groups: [string, TodayItem[]][] = [
    [priorityLabels['call-today'], items.filter((item) => item.priority === 'call-today')],
    [priorityLabels['worth-a-look'], items.filter((item) => item.priority === 'worth-a-look')]
  ];
  return groups.filter(([, groupItemsList]) => groupItemsList.length > 0);
}

export function formatDailyListForSlack(today: TodayList, appURL: string): string {
  if (today.items.length === 0) return quietListText;
  const heading = `*${describeWorthAHello(today.items.length)}*`;
  const sections = groupItems(today.items).map(([label, items]) =>
    [
      `*${label}*`,
      ...items.map(
        (item) => `• ${linkOrganizationSlack(item, appURL)}: ${escapeSlack(describeItem(item))}`
      )
    ].join('\n')
  );
  const footer = appURL === '' ? [] : [linkSlack('Open your list', buildAppURL(appURL, todayPath))];
  return [heading, ...sections, ...footer].join('\n\n');
}

export function formatAlertForSlack(item: TodayItem, appURL: string): string {
  return `*${priorityLabels[item.priority]}: ${linkOrganizationSlack(item, appURL)}*\n${escapeSlack(describeItem(item))}`;
}

function escapeHTML(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function linkOrganizationHTML(item: TodayItem, appURL: string): string {
  const name = escapeHTML(item.organization.name);
  if (appURL === '') return `<strong>${name}</strong>`;
  const url = escapeHTML(buildOrganizationURL(appURL, item.organization.organizationID));
  return `<a href="${url}"><strong>${name}</strong></a>`;
}

function formatItemHTML(item: TodayItem, appURL: string): string {
  return `<li>${linkOrganizationHTML(item, appURL)}: ${escapeHTML(describeItem(item))}</li>`;
}

export function formatDailyListEmail(today: TodayList, appURL: string): DeliveryEmail {
  const count = today.items.length;
  const subject =
    count === 0
      ? 'Your list today: all quiet'
      : `Your list today: ${countCompanies(count)} worth a hello`;
  const heading = count === 0 ? quietListText : describeWorthAHello(count);
  const sections = groupItems(today.items).map(
    ([label, items]) =>
      `<p><strong>${escapeHTML(label)}</strong></p><ul>${items.map((item) => formatItemHTML(item, appURL)).join('')}</ul>`
  );
  const footer =
    appURL === ''
      ? ''
      : `<p><a href="${escapeHTML(buildAppURL(appURL, todayPath))}">Open your list</a></p>`;
  const textSections = groupItems(today.items).map(([label, items]) =>
    [label, ...items.map((item) => `- ${item.organization.name}: ${describeItem(item)}`)].join('\n')
  );
  return {
    subject,
    bodyHTML: `<p>${escapeHTML(heading)}</p>${sections.join('')}${footer}`,
    bodyText: [heading, ...textSections, ...(appURL === '' ? [] : [appURL])].join('\n\n')
  };
}
