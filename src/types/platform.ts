/** The network a post was read from. Every post id and handle says which one it belongs to. */
export type Platform = 'x' | 'linkedin';

/** A result page address: `/p/x/<id>` for X, `/p/li/<id>` for LinkedIn. */
export type ResultNetwork = 'x' | 'li';

/** How the three engagement counts are named on a post's network. */
export type CountLabels = {
  reposts: string;
  replies: string;
  quotes: string;
};

/** Someone LinkedIn names on a reaction or a comment. Only comments carry a photo. */
export type LinkedInPerson = {
  name: string;
  headline: string;
  linkedin_url: string;
  image_url: string;
  urn: string;
};
