import { renderResultImage } from '@/server/og/resultImage';

export const alt = 'Views, people who engaged, and how many could buy';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  return renderResultImage(postId);
}
