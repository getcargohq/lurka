import type { MetadataRoute } from 'next';
import { getAppURL } from '@/server/cargo/settings';

/** Public pages are open to crawlers; the signed-in app, the API and test routes are not. */
export default function robots(): MetadataRoute.Robots {
  const appURL = getAppURL();
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/app', '/api', '/auth', '/stats', '/test'] },
    sitemap: appURL !== undefined ? `${appURL}/sitemap.xml` : undefined
  };
}
