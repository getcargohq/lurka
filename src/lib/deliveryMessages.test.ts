import { describe, expect, it } from 'vitest';
import type { TodayItem, TodayList } from '../types';
import {
  formatAlertForSlack,
  formatDailyListEmail,
  formatDailyListForSlack
} from './deliveryMessages';

function buildItem(
  organizationID: string,
  name: string,
  priority: TodayItem['priority'],
  reason: string,
  contactName: string,
  contactTitle: string
): TodayItem {
  return {
    organization: { organizationID, name } as TodayItem['organization'],
    contact: { name: contactName, title: contactTitle } as TodayItem['contact'],
    priority,
    reason,
    occurredAt: '2026-11-19T09:00:00.000Z'
  };
}

const fundedItem = buildItem(
  'org-1',
  'Acme & Co',
  'call-today',
  'Raised a $20M Series B',
  'Jane Doe',
  'VP Sales'
);
const hiringItem = buildItem(
  'org-2',
  'Globex',
  'worth-a-look',
  'Hiring a Head of RevOps.',
  'Sam Lee',
  ''
);

const today: TodayList = {
  userFirstName: 'Camille',
  items: [fundedItem, hiringItem],
  quietOrganizationCount: 38,
  foundCompanyCount: 0,
  week: { worthHelloCount: 2, reachedCount: 0, repliedCount: 0 }
};

const quietToday: TodayList = { ...today, items: [] };

describe('the daily list message', () => {
  it('Slack groups companies by priority and links each to the app', () => {
    expect(formatDailyListForSlack(today, 'https://signals.example.com/')).toBe(
      [
        '*2 companies are worth a hello today.*',
        '*Call today*\n• <https://signals.example.com/app/organizations/org-1|Acme &amp; Co>: Raised a $20M Series B. Talk to Jane Doe, VP Sales.',
        '*Worth a look*\n• <https://signals.example.com/app/organizations/org-2|Globex>: Hiring a Head of RevOps. Talk to Sam Lee.',
        '<https://signals.example.com/app|Open your list>'
      ].join('\n\n')
    );
  });

  it('Slack leaves links out when the app address is not set', () => {
    expect(formatDailyListForSlack({ ...today, items: [hiringItem] }, '')).toBe(
      '*1 company is worth a hello today.*\n\n*Worth a look*\n• Globex: Hiring a Head of RevOps. Talk to Sam Lee.'
    );
  });

  it('a quiet day says so in one line', () => {
    expect(formatDailyListForSlack(quietToday, 'https://signals.example.com')).toBe(
      'Nothing new today. Your companies were quiet.'
    );
    expect(formatDailyListEmail(quietToday, '').subject).toBe('Your list today: all quiet');
  });

  it('a company with no contact yet says so instead of who to talk to', () => {
    const noContactItem = { ...fundedItem, contact: null };
    const list = { ...today, items: [noContactItem] };

    expect(formatDailyListForSlack(list, '')).toContain(
      '• Acme &amp; Co: Raised a $20M Series B. No contact yet.'
    );
    expect(formatDailyListEmail(list, '').bodyText).toContain(
      '- Acme & Co: Raised a $20M Series B. No contact yet.'
    );
    expect(formatAlertForSlack(noContactItem, '')).toBe(
      '*Call today: Acme &amp; Co*\nRaised a $20M Series B. No contact yet.'
    );
  });

  it('a contact named like the company is not a person to talk to', () => {
    const companyNamedContact = {
      ...fundedItem,
      contact: { name: 'acme & co ', title: '' } as TodayItem['contact']
    };

    expect(formatAlertForSlack(companyNamedContact, '')).toBe(
      '*Call today: Acme &amp; Co*\nRaised a $20M Series B. No contact yet.'
    );
  });

  it('Slack escapes names and reasons so they cannot break the message', () => {
    const trickyItem = buildItem(
      'org-3',
      'Bits <&> Bytes | Co',
      'call-today',
      'Raised <b>$5M</b> & more',
      'Jo <Jo>',
      ''
    );

    expect(formatAlertForSlack(trickyItem, 'https://signals.example.com')).toBe(
      '*Call today: <https://signals.example.com/app/organizations/org-3|Bits &lt;&amp;&gt; Bytes / Co>*\nRaised &lt;b&gt;$5M&lt;/b&gt; &amp; more. Talk to Jo &lt;Jo&gt;.'
    );
  });

  it('email escapes company names and keeps a plain text copy', () => {
    const email = formatDailyListEmail(today, 'https://signals.example.com');

    expect(email.subject).toBe('Your list today: 2 companies worth a hello');
    expect(email.bodyHTML).toContain(
      '<li><a href="https://signals.example.com/app/organizations/org-1"><strong>Acme &amp; Co</strong></a>: Raised a $20M Series B. Talk to Jane Doe, VP Sales.</li>'
    );
    expect(email.bodyText).toBe(
      [
        '2 companies are worth a hello today.',
        'Call today\n- Acme & Co: Raised a $20M Series B. Talk to Jane Doe, VP Sales.',
        'Worth a look\n- Globex: Hiring a Head of RevOps. Talk to Sam Lee.',
        'https://signals.example.com'
      ].join('\n\n')
    );
  });
});

describe('the instant alert', () => {
  it('names the priority, the company and who to talk to', () => {
    expect(formatAlertForSlack(fundedItem, 'https://signals.example.com')).toBe(
      '*Call today: <https://signals.example.com/app/organizations/org-1|Acme &amp; Co>*\nRaised a $20M Series B. Talk to Jane Doe, VP Sales.'
    );
  });
});
