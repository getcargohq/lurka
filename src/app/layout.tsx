import { TooltipProvider } from '@cargo-ai/ui/primitives/tooltip';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';

import { THEME_SCRIPT } from '@/lib/theme';
import { ThemeToaster } from '@/product/ThemeToaster';

import './globals.css';

/** Search Console's ownership token for this deployment's address, when one is set. */
const GOOGLE_SITE_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  title: { default: 'Lurka: find buyers engaged with your posts', template: '%s · Lurka' },
  description:
    'Paste any post on X or LinkedIn and see who among the people who engaged could actually buy from you. Sorted by TypeSafe, powered by Cargo.',
  icons: { icon: '/favicon.svg' },
  twitter: { card: 'summary_large_image' },
  verification:
    GOOGLE_SITE_VERIFICATION !== undefined && GOOGLE_SITE_VERIFICATION !== ''
      ? { google: GOOGLE_SITE_VERIFICATION }
      : undefined,
  metadataBase: new URL(
    process.env.APP_BASE_URL !== undefined && process.env.APP_BASE_URL !== ''
      ? process.env.APP_BASE_URL
      : 'http://localhost:3000'
  )
};

/** Google Analytics 4, loaded only when a measurement ID is set. */
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GA_SCRIPT = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`;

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
        {GA_MEASUREMENT_ID !== undefined && GA_MEASUREMENT_ID !== '' ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {GA_SCRIPT}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
