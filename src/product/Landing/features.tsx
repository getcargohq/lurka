import { BarChart3, Trophy, Users } from 'lucide-react';
import { FeatureStage } from '@/product/FeatureStage';
import { SectionTag } from '@/product/SectionTag';
import { BuyersDemo } from './BuyersDemo';
import { LeaderboardDemo } from './LeaderboardDemo';
import { ResultDemo } from './ResultDemo';

export const features = [
  {
    eyebrow: <SectionTag icon={BarChart3}>The result</SectionTag>,
    title: 'One number that matters',
    description:
      'Views, people who engaged, and how many could buy, with who engaged by role. A public page you can share, with its own card on X.',
    checks: [
      'Reads reposts, replies and quotes',
      'Sets aside creators, bots and launch promoters',
      'Free for any public post'
    ],
    media: (
      <FeatureStage>
        <ResultDemo />
      </FeatureStage>
    )
  },
  {
    eyebrow: <SectionTag icon={Users}>The buyers</SectionTag>,
    title: 'Who they are, and why they fit',
    description:
      'Signed in, each person is judged against what you sell, with a one-line reason, what they wrote, and a work email when one is found.',
    checks: [
      'Runs in your own Cargo workspace',
      'Export to CSV in one click',
      'Kept as records you own'
    ],
    media: (
      <FeatureStage>
        <BuyersDemo />
      </FeatureStage>
    )
  },
  {
    eyebrow: <SectionTag icon={Trophy}>This week’s launches</SectionTag>,
    title: 'Which launches reached buyers',
    description:
      'Every week, the launches on X ranked by how many people who could buy they reached, per 10,000 views.',
    checks: ['Views are not the score', 'Buyers per 10K views compares any size'],
    media: (
      <FeatureStage>
        <LeaderboardDemo />
      </FeatureStage>
    )
  }
];
