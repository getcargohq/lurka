import 'server-only';
import { moments } from '../../../../lib/moments';
import type { OrganizationDetail, SuggestedMessage } from '../../../../types';
import { organizationColumns } from '../queries/columns';
import type { Row } from '../queries/rows';
import { readNumber, readOptionalText } from '../queries/rows';
import { writeCompanyState } from '../writes/companyState';
import type {
  InstructResult,
  LiveMessageDependencies,
  LiveMessages,
  MessageRequest
} from './messages.types';

const messageAction = {
  kind: 'connector',
  integrationSlug: 'openAi',
  actionSlug: 'instruct'
} as const;

const messageModel = 'gpt-5-mini';

const aboutCharacterLimit = 600;

const messageSchema = {
  type: 'object',
  properties: { message: { type: 'string' } },
  required: ['message'],
  additionalProperties: false
};

const systemPrompt = [
  'You write the first message a sales rep sends to someone at a company that just had a buying moment.',
  'Write two or three short sentences, under 70 words, in plain words a person would actually type.',
  'Mention the moment naturally, connect it to why the rep is reaching out, and end with one easy question.',
  'No subject line, no sign-off, no emojis, no hype words.',
  'Never write placeholders such as [Name], [Your Name] or [Company]. Use the names given exactly, and leave out any name you were not given.',
  'Address the person by first name when you know it.',
  'Return JSON with a single "message" field.'
].join(' ');

export const sellerLanguageRule =
  'Write the message in the language the description of what the rep sells is written in.';

export const unwrittenMessageError =
  'We could not write a message right now. Try again in a moment.';

function describeMoment(request: MessageRequest): string[] {
  const { whyNow } = request.detail;
  if (whyNow === null) return [];
  const moment = moments.find((candidate) => candidate.slug === whyNow.momentSlug);
  return [
    `Buying moment: ${moment !== undefined ? moment.shortLabel : whyNow.momentSlug}, ${whyNow.occurredAt.slice(0, 10)}.`,
    `What happened: ${whyNow.summary}`
  ];
}

function describeCompany(request: MessageRequest): string[] {
  const { organization } = request.detail;
  return [
    `Company: ${organization.name} (${organization.domain}).`,
    organization.industry !== '' ? `Industry: ${organization.industry}.` : '',
    organization.employeeCount > 0 ? `Employees: ${organization.employeeCount}.` : '',
    organization.about !== '' ? `About: ${organization.about.slice(0, aboutCharacterLimit)}` : ''
  ];
}

function describePerson(request: MessageRequest): string[] {
  const contact = request.detail.primaryContact;
  if (contact === null) return ['Person: unknown, write to the team.'];
  return [`Person: ${contact.name}${contact.title !== '' ? `, ${contact.title}` : ''}.`];
}

function describeSeller(request: MessageRequest): string[] {
  const sellerDescription = request.sellerDescription.trim();
  if (sellerDescription === '') {
    return [
      'What the rep sells: not given. Make no claim about the rep’s product, company or results. Just congratulate, show interest and ask the question.'
    ];
  }
  return [
    `What the rep sells: ${sellerDescription}`,
    'Only say what this description supports. Do not invent features, customers or results.',
    sellerLanguageRule
  ];
}

function describeRewrite(request: MessageRequest): string[] {
  if (request.currentMessage === null) return [];
  return [
    `Current message: ${request.currentMessage.text}`,
    'Write a different version: a new opening and a different angle. Do not reuse its sentences.'
  ];
}

function buildMessagePrompt(request: MessageRequest): string {
  return [
    request.repName !== '' ? `Rep: ${request.repName}.` : '',
    ...describeCompany(request),
    ...describeMoment(request),
    ...describePerson(request),
    ...describeSeller(request),
    ...describeRewrite(request)
  ]
    .filter(Boolean)
    .join('\n');
}

function buildMessageActionData(request: MessageRequest) {
  return {
    model: messageModel,
    prompt: buildMessagePrompt(request),
    advancedSettings: { systemPrompt },
    output: { responseFormat: 'json_schema', jsonSchema: messageSchema }
  };
}

const placeholderPattern = /\[[^\]]*\]/;

function readAnswerText(answer: unknown): string {
  if (typeof answer === 'string') return answer;
  if (typeof answer !== 'object' || answer === null || 'message' in answer === false) return '';
  const message = (answer as { message: unknown }).message;
  return typeof message === 'string' ? message : '';
}

function readWrittenMessage(result: unknown): string | null {
  const { run, runContext } = (
    result !== undefined && result !== null ? result : {}
  ) as InstructResult;
  if (run === undefined || run.status !== 'success') return null;
  const action = runContext !== undefined ? runContext.action : undefined;
  const text = readAnswerText(action !== undefined ? action.answer : undefined).trim();
  if (text === '' || placeholderPattern.test(text) === true) return null;
  return text;
}

export function readStoredMessage(row: Row): SuggestedMessage | null {
  const text = readOptionalText(row, organizationColumns.suggestedMessage);
  if (text === null) return null;
  return { text, variantIndex: readNumber(row, organizationColumns.messageVariant) };
}

export function createLiveMessages(dependencies: LiveMessageDependencies): LiveMessages {
  const { api, runQuery, getOrganization, getSettings, getModelUUID } = dependencies;
  const firstWrites = new Map<string, Promise<SuggestedMessage | null>>();

  async function writeMessage(request: MessageRequest): Promise<string> {
    const result = await api.orchestration.action.execute({
      action: messageAction,
      data: buildMessageActionData(request),
      waitUntilFinished: true
    });
    const text = readWrittenMessage(result);
    if (text !== null) return text;
    const { run } = result as InstructResult;
    const errorMessage = run !== undefined ? run.errorMessage : undefined;
    console.error(
      errorMessage !== undefined && errorMessage !== null
        ? errorMessage
        : 'The AI step gave no usable message.'
    );
    throw new Error(unwrittenMessageError);
  }

  async function writeAndStore(
    detail: OrganizationDetail,
    shownMessage: SuggestedMessage | null
  ): Promise<SuggestedMessage> {
    const settings = await getSettings();
    const text = await writeMessage({
      detail,
      repName: settings.userName,
      sellerDescription: settings.sellerDescription,
      currentMessage: shownMessage
    });
    const variantIndex = shownMessage !== null ? shownMessage.variantIndex + 1 : 0;
    await writeCompanyState(
      { api, runQuery, getModelUuid: getModelUUID },
      detail.organization.organizationID,
      { suggested_message: text, message_variant: variantIndex }
    );
    return { text, variantIndex };
  }

  async function writeFirstMessage(organizationID: string): Promise<SuggestedMessage | null> {
    const detail = await getOrganization(organizationID);
    if (detail === null || detail.whyNow === null) return null;
    if (detail.suggestedMessage !== null) return detail.suggestedMessage;
    return writeAndStore(detail, null);
  }

  return {
    writeFirstMessage: (organizationID) => {
      const running = firstWrites.get(organizationID);
      if (running !== undefined) return running;
      const write = writeFirstMessage(organizationID).finally(() =>
        firstWrites.delete(organizationID)
      );
      firstWrites.set(organizationID, write);
      return write;
    },
    rewriteMessage: async (organizationID, currentMessage = null) => {
      const detail = await getOrganization(organizationID);
      if (detail === null || detail.whyNow === null) return null;
      return writeAndStore(
        detail,
        currentMessage !== null ? currentMessage : detail.suggestedMessage
      );
    }
  };
}
