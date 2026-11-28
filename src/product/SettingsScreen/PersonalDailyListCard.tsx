'use client';

import { Switch } from '@cargo-ai/ui/primitives/switch';
import { ToggleGroup, ToggleGroupItem } from '@cargo-ai/ui/primitives/toggle-group';
import { ClockIcon, ListChecksIcon, MailIcon, SendIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatHour } from '@/lib/personalDailyList';
import { readBrowserTimeZone } from '@/lib/timeZone';
import { IntegrationLogo } from '@/product/IntegrationLogo';
import { SectionCard } from '@/product/SectionCard';
import { savePersonalDailyList } from '@/server/actions/notification';
import type { PersonalDailyList } from '@/types';
import { HourSelect } from './HourSelect';
import { SettingControlRow } from './SettingControlRow';
import { SlackDestinationPicker } from './SlackDestinationPicker';

type PersonalDailyListCardProps = {
  personalDailyList: PersonalDailyList;
  isSlackConnected: boolean;
  /** Cargo's Slack logo, as SVG markup, when it sent one. */
  slackLogo: string | undefined;
};

/** "America/Los_Angeles" reads "Los Angeles". */
function readCityName(timeZone: string): string {
  const city = timeZone.split('/').pop();
  return (city !== undefined ? city : timeZone).replace(/_/g, ' ');
}

/**
 * The person's own daily list, as Olna's morning email: Cargo sends it at
 * their hour in their time zone, by email or in Slack, and nothing on a quiet
 * day. Each change saves as it is made.
 */
export const PersonalDailyListCard = ({
  personalDailyList,
  isSlackConnected,
  slackLogo
}: PersonalDailyListCardProps) => {
  const [list, setList] = useState(personalDailyList);
  const [isSaving, setIsSaving] = useState(false);
  const { destination } = list;
  const timeZone = list.timeZone !== null ? list.timeZone : readBrowserTimeZone();
  const isPickingChannel = destination.kind === 'slack' && destination.channelId === '';

  const change = async (next: PersonalDailyList) => {
    const previous = list;
    setList(next);
    // Slack without a channel waits for one before anything is saved.
    if (next.destination.kind === 'slack' && next.destination.channelId === '') return;
    setIsSaving(true);
    const result = await savePersonalDailyList({ ...next, timeZone });
    setIsSaving(false);
    if (result.isOk === false) {
      setList(previous);
      toast.error(result.message);
      return;
    }
    setList(result.data);
    toast.success(result.data.isEnabled === true ? 'Daily list saved.' : 'Daily list off.');
  };

  return (
    <SectionCard
      title="Your daily list"
      description="The companies worth a hello today, from Cargo. Nothing is sent on a quiet day."
    >
      <div className="flex flex-col divide-y">
        <SettingControlRow
          id="personal-daily-list"
          icon={<ListChecksIcon className="size-4" />}
          title="Daily list"
          description={`Every day at ${formatHour(list.hour)}, ${readCityName(timeZone)} time.`}
        >
          <Switch
            id="personal-daily-list"
            checked={list.isEnabled}
            disabled={isSaving === true}
            onCheckedChange={(isEnabled) => void change({ ...list, isEnabled })}
          />
        </SettingControlRow>
        {list.isEnabled === true ? (
          <>
            <SettingControlRow
              icon={<SendIcon className="size-4" />}
              title="Send to"
              description={
                isSlackConnected === true
                  ? 'Your email, or a Slack channel or person.'
                  : 'Your email. Connect Slack in Cargo to send it there.'
              }
            >
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                className="w-full sm:w-56"
                disabled={isSaving === true}
                value={destination.kind}
                onValueChange={(kind) => {
                  if (kind === 'email') void change({ ...list, destination: { kind: 'email' } });
                  if (kind === 'slack') {
                    void change({
                      ...list,
                      destination: { kind: 'slack', channelId: '', channelLabel: '' }
                    });
                  }
                }}
              >
                <ToggleGroupItem value="email" className="flex-1">
                  <MailIcon />
                  Email
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="slack"
                  className="flex-1"
                  disabled={isSlackConnected === false}
                >
                  {slackLogo !== undefined ? (
                    <IntegrationLogo svg={slackLogo} className="size-4" />
                  ) : null}
                  Slack
                </ToggleGroupItem>
              </ToggleGroup>
            </SettingControlRow>
            {destination.kind === 'slack' ? (
              <SettingControlRow
                id="personal-daily-list-slack"
                icon={
                  slackLogo !== undefined ? (
                    <IntegrationLogo svg={slackLogo} className="size-4" />
                  ) : undefined
                }
                title="Channel or person"
                description={
                  isPickingChannel === true
                    ? 'Pick where in Slack it goes.'
                    : 'Where in Slack it is posted.'
                }
              >
                <SlackDestinationPicker
                  id="personal-daily-list-slack"
                  value={
                    destination.channelId !== ''
                      ? { id: destination.channelId, label: destination.channelLabel }
                      : null
                  }
                  onChange={(picked) =>
                    void change({
                      ...list,
                      destination: {
                        kind: 'slack',
                        channelId: picked.id,
                        channelLabel: picked.label
                      }
                    })
                  }
                />
              </SettingControlRow>
            ) : null}
            <SettingControlRow
              id="personal-daily-list-hour"
              icon={<ClockIcon className="size-4" />}
              title="Time"
              description={`${readCityName(timeZone)} time.`}
            >
              <HourSelect
                id="personal-daily-list-hour"
                hour={list.hour}
                onChange={(hour) => void change({ ...list, hour })}
              />
            </SettingControlRow>
          </>
        ) : null}
      </div>
    </SectionCard>
  );
};
