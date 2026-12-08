const PRODUCT_HUNT_HOST = 'producthunt.com';

/** Product Hunt tags its outbound links with `ref=producthunt`; the referrer covers links it does not tag. */
export const checkIsFromProductHunt = (search: string, referrer: string): boolean => {
  if (new URLSearchParams(search).get('ref') === 'producthunt') return true;
  if (referrer.length === 0) return false;
  try {
    const host = new URL(referrer).hostname;
    return host === PRODUCT_HUNT_HOST || host.endsWith(`.${PRODUCT_HUNT_HOST}`);
  } catch {
    return false;
  }
};
