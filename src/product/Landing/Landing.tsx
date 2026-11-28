import { Faq } from '@cargo-ai/ui/blocks/faq';
import { FeatureRows } from '@cargo-ai/ui/blocks/feature-rows';
import { SiteFooter } from '@cargo-ai/ui/blocks/site-footer';
import { SiteHeader } from '@cargo-ai/ui/blocks/site-header';
import { MaskedHeadline } from '@cargo-ai/ui/components/masked-headline';
import { Reveal } from '@cargo-ai/ui/components/reveal';
import { TYPE } from '@cargo-ai/ui/foundations/type-scale';
import { Container } from '@cargo-ai/ui/layout/container';
import { Page } from '@cargo-ai/ui/layout/page';
import { Section } from '@cargo-ai/ui/layout/section';
import { SectionHeading } from '@cargo-ai/ui/layout/section-heading';
import { Button } from '@cargo-ai/ui/primitives/button';
import { Bot, CircleHelp, EyeOff, Repeat, Trophy, Users } from 'lucide-react';
import { leaderboardPath } from '@/lib/routes';
import { DarkPanel } from '@/product/DarkPanel';
import { Logo } from '@/product/Logo';
import { SectionTag } from '@/product/SectionTag';
import { AgentLine } from './AgentLine';
import { ExampleStrip } from './ExampleStrip';
import { features } from './features';
import { HowItWorks } from './HowItWorks';
import { LandingComposer } from './LandingComposer';
import { ProductShot } from './ProductShot';
import { footerColumns, navigation, questions } from './landingCopy';

type LandingProps = {
  signInHref: string;
  agentLine: string;
};

const headline = 'Find the buyers in any post on X.';

/**
 * What someone signed out sees at `/`, laid out as Olna's landing: the composer is the
 * hero's action, the product below it, then how it works, the screens, the promise that
 * matters (nobody hears from you), and the way in.
 */
export const Landing = ({ signInHref, agentLine }: LandingProps) => (
  <Page className="bg-background text-foreground">
    <SiteHeader
      logo={<Logo />}
      links={navigation}
      actions={
        <Button asChild size="sm" variant="brand">
          <a href={signInHref}>Sign in with Cargo</a>
        </Button>
      }
      mobileActions={
        <Button asChild variant="brand">
          <a href={signInHref}>Sign in with Cargo</a>
        </Button>
      }
    />
    <main id="top">
      <Section>
        <Container className="flex flex-col items-start gap-5 text-left">
          <a
            href={leaderboardPath}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium text-muted-foreground shadow-sm hover:text-foreground"
          >
            <Trophy className="size-3.5" aria-hidden="true" />
            This week’s launches, ranked by who could buy
          </a>
          <MaskedHeadline text={headline} as="h1" className={TYPE.display1} />
          <p className={TYPE.lead}>
            Your post got views. Paste it, and Realreach reads everyone who reposted, replied or
            quoted it, sets aside creators, bots and launch promoters, and tells you how many could
            actually buy.
          </p>
          <div className="w-full max-w-2xl">
            <LandingComposer />
          </div>
          <ExampleStrip />
          <div className="mt-4 w-full">
            <ProductShot />
          </div>
        </Container>
      </Section>
      <Section id="how">
        <Container className="flex flex-col gap-10">
          <Reveal>
            <SectionHeading
              isCentered
              eyebrow={<SectionTag icon={Repeat}>How it works</SectionTag>}
              title="Three steps, and the last one is yours"
            />
          </Reveal>
          <HowItWorks />
        </Container>
      </Section>
      <FeatureRows id="screens" rows={features} />
      <Section>
        <Container>
          <DarkPanel className="flex flex-col items-center gap-5 text-center">
            <SectionTag icon={EyeOff}>The first thing people ask</SectionTag>
            <h2 className={TYPE.display2}>Nobody hears from you</h2>
            <p className={TYPE.lead}>
              Realreach only reads public replies, reposts and quotes. It sends nothing, follows
              nobody and posts nothing. Likes stay private on X, so it never sees them.
            </p>
          </DarkPanel>
        </Container>
      </Section>
      <Section id="agent">
        <Container isNarrow className="flex flex-col gap-6">
          <SectionHeading
            isCentered
            eyebrow={<SectionTag icon={Bot}>Use it from your agent</SectionTag>}
            title="Or ask your agent"
            description="The same pipeline runs from any coding agent with the Cargo CLI. Give it this line."
          />
          <AgentLine line={agentLine} />
        </Container>
      </Section>
      <Faq
        id="faq"
        eyebrow={<SectionTag icon={CircleHelp}>FAQ</SectionTag>}
        title="What people ask first"
        items={questions}
      />
      <Section>
        <Container>
          <DarkPanel className="flex flex-col items-center gap-5 text-center">
            <SectionTag icon={Users}>Your own list</SectionTag>
            <h2 className={TYPE.display2}>See who they are, with their work email</h2>
            <p className={TYPE.lead}>
              Sign in with Cargo and the buyers are judged against what you sell, with work emails,
              in your own workspace.
            </p>
            <Button asChild size="lg">
              <a href={signInHref}>Sign in with Cargo</a>
            </Button>
          </DarkPanel>
        </Container>
      </Section>
    </main>
    <SiteFooter
      logo={<Logo />}
      tagline={headline}
      columns={footerColumns}
      legal="Built on Cargo. MIT licensed."
    />
  </Page>
);
