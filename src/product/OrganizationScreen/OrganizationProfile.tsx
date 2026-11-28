import type { OrganizationDetail } from '@/types';
import { ContactListCard } from './ContactListCard';
import { EventsCard } from './EventsCard';
import { FeedbackCard } from './FeedbackCard';
import { KeyFieldsCard } from './KeyFieldsCard';
import { MessageCard } from './MessageCard';
import { OwnerCard } from './OwnerCard';
import { WhoToTalkToCard } from './WhoToTalkToCard';
import { WhyNowCard } from './WhyNowCard';

type OrganizationProfileProps = {
  detail: OrganizationDetail;
  crmName: string;
};

export const OrganizationProfile = ({ detail, crmName }: OrganizationProfileProps) => {
  const { organization, whyNow, whyNowReason, suggestedMessage, primaryContact } = detail;

  return (
    <div className="grid items-start gap-6 animate-in fade-in lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
        {whyNow !== null && whyNowReason !== null && whyNowReason !== '' ? (
          <WhyNowCard reason={whyNowReason} event={whyNow} priority={detail.priority} />
        ) : null}
        {whyNow !== null ? (
          <MessageCard
            organizationID={organization.organizationID}
            initialMessage={suggestedMessage}
          />
        ) : null}
        <EventsCard organizationName={organization.name} events={detail.recentEvents} />
        <KeyFieldsCard organization={organization} />
        <ContactListCard contacts={detail.contacts} />
      </div>
      <div className="flex flex-col gap-4">
        {primaryContact !== null ? (
          <WhoToTalkToCard contact={primaryContact} organizationName={organization.name} />
        ) : null}
        <OwnerCard crmName={crmName} ownerName={organization.crmOwnerName} />
        {whyNow !== null ? (
          <FeedbackCard
            organizationID={organization.organizationID}
            initialFeedback={detail.feedback}
          />
        ) : null}
      </div>
    </div>
  );
};
