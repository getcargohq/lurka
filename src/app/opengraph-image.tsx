import { renderBrandImage, shareImageSize } from '@/server/og/shareImage';

export const size = shareImageSize;
export const contentType = 'image/png';
export const alt = 'Lurka: find buyers lurking in your audience';

export default function Image() {
  return renderBrandImage();
}
