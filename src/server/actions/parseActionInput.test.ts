import { describe, expect, it } from 'vitest';
import { signalDraft } from '../../lib/signals';
import {
  csvImportBody,
  feedbackBody,
  saveOrganizationBody,
  settingsBody
} from '../../lib/validators';
import { parseActionInput } from './parseActionInput';

function readFailureMessage(schema: Parameters<typeof parseActionInput>[0], input: unknown) {
  const parsed = parseActionInput(schema, input);
  if (parsed.outcome === 'parsed') throw new Error('Expected the input to be rejected.');
  return parsed.failure.message;
}

describe('parseActionInput', () => {
  it('passes valid input through', () => {
    expect(
      parseActionInput(saveOrganizationBody, { organizationID: '41592649210', shouldSave: true })
    ).toEqual({ outcome: 'parsed', input: { organizationID: '41592649210', shouldSave: true } });
  });

  it('asks whether to save when shouldSave is missing', () => {
    expect(readFailureMessage(saveOrganizationBody, { organizationID: 'x' })).toBe(
      'Say whether to save the company or remove it from Saved.'
    );
  });

  it('asks for a real time zone in settings', () => {
    expect(readFailureMessage(settingsBody, { alerts: { timeZone: 'Mars/Olympus' } })).toBe(
      'Choose a time zone like Europe/Paris.'
    );
  });

  it('never repeats what was sent', () => {
    expect(
      readFailureMessage(saveOrganizationBody, {
        organizationID: '41592649210',
        shouldSave: 'cargo-secret-token'
      })
    ).not.toContain('cargo-secret-token');
  });

  it('gives every rejection a plain sentence, not validator wording', () => {
    const messages = [
      readFailureMessage(saveOrganizationBody, null),
      readFailureMessage(saveOrganizationBody, { organizationID: '', shouldSave: true }),
      readFailureMessage(saveOrganizationBody, { organizationID: 7, shouldSave: 'yes' }),
      readFailureMessage(feedbackBody, { organizationID: '41592649210' }),
      readFailureMessage(signalDraft, { kind: 'jobOffers', name: '' }),
      readFailureMessage(settingsBody, { alerts: { slackChannel: '' } }),
      readFailureMessage(settingsBody, { alerts: { isEnabled: 'on' } }),
      readFailureMessage(csvImportBody, {})
    ];
    for (const message of messages) {
      expect(message).toMatch(/^[A-Z][^{}<>/\\]*\.$/);
      expect(message).not.toMatch(/invalid|expected|received|pattern|undefined/i);
    }
  });
});
