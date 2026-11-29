import { buildResultPath } from '../lib/routes';
import { publicAnswerStatusBody } from '../lib/validators';

export const defaultLurkaURL = 'https://lurka.ai';

const timeoutMilliseconds = 4000;

/**
 * The public answer's link, when lurka.ai already finished reading the post in public, else
 * null. It asks the small `answer.json` route, which reads the answer without starting a read;
 * anything but a clear yes (no route yet, offline, slow) prints no link.
 */
export async function findShareLink(
  postID: string,
  baseURL: string,
  fetchURL: (url: string) => Promise<Response>
): Promise<string | null> {
  const pageURL = `${baseURL.replace(/\/+$/, '')}${buildResultPath(postID)}`;
  try {
    const response = await Promise.race([
      fetchURL(`${pageURL}/answer.json`),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMilliseconds).unref())
    ]);
    if (response === null || response.ok === false) return null;
    const parsed = publicAnswerStatusBody.safeParse(await response.json());
    return parsed.success === true && parsed.data.isAnswered === true ? pageURL : null;
  } catch {
    return null;
  }
}
