import { redirect } from 'next/navigation';
import { appPostsPath } from '@/lib/routes';

export default function AppRoute() {
  redirect(appPostsPath);
}
