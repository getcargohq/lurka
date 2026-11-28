import { Suspense } from 'react';
import { ContactPanel } from '@/product/ContactPanel';
import { PageFrame } from '@/product/PageFrame';
import { OrganizationFacts } from './OrganizationFacts';
import { OrganizationHeaderActions } from './OrganizationHeaderActions';
import { OrganizationHeading } from './OrganizationHeading';
import { OrganizationProfileContent } from './OrganizationProfileContent';
import { OrganizationProfileSkeleton } from './OrganizationProfileSkeleton';

type OrganizationProfilePageProps = {
  organizationIDPromise: Promise<string>;
};

export const OrganizationProfilePage = ({
  organizationIDPromise
}: OrganizationProfilePageProps) => (
  <PageFrame
    section="Companies"
    back={{ href: '/app/organizations', label: 'Companies' }}
    heading={
      <Suspense fallback=" ">
        <OrganizationHeading organizationIDPromise={organizationIDPromise} />
      </Suspense>
    }
    description={
      <Suspense fallback={null}>
        <OrganizationFacts organizationIDPromise={organizationIDPromise} />
      </Suspense>
    }
    actions={
      <Suspense fallback={null}>
        <OrganizationHeaderActions organizationIDPromise={organizationIDPromise} />
      </Suspense>
    }
  >
    <Suspense fallback={<OrganizationProfileSkeleton />}>
      <OrganizationProfileContent organizationIDPromise={organizationIDPromise} />
    </Suspense>
    <ContactPanel />
  </PageFrame>
);
