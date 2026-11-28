import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { ChevronsUpDownIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

type PickerTriggerProps = Omit<ComponentProps<typeof Button>, 'children'> & {
  /** What is picked; null shows the placeholder. */
  label: string | null;
  placeholder: string;
};

/** Opens a searchable list. Shaped like the inputs and selects beside it. */
export const PickerTrigger = ({ label, placeholder, className, ...props }: PickerTriggerProps) => (
  <Button
    variant="outline"
    role="combobox"
    className={cn(
      'h-9 w-full justify-between rounded-md border-input bg-transparent px-3 font-normal shadow-xs hover:border-input hover:bg-transparent',
      className
    )}
    {...props}
  >
    <span className={cn('truncate', label === null && 'text-muted-foreground')}>
      {label !== null ? label : placeholder}
    </span>
    <ChevronsUpDownIcon className="opacity-50" />
  </Button>
);
