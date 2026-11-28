import { CtaBand } from '@cargo-ai/ui/blocks/cta-band';
import { FeatureGrid } from '@cargo-ai/ui/blocks/feature-grid';
import { HeroCentered } from '@cargo-ai/ui/blocks/hero-centered';
import { SiteFooter } from '@cargo-ai/ui/blocks/site-footer';
import { SiteHeader } from '@cargo-ai/ui/blocks/site-header';
import { Steps } from '@cargo-ai/ui/blocks/steps';
import { Logo } from '@cargo-ai/ui/components/logo';
import { Page } from '@cargo-ai/ui/layout/page';
import { Button } from '@cargo-ai/ui/primitives/button';
import { BellIcon, BuildingIcon, MessageSquareIcon, SunIcon } from 'lucide-react';
import { signInPath } from '@/lib/routes';
import { AppMark } from '@/product/AppShell/AppMark';

const navigation = [
  { label: 'How it works', href: '#how' },
  { label: 'What you get', href: '#features' }
];

const steps = [
  {
    title: 'Pick what to look out for',
    description:
      'Fundraising, hiring, job changes, people posting about your problem, a tool they start using.'
  },
  {
    title: 'Cargo Signals watches every day',
    description:
      'Each signal is a daily search with a cap on what it finds, so its cost has a ceiling.'
  },
  {
    title: 'You call the right companies',
    description: 'Today ranks who to call and why now, with the person to talk to.',
    isHuman: true
  }
];

const features = [
  {
    icon: SunIcon,
    title: 'Today',
    description: 'The companies worth a call today, ranked, each with the event behind it.'
  },
  {
    icon: BellIcon,
    title: 'Daily list and alerts',
    description:
      'Your list in Slack or by email at the time you pick, and an alert when a company turns hot.'
  },
  {
    icon: BuildingIcon,
    title: 'Your CRM',
    description:
      'Target accounts come from HubSpot or Salesforce; add a company to it in one click.'
  },
  {
    icon: MessageSquareIcon,
    title: 'A first message',
    description: 'A suggested opener written from the signal, ready to rewrite.'
  }
];

const SignInButton = ({ label }: { label: string }) => (
  <Button asChild>
    <a href={signInPath}>{label}</a>
  </Button>
);

const logo = <Logo mark={<AppMark />} name="Tiltly" by="Cargo" />;

/** What someone signed out sees at `/`: what Tiltly does, and the way in. */
export const Landing = () => (
  <Page className="bg-background text-foreground">
    <SiteHeader
      logo={logo}
      links={navigation}
      actions={
        <Button asChild size="sm">
          <a href={signInPath}>Sign in</a>
        </Button>
      }
      mobileActions={<SignInButton label="Sign in with Cargo" />}
    />
    <main id="top">
      <HeroCentered
        title="Know who to call today"
        titleMuted="and why now"
        description="Tiltly watches the companies you care about for buying signals and turns them into one short list each morning."
        actions={<SignInButton label="Sign in with Cargo" />}
        footnote="Runs in your own Cargo workspace."
      />
      <Steps id="how" isCentered title="How it works" steps={steps} />
      <FeatureGrid id="features" isCentered title="What you get" items={features} columns={4} />
      <CtaBand
        title="Start with your workspace"
        description="Sign in with Cargo, pick a workspace and choose your first signals."
        actions={<SignInButton label="Sign in with Cargo" />}
      />
    </main>
    <SiteFooter
      logo={logo}
      columns={[
        { title: 'Tiltly', links: navigation },
        {
          title: 'Cargo',
          links: [
            { label: 'getcargo.io', href: 'https://getcargo.io', target: '_blank' },
            { label: 'Docs', href: 'https://docs.getcargo.io', target: '_blank' }
          ]
        }
      ]}
      legal="Built on Cargo"
    />
  </Page>
);
