import { renderShareImage, shareImageSize } from '@/server/og/shareImage';

export const size = shareImageSize;
export const contentType = 'image/png';
export const alt = 'How many people engaged with the post, and how many could buy';

export default async function Image({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  return renderShareImage(postId);
}
