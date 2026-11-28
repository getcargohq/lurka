import { PageFrame } from '@/product/PageFrame';
import { OrganizationProfileSkeleton } from './OrganizationProfileSkeleton';

export const OrganizationProfilePageSkeleton = () => (
  <PageFrame
    section="Companies"
    heading=" "
    back={{ href: '/app/organizations', label: 'Companies' }}
  >
    <OrganizationProfileSkeleton />
  </PageFrame>
);
