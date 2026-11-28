import { Field, FieldContent, FieldDescription, FieldLabel } from '@cargo-ai/ui/primitives/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@cargo-ai/ui/primitives/select';

type WindowSelectProps = {
  id: string;
  windowDays: number;
  onChange: (windowDays: number) => void;
};

const windowOptions = [30, 60, 90, 180];

export const WindowSelect = ({ id, windowDays, onChange }: WindowSelectProps) => (
  <Field orientation="horizontal">
    <FieldContent>
      <FieldLabel htmlFor={id}>Look back</FieldLabel>
      <FieldDescription>Only activity from this period counts.</FieldDescription>
    </FieldContent>
    <Select value={String(windowDays)} onValueChange={(value) => onChange(Number(value))}>
      <SelectTrigger id={id} size="sm" className="w-28 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {[...new Set([...windowOptions, windowDays])]
          .sort((first, second) => first - second)
          .map((days) => (
            <SelectItem key={days} value={String(days)}>
              {days} days
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  </Field>
);
