import { OrganizationsPage } from '@/product/OrganizationsScreen';

export default function OrganizationsRoute({ searchParams }: PageProps<'/app/organizations'>) {
  return <OrganizationsPage searchParams={searchParams} />;
}
