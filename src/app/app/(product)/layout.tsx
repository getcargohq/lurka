import { AppShell } from '@/product/AppShell';

export default function ProductLayout({ children }: LayoutProps<'/app'>) {
  return <AppShell>{children}</AppShell>;
}
