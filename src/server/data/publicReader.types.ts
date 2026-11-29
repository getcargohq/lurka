import type { PostAnalysis, PostCard, ReadProgress } from '../../types';

export type PublicReader = (
  postID: string,
  hooks: { onProgress: (progress: ReadProgress) => void; onPost: (post: PostCard) => void }
) => Promise<PostAnalysis>;
