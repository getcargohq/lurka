'use client';

import { getBuyCreditsLink } from '@/server/actions/credits';

/**
 * Opens Cargo's buy page in a new tab carrying a short-lived token, so it works while the user
 * is signed out of Cargo. The tab opens on the click itself, before the token arrives, because a
 * tab opened after an await is one popup blockers stop; when the blocker stops that one too, the
 * page opens in Lurka's tab. Without a token the tab gets `buyURL`, the plain page.
 */
export const useBuyCredits = (buyURL: string) => {
  return () => {
    const tab = window.open('', '_blank');
    if (tab !== null) {
      // The page Lurka opens must not be able to navigate Lurka's tab.
      tab.opener = null;
    }
    const show = (url: string) => {
      if (tab === null) {
        window.location.assign(url);
        return;
      }
      // The user closed the tab before the link came back: they left it.
      if (tab.closed === true) return;
      tab.location.href = url;
    };
    getBuyCreditsLink()
      .then(show)
      .catch(() => show(buyURL));
  };
};
