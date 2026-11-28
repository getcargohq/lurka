import { Badge } from '@cargo-ai/ui/primitives/badge';
import { priorityLabels } from '@/lib/copy';
import type { Priority } from '@/types';

type PriorityLabelProps = {
  priority: Priority;
};

export const PriorityLabel = ({ priority }: PriorityLabelProps) => (
  <Badge variant={priority === 'call-today' ? 'default' : 'muted'}>
    {priorityLabels[priority]}
  </Badge>
);
