export const liveWrittenMessage =
  'Congrats on your Series A—huge milestone for OS Test Message Co. We help heads of sales at 100–200 person B2B SaaS companies accelerate pipeline and shorten rep ramp time; are you open to a quick 15-minute call next week to see if it’s relevant?';

export const liveSchemaResult = {
  run: {
    uuid: 'run-schema',
    workflowUuid: '6fee830f-3cbd-4e29-adc6-3f1c2176e085',
    status: 'success',
    errorMessage: null,
    executions: [
      {
        status: 'success',
        title: JSON.stringify({ message: liveWrittenMessage }),
        creditsUsedCount: 0.03
      }
    ]
  },
  runContext: { action: { answer: { message: liveWrittenMessage }, annotations: [], usage: {} } }
};

export const livePlaceholderResult = {
  run: {
    uuid: 'run-text',
    workflowUuid: '6fee830f-3cbd-4e29-adc6-3f1c2176e085',
    status: 'success',
    errorMessage: null,
    executions: [{ status: 'success', creditsUsedCount: 0.03 }]
  },
  runContext: {
    action: {
      answer:
        'Hi [Name], congrats on OS Test Message Co’s Series A — exciting milestone as you scale revenue. I’m [Your Name] at [Vendor]; we help Series A B2B sales teams shorten rep ramp and increase predictable pipeline — could we do 15 minutes next week to see if there’s a fit?',
      annotations: [],
      usage: {}
    }
  }
};

export const liveErrorResult = {
  run: {
    uuid: 'run-error',
    workflowUuid: '6fee830f-3cbd-4e29-adc6-3f1c2176e085',
    status: 'error',
    errorMessage: '404 The model `not-a-model` does not exist or you do not have access to it.',
    executions: [{ status: 'error', creditsUsedCount: 0 }]
  },
  runContext: {
    action: {
      fallbackErrorMessage:
        '404 The model `not-a-model` does not exist or you do not have access to it.'
    }
  }
};
