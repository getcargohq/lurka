import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@cargo-ai/ui/primitives/select';
import { formatHour } from '@/lib/personalDailyList';

type HourSelectProps = {
  id: string;
  hour: number;
  onChange: (hour: number) => void;
};

const hours = Array.from({ length: 24 }, (_, hour) => hour);

/** A whole hour of the day, 00:00 to 23:00. */
export const HourSelect = ({ id, hour, onChange }: HourSelectProps) => (
  <Select value={String(hour)} onValueChange={(value) => onChange(Number(value))}>
    <SelectTrigger id={id} size="sm" className="w-full sm:w-56">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {hours.map((candidate) => (
        <SelectItem key={candidate} value={String(candidate)}>
          {formatHour(candidate)}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
