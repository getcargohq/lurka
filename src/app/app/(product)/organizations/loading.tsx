import { Suspense } from 'react';
import {
  OrganizationsPagePlaceholder,
  OrganizationsPageSkeleton
} from '@/product/OrganizationsScreen';

export default function OrganizationsLoading() {
  return (
    <Suspense fallback={<OrganizationsPageSkeleton />}>
      <OrganizationsPagePlaceholder />
    </Suspense>
  );
}
