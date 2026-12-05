import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildAuthorMetadata } from '@/lib/authorMetadata';
import { parseAuthorParams } from '@/lib/postURL';
import { buildAuthorPath } from '@/lib/routes';
import { AuthorScreen } from '@/product/AuthorScreen';
import { PublicFrame } from '@/product/PublicFrame';
import { getAuthorOverview } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export async function generateMetadata({
  params
}: PageProps<'/by/[network]/[handle]'>): Promise<Metadata> {
  const parsed = await params;
  const handle = parseAuthorParams(parsed.network, parsed.handle);
  if (handle === null) notFound();
  const author = await getAuthorOverview(handle);
  if (author === null) notFound();
  return buildAuthorMetadata(author, buildAuthorPath(author.handle));
}

/** Every post by one author that Lurka answered publicly: a 404 for an author it never read. */
export default async function AuthorRoute({ params }: PageProps<'/by/[network]/[handle]'>) {
  const parsed = await params;
  const handle = parseAuthorParams(parsed.network, parsed.handle);
  if (handle === null) notFound();
  const [author, account] = await Promise.all([
    getAuthorOverview(handle),
    getFrameAccount(buildAuthorPath(handle))
  ]);
  if (author === null) notFound();
  return (
    <PublicFrame account={account} footer="checkAgain">
      <AuthorScreen author={author} now={Date.now()} />
    </PublicFrame>
  );
}
