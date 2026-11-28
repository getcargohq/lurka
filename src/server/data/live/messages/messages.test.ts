import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import type { OrganizationDetail, Settings, SuggestedMessage } from '../../../../types';
import { buildTestSettings } from '../settings/settings.fixtures';
import {
  liveErrorResult,
  livePlaceholderResult,
  liveSchemaResult,
  liveWrittenMessage
} from './instructResults.fixtures';
import {
  createLiveMessages,
  readStoredMessage,
  sellerLanguageRule,
  unwrittenMessageError
} from './messages';

type RecordedCall = {
  endpoint: string;
  payload: unknown;
};

type ExecutedData = {
  model: string;
  prompt: string;
};

const settings: Settings = buildTestSettings();

const writtenText = liveWrittenMessage;

const fundedDetail = {
  organization: {
    organizationID: 'org-1',
    name: 'Acme Analytics',
    domain: 'acme.io',
    industry: 'Software',
    employeeCount: 120,
    about: 'Analytics for finance teams.'
  },
  whyNow: {
    eventID: 'event-1',
    organizationID: 'org-1',
    momentSlug: 'raised-money',
    occurredAt: '2026-11-17T09:00:00.000Z',
    summary: 'Acme Analytics raised a $20M Series A.',
    sourceLabel: 'Funding',
    sourceURL: ''
  },
  suggestedMessage: null,
  primaryContact: { name: 'Dana Lee', title: 'VP Sales' }
} as unknown as OrganizationDetail;

function buildFakeApi(calls: RecordedCall[], result: unknown = liveSchemaResult): Api {
  return {
    orchestration: {
      action: {
        execute: async (payload: unknown) => {
          calls.push({ endpoint: 'execute', payload });
          return result;
        }
      }
    },
    storage: {
      record: {
        create: async (payload: unknown) => {
          calls.push({ endpoint: 'createRecord', payload });
          return {};
        }
      }
    }
  } as unknown as Api;
}

function buildMessages(
  detail: OrganizationDetail | null,
  result?: unknown,
  savedSettings = settings
) {
  const calls: RecordedCall[] = [];
  const messages = createLiveMessages({
    api: buildFakeApi(calls, result),
    runQuery: async () => [],
    getOrganization: async () => detail,
    getSettings: async () => savedSettings,
    getModelUUID: async () => 'company-state-uuid'
  });
  return { messages, calls };
}

function readExecutedData(calls: RecordedCall[]): ExecutedData {
  const execute = calls.find((call) => call.endpoint === 'execute');
  if (!execute) throw new Error('The AI step did not run.');
  return (execute.payload as { data: ExecutedData }).data;
}

describe('writing the suggested message', () => {
  it('writes the first message from the buying moment and keeps it on the company', async () => {
    const { messages, calls } = buildMessages(fundedDetail);

    const message = await messages.rewriteMessage('org-1');

    expect(message).toEqual({ text: writtenText, variantIndex: 0 });
    const { prompt } = readExecutedData(calls);
    expect(prompt).toContain('Acme Analytics raised a $20M Series A.');
    expect(prompt).toContain('Dana Lee, VP Sales');
    expect(prompt).toContain('Camille Martin');
    expect(prompt).not.toContain('Current message');
    expect(calls[calls.length - 1]).toEqual({
      endpoint: 'createRecord',
      payload: {
        modelUuid: 'company-state-uuid',
        data: { account_id: 'org-1', suggested_message: writtenText, message_variant: 0 }
      }
    });
  });

  it('a rewrite asks for a different version of the message the rep is looking at', async () => {
    const { messages, calls } = buildMessages({
      ...fundedDetail,
      suggestedMessage: { text: 'Stored but stale.', variantIndex: 1 }
    });
    const shownMessage: SuggestedMessage = {
      text: 'Congrats on the round, Dana.',
      variantIndex: 2
    };

    const message = await messages.rewriteMessage('org-1', shownMessage);

    expect(message?.variantIndex).toBe(3);
    const { prompt } = readExecutedData(calls);
    expect(prompt).toContain('Congrats on the round, Dana.');
    expect(prompt).not.toContain('Stored but stale.');
  });

  it('a rewrite without a shown message starts from the stored one', async () => {
    const { messages, calls } = buildMessages({
      ...fundedDetail,
      suggestedMessage: { text: 'Stored message.', variantIndex: 4 }
    });

    const message = await messages.rewriteMessage('org-1');

    expect(message?.variantIndex).toBe(5);
    expect(readExecutedData(calls).prompt).toContain('Stored message.');
  });

  it('spends nothing on a company with no buying moment', async () => {
    const { messages, calls } = buildMessages({ ...fundedDetail, whyNow: null });

    expect(await messages.rewriteMessage('org-1')).toBeNull();
    expect(calls).toEqual([]);
  });

  it('spends nothing on a company that does not exist', async () => {
    const { messages, calls } = buildMessages(null);

    expect(await messages.rewriteMessage('missing')).toBeNull();
    expect(calls).toEqual([]);
  });

  it('keeps the old message when the AI step fails without throwing', async () => {
    const { messages, calls } = buildMessages(fundedDetail, liveErrorResult);

    await expect(messages.rewriteMessage('org-1')).rejects.toThrow(unwrittenMessageError);
    expect(calls.map((call) => call.endpoint)).toEqual(['execute']);
  });

  it('never keeps a message with placeholders like [Name]', async () => {
    const { messages, calls } = buildMessages(fundedDetail, livePlaceholderResult);

    await expect(messages.rewriteMessage('org-1')).rejects.toThrow(unwrittenMessageError);
    expect(calls.map((call) => call.endpoint)).toEqual(['execute']);
  });
});

describe('what the rep sells', () => {
  it('asks for the message in the language of the description', async () => {
    const { messages, calls } = buildMessages(fundedDetail, undefined, {
      ...settings,
      sellerDescription: 'Logiciel de paie pour les cliniques.'
    });

    await messages.rewriteMessage('org-1');

    expect(readExecutedData(calls).prompt).toContain(sellerLanguageRule);
  });

  it('leaves the language alone when nothing is saved', async () => {
    const { messages, calls } = buildMessages(fundedDetail);

    await messages.rewriteMessage('org-1');

    expect(readExecutedData(calls).prompt).not.toContain(sellerLanguageRule);
  });

  it('builds the message on the saved description of what the team sells', async () => {
    const { messages, calls } = buildMessages(fundedDetail, undefined, {
      ...settings,
      sellerDescription: 'Payroll software for clinics.'
    });

    await messages.rewriteMessage('org-1');

    const { prompt } = readExecutedData(calls);
    expect(prompt).toContain('What the rep sells: Payroll software for clinics.');
    expect(prompt).not.toContain('not given');
  });

  it('tells the message to make no product claims when nothing is saved', async () => {
    const { messages, calls } = buildMessages(fundedDetail);

    await messages.rewriteMessage('org-1');

    expect(readExecutedData(calls).prompt).toContain(
      'What the rep sells: not given. Make no claim about the rep’s product'
    );
  });
});

describe('reading the stored message', () => {
  it('shows the stored message with its version', () => {
    expect(readStoredMessage({ suggested_message: 'Hi Dana.', message_variant: 2 })).toEqual({
      text: 'Hi Dana.',
      variantIndex: 2
    });
  });

  it('shows no message when none was written yet', () => {
    expect(readStoredMessage({ suggested_message: null })).toBeNull();
  });
});
