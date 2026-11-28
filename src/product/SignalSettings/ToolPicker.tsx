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
import { useDebouncedValue } from '@/client/hooks';
import { PickerTrigger } from '@/product/PickerTrigger';
import { type SignalOption, searchSignalTools } from '@/server/actions/signalOptions';

type ToolPickerProps = {
  id: string;
  value: string;
  onChange: (tool: SignalOption) => void;
};

/** Picks a tool from Cargo Signals' own list, searched as the person types. */
export const ToolPicker = ({ id, value, onChange }: ToolPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<SignalOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [picked, setPicked] = useState<SignalOption | null>(null);
  const { debouncedValue } = useDebouncedValue(query);

  // A slower answer to an older search is dropped.
  useEffect(() => {
    if (isOpen === false) return;
    let isLatest = true;
    setIsSearching(true);
    void searchSignalTools(debouncedValue).then((found) => {
      if (isLatest === false) return;
      setOptions(found);
      setIsSearching(false);
    });
    return () => {
      isLatest = false;
    };
  }, [debouncedValue, isOpen]);

  const label = picked !== null && picked.value === value ? picked.label : value;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <PickerTrigger id={id} label={value !== '' ? label : null} placeholder="Pick a tool" />
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search tools" value={query} onValueChange={setQuery} />
          <CommandList>
            {isSearching === true ? (
              <div className="flex justify-center py-4">
                <Spinner />
              </div>
            ) : (
              <>
                <CommandEmpty>No tool matches.</CommandEmpty>
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.value}
                      onSelect={() => {
                        setPicked(option);
                        onChange(option);
                        setIsOpen(false);
                      }}
                    >
                      {option.label}
                      {option.value === value ? <CheckIcon className="ml-auto" /> : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
