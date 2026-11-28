import { Suspense } from 'react';
import { HomePage, HomePageSkeleton } from '@/product/HomeScreen';

export default function HomeRoute() {
  return (
    <Suspense fallback={<HomePageSkeleton />}>
      <HomePage />
    </Suspense>
  );
}
