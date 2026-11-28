'use client';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@cargo-ai/ui/primitives/command';
import { Popover, PopoverContent, PopoverTrigger } from '@cargo-ai/ui/primitives/popover';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { CheckIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PickerTrigger } from '@/product/PickerTrigger';
import { listSlackDestinations } from '@/server/actions/slackOptions';
import type { SlackDestination } from '@/types';

type SlackDestinationPickerProps = {
  id: string;
  /** The picked channel or person, or null when none is. */
  value: { id: string; label: string } | null;
  onChange: (destination: { id: string; label: string }) => void;
};

/** Picks a Slack channel or person from Slack's own list, searched as the person types. */
export const SlackDestinationPicker = ({ id, value, onChange }: SlackDestinationPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [destinations, setDestinations] = useState<SlackDestination[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Slack's list is read once, the first time the picker opens, then searched here.
  useEffect(() => {
    if (isOpen === false || destinations !== null) return;
    void listSlackDestinations().then((result) => {
      if (result.isOk === true) setDestinations(result.data);
      else setLoadError(result.message);
    });
  }, [isOpen, destinations]);

  const matching = (destinations !== null ? destinations : []).filter((destination) =>
    normalizeForSearch(destination.label).includes(normalizeForSearch(query))
  );

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <PickerTrigger
          id={id}
          className="sm:w-56"
          label={value !== null ? value.label : null}
          placeholder="Pick a channel or person"
        />
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="end">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search channels and people"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <DestinationList
              destinations={destinations}
              loadError={loadError}
              matching={matching}
              pickedID={value !== null ? value.id : null}
              onPick={(destination) => {
                onChange({ id: destination.id, label: destination.label });
                setIsOpen(false);
              }}
            />
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

type DestinationListProps = {
  destinations: SlackDestination[] | null;
  loadError: string | null;
  matching: SlackDestination[];
  pickedID: string | null;
  onPick: (destination: SlackDestination) => void;
};

/** Slack's list, grouped as Slack groups it, once it is read. */
const DestinationList = ({
  destinations,
  loadError,
  matching,
  pickedID,
  onPick
}: DestinationListProps) => {
  if (loadError !== null) {
    return <p className="px-3 py-4 text-sm text-muted-foreground">{loadError}</p>;
  }
  if (destinations === null) {
    return (
      <div className="flex justify-center py-4">
        <Spinner />
      </div>
    );
  }
  const groups = [...new Set(matching.map((destination) => destination.group))];
  return (
    <>
      <CommandEmpty>No channel or person matches.</CommandEmpty>
      {groups.map((group) => (
        <CommandGroup key={group} heading={group}>
          {matching
            .filter((destination) => destination.group === group)
            .map((destination) => (
              <CommandItem
                key={destination.id}
                value={destination.id}
                onSelect={() => onPick(destination)}
              >
                {destination.label}
                {destination.id === pickedID ? <CheckIcon className="ml-auto" /> : null}
              </CommandItem>
            ))}
        </CommandGroup>
      ))}
    </>
  );
};

/** "@Aurélien", "aurelien" and "#Sales" compare the way a person searching means them. */
function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/^[#@🔒\s]+/u, '')
    .toLowerCase()
    .trim();
}
