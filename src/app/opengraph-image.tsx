import { renderBrandImage, SHARE_IMAGE_SIZE } from '@/server/og/shareImage';

export const size = SHARE_IMAGE_SIZE;
export const contentType = 'image/png';
export const alt = 'Lurka: find buyers engaged with your posts on X and LinkedIn';

export default function Image() {
  return renderBrandImage();
}
