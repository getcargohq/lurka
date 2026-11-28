'use client';

import { Badge } from '@cargo-ai/ui/primitives/badge';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle
} from '@cargo-ai/ui/primitives/item';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import Link from 'next/link';
import { formatRelativeDay } from '@/lib/format';
import { buildOrganizationPath } from '@/lib/routes';
import { EntityAvatar } from '@/product/EntityAvatar';
import { ScoreLabel } from '@/product/ScoreLabel';
import { SectionCard } from '@/product/SectionCard';
import type { ContactDetail } from '@/types';

type ContactProfileProps = {
  detail: ContactDetail;
};

export const ContactProfile = ({ detail }: ContactProfileProps) => {
  const { contact, organization, activities } = detail;
  const fields = [
    { label: 'Email', value: contact.email },
    { label: 'Location', value: contact.location },
    { label: 'Title', value: contact.title },
    { label: 'Organization', value: organization.name },
    { label: 'Last active', value: formatRelativeDay(contact.lastActiveAt) },
    { label: 'Activity count', value: String(contact.activityCount) }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <EntityAvatar name={contact.name} size="lg" />
        <div className="min-w-0">
          <p className="text-base font-semibold tracking-tight">{contact.name}</p>
          <p className="text-sm text-muted-foreground">
            {contact.title} at{' '}
            <Link
              href={buildOrganizationPath(organization.organizationID)}
              className="text-foreground underline-offset-4 hover:underline"
            >
              {organization.name}
            </Link>
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          {contact.tags.map((tag) => (
            <Badge key={tag} variant="muted">
              {tag}
            </Badge>
          ))}
        </div>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="fields">All fields</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="animate-in fade-in">
          <SectionCard title="Lead score" action={<ScoreLabel band={contact.scoreBand} />}>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {contact.leadScore}
            </p>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {contact.keyFactors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          </SectionCard>
        </TabsContent>
        <TabsContent value="activity" className="animate-in fade-in">
          <SectionCard title="Activity" description={`${activities.length} recent`}>
            <ItemGroup className="-mx-4">
              {activities.map((activity) => (
                <Item key={activity.activityID} size="sm">
                  <ItemContent>
                    <ItemTitle className="font-normal">{activity.summary}</ItemTitle>
                    <ItemDescription>{activity.signalLabel}</ItemDescription>
                  </ItemContent>
                  <ItemActions className="text-xs text-muted-foreground">
                    {formatRelativeDay(activity.occurredAt)}
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          </SectionCard>
        </TabsContent>
        <TabsContent value="fields" className="animate-in fade-in">
          <SectionCard title="All fields">
            <dl className="space-y-3 text-sm">
              {fields.map((field) => (
                <div key={field.label} className="flex items-baseline gap-4">
                  <dt className="w-28 shrink-0 text-xs text-muted-foreground">{field.label}</dt>
                  <dd className="min-w-0 truncate">{field.value}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  );
};
