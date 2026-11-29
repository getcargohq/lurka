/** X would not give the post: deleted, private, protected, or a link to something else. */
export class PostNotReadableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PostNotReadableError';
  }
}
