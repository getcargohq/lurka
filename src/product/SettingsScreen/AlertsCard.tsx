import { Switch } from '@cargo-ai/ui/primitives/switch';
import { BellIcon } from 'lucide-react';
import { useState } from 'react';
import { readBrowserTimeZone } from '@/lib/timeZone';
import { IntegrationLogo } from '@/product/IntegrationLogo';
import { SectionCard } from '@/product/SectionCard';
import type { Settings, SettingsUpdate } from '@/types';
import { SettingControlRow } from './SettingControlRow';
import { SlackDestinationPicker } from './SlackDestinationPicker';

type AlertsCardProps = {
  settings: Settings;
  onSave: (update: SettingsUpdate) => Promise<void>;
};

/**
 * Whether a company that needs a call today is posted in Slack right away, and
 * where. Each change saves as it is made, as in Olna.
 */
export const AlertsCard = ({ settings, onSave }: AlertsCardProps) => {
  const { alerts } = settings;
  // Turned on before a channel is picked: nothing is saved until one is.
  const [isPickingChannel, setIsPickingChannel] = useState(false);
  const isSlackConnected = settings.connections.slack === true;
  const slackLogo = settings.connectionLogos.slack;
  const isOn = alerts.isEnabled === true || isPickingChannel === true;
  const timeZone = alerts.timeZone !== '' ? alerts.timeZone : readBrowserTimeZone();

  const turn = (isEnabled: boolean) => {
    if (isEnabled === true && alerts.slackChannel === '') {
      setIsPickingChannel(true);
      return;
    }
    setIsPickingChannel(false);
    void onSave({ alerts: { isEnabled, timeZone } });
  };

  return (
    <SectionCard
      title="Alerts"
      description="For the whole team: a company that needs a call today, posted in Slack within about two hours of the signal. At most once a day each."
    >
      <div className="flex flex-col divide-y">
        <SettingControlRow
          id="alerts"
          icon={<BellIcon className="size-4" />}
          title="Post alerts in Slack"
          description={
            isSlackConnected === true
              ? 'In one channel, or to one person.'
              : 'Connect Slack in Cargo to turn alerts on.'
          }
        >
          <Switch
            id="alerts"
            checked={isOn}
            disabled={isSlackConnected === false}
            onCheckedChange={turn}
          />
        </SettingControlRow>
        {isOn === true ? (
          <SettingControlRow
            id="alerts-slack"
            icon={
              slackLogo !== undefined ? (
                <IntegrationLogo svg={slackLogo} className="size-4" />
              ) : undefined
            }
            title="Channel or person"
            description={
              isPickingChannel === true
                ? 'Pick where in Slack alerts go.'
                : 'Where in Slack alerts are posted.'
            }
          >
            <SlackDestinationPicker
              id="alerts-slack"
              value={
                alerts.slackChannel !== ''
                  ? { id: alerts.slackChannel, label: alerts.slackChannelLabel }
                  : null
              }
              onChange={(picked) => {
                setIsPickingChannel(false);
                void onSave({
                  alerts: {
                    isEnabled: true,
                    slackChannel: picked.id,
                    slackChannelLabel: picked.label,
                    timeZone
                  }
                });
              }}
            />
          </SettingControlRow>
        ) : null}
      </div>
    </SectionCard>
  );
};
