import { Badge } from '@cargo-ai/ui/primitives/badge';
import { describeFitLevel } from '@/lib/buyerList';
import { formatPercent } from '@/lib/format';
import { readRoleOption } from '@/lib/roles';
import { describeEngagements, describeFit } from '@/lib/summary';
import type { JudgedPerson } from '@/types';

type BuyerDetailProps = {
  person: JudgedPerson;
  authorHandle: string;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/** The person picked, read top to bottom, as Olna's Review detail. */
export const BuyerDetail = ({ person, authorHandle }: BuyerDetailProps) => {
  const score = person.judgement.buyerScore;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <span className="text-xs text-muted-foreground">
        {describeEngagements(person.engagements)} to @{authorHandle}’s post
      </span>
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">{person.name}</h2>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={score >= 0.85 ? 'default' : 'muted'}>
            {describeFitLevel(score)} · {formatPercent(score)}
          </Badge>
          <Badge variant="muted">{readRoleOption(person.judgement.role)}</Badge>
          {person.company !== '' ? <Badge variant="muted">{person.company}</Badge> : null}
          {person.promoter.isSetAside === true ? (
            <Badge variant="outline">Set aside</Badge>
          ) : null}
        </div>
      </div>
      <section className="flex flex-col gap-1 rounded-2xl border bg-card p-5">
        <h3 className="text-xs font-medium text-muted-foreground">
          {person.promoter.isSetAside === true ? 'Why they were set aside' : 'Why they fit'}
        </h3>
        <p className="text-sm leading-relaxed">
          {person.promoter.isSetAside === true ? person.promoter.reason : describeFit(person)}
        </p>
      </section>
      {person.texts.length > 0 ? (
        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
          <h3 className="text-xs font-medium text-muted-foreground">What they wrote</h3>
          {person.texts.map((text) => (
            <blockquote key={text} className="border-l-2 pl-3 text-sm leading-relaxed">
              {text}
            </blockquote>
          ))}
        </section>
      ) : null}
      <section className="rounded-2xl border bg-card p-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">{person.title !== '' ? person.title : 'Not in their bio'}</Field>
          <Field label="Company">
            {person.company !== '' ? person.company : 'Not in their bio'}
          </Field>
          <Field label="Work email">
            {person.email !== null ? (
              <a href={`mailto:${person.email}`} className="font-medium hover:underline">
                {person.email}
              </a>
            ) : (
              <span className="text-muted-foreground">Not found</span>
            )}
          </Field>
          <Field label="On X">
            <a
              href={`https://x.com/${encodeURIComponent(person.handle)}`}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              @{person.handle}
            </a>
          </Field>
        </dl>
      </section>
    </div>
  );
};
