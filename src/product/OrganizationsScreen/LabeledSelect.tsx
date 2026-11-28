import { cn } from '@cargo-ai/ui/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@cargo-ai/ui/primitives/select';

type LabeledSelectProps<Value extends string> = {
  label: string;
  value: Value;
  options: Array<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
  /** Set to something other than its default, drawn outlined so it reads as on. */
  isActive?: boolean;
};

const emptyValue = '__any__';

export const LabeledSelect = <Value extends string>({
  label,
  value,
  options,
  onChange,
  isActive
}: LabeledSelectProps<Value>) => (
  <Select
    value={value === '' ? emptyValue : value}
    onValueChange={(nextValue) => onChange((nextValue === emptyValue ? '' : nextValue) as Value)}
  >
    <SelectTrigger
      size="sm"
      aria-label={label}
      className={cn('rounded-full', isActive === true && 'border-foreground')}
    >
      <span className="text-muted-foreground">{label}</span>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map((option) => (
        <SelectItem key={option.value} value={option.value === '' ? emptyValue : option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
