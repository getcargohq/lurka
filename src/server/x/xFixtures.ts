import type { XReplyRequest, XWriter } from '../../types';

/** Tests only: a writer that records what the bot account would post and reply on X. */
export function createFakeWriter() {
  const posts: string[] = [];
  const replies: XReplyRequest[] = [];
  const writer: XWriter = {
    post: async (text) => {
      posts.push(text);
    },
    reply: async (request) => {
      replies.push(request);
    }
  };
  return { writer, posts, replies };
}
