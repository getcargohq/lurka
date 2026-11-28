import { Avatar, AvatarFallback, AvatarImage } from '@cargo-ai/ui/primitives/avatar';
import { getInitials } from '@/lib/format';

type EntityAvatarProps = {
  name: string;
  kind?: 'person' | 'organization';
  size?: 'sm' | 'default' | 'lg';
  /** A photo, shown over the initials once it loads. */
  picture?: string | null;
};

export const EntityAvatar = ({
  name,
  kind = 'person',
  size = 'default',
  picture
}: EntityAvatarProps) => {
  const isOrganization = kind === 'organization';
  return (
    <Avatar
      size={size}
      aria-hidden="true"
      className={isOrganization === true ? 'rounded-md' : undefined}
    >
      {picture !== undefined && picture !== null ? <AvatarImage src={picture} alt="" /> : null}
      <AvatarFallback className={isOrganization === true ? 'rounded-md' : undefined}>
        {isOrganization === true ? name.charAt(0) : getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
};
