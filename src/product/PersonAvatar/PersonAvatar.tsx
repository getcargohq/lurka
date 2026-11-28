import { cn } from '@cargo-ai/ui/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@cargo-ai/ui/primitives/avatar';
import { getInitials, getToneIndex } from '@/lib/format';

/** Dark pinks and greys, every one above 4.5:1 under white initials. */
const tones = [
  'bg-avatar-1',
  'bg-avatar-2',
  'bg-avatar-3',
  'bg-avatar-4',
  'bg-avatar-5',
  'bg-avatar-6',
  'bg-avatar-7',
  'bg-avatar-8'
];

const sizes = {
  xs: 'size-5 text-xs',
  sm: 'size-6 text-xs',
  md: 'size-8 text-xs',
  lg: 'size-9 text-xs',
  xl: 'size-10 text-sm',
  '2xl': 'size-11 text-sm'
};

type PersonAvatarProps = {
  name: string;
  /** Picks the tone, so someone keeps their colour on every screen. */
  seed: string;
  picture?: string;
  size?: keyof typeof sizes;
  /** Ink instead of a tone: the post's author, who is the user, not a lead. */
  isInk?: boolean;
  className?: string;
};

/** Someone's X photo when there is one, over their initials on a dark tone. */
export const PersonAvatar = ({
  name,
  seed,
  picture,
  size = 'md',
  isInk = false,
  className
}: PersonAvatarProps) => (
  <Avatar aria-hidden="true" className={cn(sizes[size], className)}>
    {picture !== undefined && picture !== '' ? <AvatarImage src={picture} alt="" /> : null}
    <AvatarFallback
      className={cn(
        'font-semibold text-primary-foreground',
        isInk === true ? 'bg-foreground text-background' : tones[getToneIndex(seed, tones.length)]
      )}
    >
      {getInitials(name)}
    </AvatarFallback>
  </Avatar>
);
