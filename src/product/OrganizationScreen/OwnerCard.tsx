import { SectionCard } from '@/product/SectionCard';

type OwnerCardProps = {
  crmName: string;
  ownerName: string | null;
};

export const OwnerCard = ({ crmName, ownerName }: OwnerCardProps) => (
  <SectionCard title={`Owner in ${crmName}`}>
    <p key={ownerName} className="text-sm text-muted-foreground animate-in fade-in">
      {ownerName !== null ? (
        <span className="text-foreground">{ownerName}</span>
      ) : (
        `Nobody yet. Adding it to ${crmName} makes it yours.`
      )}
    </p>
  </SectionCard>
);
