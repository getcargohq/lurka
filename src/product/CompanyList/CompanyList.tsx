'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@cargo-ai/ui/primitives/collapsible';
import { Item } from '@cargo-ai/ui/primitives/item';
import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';
import { describeCompanySource } from '@/lib/board';
import { formatCount, getToneIndex } from '@/lib/format';
import { getRoleGroupLabel } from '@/lib/roles';
import { PersonAvatar } from '@/product/PersonAvatar';
import { WarmthMeter } from '@/product/WarmthMeter';
import type { CompanyGroup } from '@/types';

const columns = '20px minmax(0, 1fr) 96px 150px 112px';
const shownPeople = 3;
const tones = [
  'bg-avatar-2',
  'bg-avatar-1',
  'bg-avatar-4',
  'bg-avatar-3',
  'bg-avatar-8',
  'bg-avatar-7'
];
const kindLabels = { reply: 'Replied', quote: 'Quoted', repost: 'Reposted' } as const;

type CompanyListProps = {
  companies: CompanyGroup[];
  withoutCompanyCount: number;
  onOpenPerson: (handle: string) => void;
  onSeeAll: (company: CompanyGroup) => void;
};

/**
 * People grouped by the company they name, in a bio @mention or a profile website, most people
 * first. A company opens to its warmest people. Everyone else stays in the other tabs.
 */
export const CompanyList = ({
  companies,
  withoutCompanyCount,
  onOpenPerson,
  onSeeAll
}: CompanyListProps) => {
  const [openKey, setOpenKey] = useState<string | null>(
    companies.length > 0 ? companies[0].key : null
  );
  return (
    <>
      <section className="overflow-hidden rounded-2xl border bg-card" aria-label="Companies">
        <div
          aria-hidden="true"
          className="hidden h-9.5 items-center gap-5 border-b px-5 text-xs font-medium text-muted-foreground lg:grid"
          style={{ gridTemplateColumns: columns }}
        >
          <span />
          <span>Company</span>
          <span>People</span>
          <span>Who</span>
          <span>Warmth</span>
        </div>
        {companies.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            Nobody names a company in their bio or profile website yet.
          </p>
        ) : null}
        {companies.map((company) => (
          <Collapsible
            key={company.key}
            open={openKey === company.key}
            onOpenChange={(isOpen) => setOpenKey(isOpen === true ? company.key : null)}
            className={cn(
              'border-b last:border-b-0',
              openKey === company.key ? 'bg-background' : null
            )}
          >
            <CollapsibleTrigger asChild>
              <Item
                asChild
                className="flex w-full flex-nowrap items-center gap-5 rounded-none px-5 py-3 text-left hover:bg-accent/50 lg:grid"
              >
                <button type="button" style={{ gridTemplateColumns: columns }}>
                  {openKey === company.key ? (
                    <ChevronDownIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  )}
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold text-primary-foreground',
                        tones[getToneIndex(company.key, tones.length)]
                      )}
                      aria-hidden="true"
                    >
                      {company.name.replace(/^@/, '').charAt(0).toUpperCase()}
                    </span>
                    <span className="flex min-w-0 flex-col leading-snug">
                      <b className="text-sm font-semibold">{company.name}</b>
                      <span className="truncate text-xs text-muted-foreground">
                        {[company.domain, describeCompanySource(company)]
                          .filter((part) => part !== '')
                          .join(' · ')}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatCount(company.people.length)}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      {company.people.length === 1 ? 'person' : 'people'}
                    </span>
                  </span>
                  <span className="hidden items-center lg:flex" aria-hidden="true">
                    {company.people.slice(0, 4).map((person, index) => (
                      <PersonAvatar
                        key={person.handle}
                        name={person.name}
                        seed={person.handle}
                        picture={person.profileImageURL}
                        size="sm"
                        className={cn('ring-2 ring-card', index > 0 ? '-ml-1.5' : null)}
                      />
                    ))}
                    {company.people.length > 4 ? (
                      <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                        +{company.people.length - 4}
                      </span>
                    ) : null}
                  </span>
                  <span className="hidden lg:block">
                    <WarmthMeter warmth={company.warmth} />
                  </span>
                </button>
              </Item>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="pb-1">
                {company.people.slice(0, shownPeople).map((person) => (
                  <li key={person.handle}>
                    <Item
                      asChild
                      className="flex w-full flex-nowrap items-center gap-5 rounded-none px-5 py-2 text-left hover:bg-accent/50 lg:grid"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenPerson(person.handle)}
                        aria-haspopup="dialog"
                        style={{ gridTemplateColumns: columns }}
                      >
                        <span className="hidden lg:block" />
                        <span className="flex min-w-0 flex-1 items-center gap-2.5 lg:pl-11">
                          <PersonAvatar
                            name={person.name}
                            seed={person.handle}
                            picture={person.profileImageURL}
                            size="sm"
                          />
                          <span className="truncate text-sm">
                            <b className="font-medium">{person.name}</b>{' '}
                            <span className="text-muted-foreground">@{person.handle}</span>
                          </span>
                        </span>
                        <span className="hidden text-xs text-muted-foreground lg:block">
                          {person.engagements.length > 0
                            ? kindLabels[person.engagements[0].kind]
                            : ''}
                        </span>
                        <span className="hidden truncate text-xs text-muted-foreground lg:block">
                          {person.title !== '' ? person.title : getRoleGroupLabel(person.role)}
                        </span>
                        <WarmthMeter warmth={person.warmth} />
                      </button>
                    </Item>
                  </li>
                ))}
              </ul>
              {company.people.length > shownPeople ? (
                <Button
                  variant="link"
                  className="mb-2 ml-5 h-auto px-0 text-sm font-medium text-foreground underline lg:ml-26"
                  onClick={() => onSeeAll(company)}
                >
                  See all {formatCount(company.people.length)} at {company.name}
                </Button>
              ) : null}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </section>
      <p className="text-xs text-muted-foreground">
        Companies named in a bio or profile website, most people first.{' '}
        {withoutCompanyCount > 0
          ? `${formatCount(withoutCompanyCount)} ${withoutCompanyCount === 1 ? 'person names' : 'people name'} no company and stay in the other tabs.`
          : null}
      </p>
    </>
  );
};
