'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from '@cargo-ai/ui/primitives/select';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSettingsEditor } from '@/client/hooks';
import { requestStateUpdate } from '@/product/requestStateUpdate';
import { pickConnector } from '@/server/actions/connectors';
import type { ConnectionSlug, ConnectorChoice } from '@/types';

type ConnectorPickerProps = {
  slug: ConnectionSlug;
  connectorChoice: ConnectorChoice;
};

/** The picker's value for following the workspace's default. */
const followDefault = 'default';

/** Picks one of the workspace's connectors for a tool, or follows Cargo's default. */
export const ConnectorPicker = ({ slug, connectorChoice }: ConnectorPickerProps) => {
  const { choices, inUse, isFollowingDefault } = connectorChoice;
  const { updateData } = useSettingsEditor();
  const [isSaving, setIsSaving] = useState(false);
  const picked = isFollowingDefault === true || inUse === null ? followDefault : inUse.uuid;
  const defaultChoice = choices.find((choice) => choice.isDefault === true);

  const pick = async (value: string) => {
    if (value === picked) return;
    setIsSaving(true);
    const result = await pickConnector({
      slug,
      connectorUuid: value === followDefault ? null : value
    });
    setIsSaving(false);
    if (result.isOk === false) {
      toast.error(result.message);
      return;
    }
    updateData((settings) => ({ ...settings, connectorChoices: result.data }));
    toast.success(result.message);
    // The workspace's tools switch to the new connector out of sight.
    const outcome = await requestStateUpdate();
    if (outcome !== null && outcome.isDeployed === false) {
      toast.error('Tiltly could not switch your Cargo workspace to that connector.');
    }
  };

  return (
    <>
      {isSaving === true ? <Spinner /> : null}
      <Select
        value={picked}
        disabled={isSaving === true}
        onValueChange={(value) => void pick(value)}
      >
        <SelectTrigger size="sm" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={followDefault}>
            {defaultChoice !== undefined
              ? `Cargo default (${defaultChoice.name})`
              : 'Cargo default'}
          </SelectItem>
          <SelectSeparator />
          {choices.map((choice) => (
            <SelectItem key={choice.uuid} value={choice.uuid}>
              {choice.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
};
