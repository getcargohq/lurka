import { TooltipProvider } from '@cargo-ai/ui/primitives/tooltip';
import type { Metadata, Viewport } from 'next';

import { THEME_SCRIPT } from '@/lib/theme';
import { ThemeToaster } from '@/product/ThemeToaster';

import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Lurka: find buyers engaged with your X posts', template: '%s · Lurka' },
  description:
    'Paste any post on X and see who among the people who engaged could actually buy from you. Sorted by TypeSafe, powered by Cargo.',
  icons: { icon: '/favicon.svg' },
  twitter: { card: 'summary_large_image' },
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
      {/* Browser extensions add attributes here before React loads. */}
      <head suppressHydrationWarning>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string of ours, set before the page paints */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-card px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <TooltipProvider>{children}</TooltipProvider>
        <ThemeToaster />
      </body>
    </html>
  );
}
