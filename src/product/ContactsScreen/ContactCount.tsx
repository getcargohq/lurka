import { readContactPage } from '@/server/reads';
import type { ContactListQuery } from '@/types';

type ContactCountProps = {
  queryPromise: Promise<ContactListQuery>;
};

export const ContactCount = async ({ queryPromise }: ContactCountProps) => {
  const { totalCount } = await readContactPage(queryPromise);
  return <span className="ml-2 text-faint tabular-nums">{totalCount}</span>;
};
