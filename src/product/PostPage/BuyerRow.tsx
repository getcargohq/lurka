import { Badge } from '@cargo-ai/ui/primitives/badge';
import { describeFitLevel } from '@/lib/buyerList';
import { formatPercent } from '@/lib/format';
import { describeEngagements, describeFit } from '@/lib/summary';
import { CopyButton } from '@/product/CopyButton';
import type { JudgedPerson } from '@/types';

/** One person: who, why they fit, how they engaged, what they wrote, and their work email. */
export const BuyerRow = ({ person }: { person: JudgedPerson }) => {
  const score = person.judgement.buyerScore;
  const work = [person.title, person.company].filter((part) => part !== '').join(' at ');
  return (
    <li className="flex flex-col gap-2 px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <a
            href={`https://x.com/${encodeURIComponent(person.handle)}`}
            target="_blank"
            rel="noreferrer"
            className="font-semibold hover:underline"
          >
            {person.name}
          </a>{' '}
          <span className="text-sm text-muted-foreground">@{person.handle}</span>
          {work !== '' ? <p className="text-sm text-muted-foreground">{work}</p> : null}
        </div>
        <Badge variant={score >= 0.85 ? 'default' : 'muted'}>
          {person.promoter.isSetAside === true ? 'Set aside' : describeFitLevel(score)} ·{' '}
          {formatPercent(score)}
        </Badge>
      </div>
      <p className="text-sm">
        {person.promoter.isSetAside === true ? person.promoter.reason : describeFit(person)}{' '}
        <span className="text-muted-foreground">{describeEngagements(person.engagements)}.</span>
      </p>
      {person.texts.length > 0 ? (
        <blockquote className="border-l-2 pl-3 text-sm text-muted-foreground">
          {person.texts[0]}
        </blockquote>
      ) : null}
      {person.email !== null ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">{person.email}</span>
          <CopyButton text={person.email} label="Copy email" />
        </div>
      ) : null}
    </li>
  );
};
