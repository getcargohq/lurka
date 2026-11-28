import { Landing } from '@/product/Landing';
import { buildAgentLine, readSignInHref } from '@/server/publicLinks';

export default function HomeRoute() {
  return <Landing signInHref={readSignInHref('/')} agentLine={buildAgentLine()} />;
}
