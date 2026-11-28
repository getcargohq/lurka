import { Button } from '@cargo-ai/ui/primitives/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText
} from '@cargo-ai/ui/primitives/input-group';
import { XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type RuleRowProps = {
  title: string;
  points: number;
  onPointsChange: (points: number) => void;
  onRemove: () => void;
  children?: ReactNode;
};

export const RuleRow = ({ title, points, onPointsChange, onRemove, children }: RuleRowProps) => (
  <li className="flex flex-wrap items-center gap-2 py-3 first:pt-0 last:pb-0 sm:flex-nowrap">
    <span className="flex-1 text-sm font-medium sm:w-24 sm:flex-none">{title}</span>
    <div className="order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-auto">
      {children}
    </div>
    <InputGroup className="w-24 shrink-0">
      <InputGroupInput
        type="number"
        inputMode="numeric"
        aria-label={`${title} points`}
        step={1}
        min={-10}
        max={10}
        className="tabular-nums"
        value={Number.isNaN(points) === true ? '' : points}
        onChange={(event) => onPointsChange(event.target.valueAsNumber)}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupText>pts</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${title} rule`} onClick={onRemove}>
      <XIcon />
    </Button>
  </li>
);
