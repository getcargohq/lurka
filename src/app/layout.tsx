import type { Metadata, Viewport } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Realreach', template: '%s · Realreach' },
  description: 'Your post got views. Find out who could actually buy.',
  icons: { icon: '/favicon.svg' },
  metadataBase: new URL(
    process.env.APP_BASE_URL !== undefined && process.env.APP_BASE_URL !== ''
      ? process.env.APP_BASE_URL
      : 'http://localhost:3000'
  )
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
