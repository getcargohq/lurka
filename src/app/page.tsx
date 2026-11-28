import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { todayPath } from '@/lib/routes';
import { Landing } from '@/product/Landing';
import { getCurrent } from '@/server/cargo/current';

/** Signed out, `/` says what Tiltly is and lets you in. Signed in, it is the product. */
async function LandingOrProduct() {
  await connection();
  if ((await getCurrent()).outcome !== 'signedOut') redirect(todayPath);
  return <Landing />;
}

export default function HomeRoute() {
  return (
    <Suspense fallback={null}>
      <LandingOrProduct />
    </Suspense>
  );
}
