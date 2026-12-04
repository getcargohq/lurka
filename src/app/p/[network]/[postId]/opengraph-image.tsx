import { notFound } from 'next/navigation';
import { parseResultParams } from '@/lib/postURL';
import { renderShareImage, SHARE_IMAGE_SIZE } from '@/server/og/shareImage';

export const size = SHARE_IMAGE_SIZE;
export const contentType = 'image/png';
export const alt = 'How many people engaged with the post, and how many could buy';

export default async function Image({
  params
}: {
  params: Promise<{ network: string; postId: string }>;
}) {
  const { network, postId } = await params;
  const id = parseResultParams(network, postId);
  if (id === null) notFound();
  return renderShareImage(id);
}
