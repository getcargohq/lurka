export class AccessRefusedError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AccessRefusedError';
    this.status = status;
  }
}

export class WorkspaceNotPickedError extends Error {
  constructor() {
    super('Pick a workspace to continue.');
    this.name = 'WorkspaceNotPickedError';
  }
}
