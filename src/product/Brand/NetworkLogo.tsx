import type { Platform } from '@/types';
import { LinkedInLogo } from './LinkedInLogo';
import { XLogo } from './XLogo';

/** The logo of the network a post or person is on. */
export const NetworkLogo = ({ platform, className }: { platform: Platform; className?: string }) =>
  platform === 'linkedin' ? (
    <LinkedInLogo className={className} />
  ) : (
    <XLogo className={className} />
  );
