import { redirect } from 'next/navigation';
import { APP_POSTS_PATH } from '@/lib/routes';

export default function AppRoute() {
  redirect(APP_POSTS_PATH);
}
