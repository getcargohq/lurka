import { Button } from '@cargo-ai/ui/primitives/button';
import { PlusIcon } from 'lucide-react';
import { SectionCard } from '@/product/SectionCard';
import type { TitleRule } from '@/types';
import { CommaListInput } from './CommaListInput';
import { RuleRow } from './RuleRow';

type TitleRulesCardProps = {
  rules: TitleRule[];
  onChange: (rules: TitleRule[]) => void;
};

export const TitleRulesCard = ({ rules, onChange }: TitleRulesCardProps) => (
  <SectionCard
    title="Titles"
    description="Points when a job title contains any of the words."
    action={
      <Button
        size="sm"
        variant="outline"
        disabled={rules.length >= 20}
        onClick={() =>
          onChange([
            ...rules,
            { ruleID: `title-${crypto.randomUUID().slice(0, 8)}`, keywords: [], points: 5 }
          ])
        }
      >
        <PlusIcon />
        Add rule
      </Button>
    }
  >
    {rules.length === 0 ? (
      <p className="text-sm text-muted-foreground">No title rules yet.</p>
    ) : (
      <ul className="divide-y">
        {rules.map((rule) => (
          <RuleRow
            key={rule.ruleID}
            title="Title"
            points={rule.points}
            onPointsChange={(points) =>
              onChange(
                rules.map((candidate) => (candidate === rule ? { ...rule, points } : candidate))
              )
            }
            onRemove={() => onChange(rules.filter((candidate) => candidate !== rule))}
          >
            <CommaListInput
              label="Title words"
              placeholder="VP, Head of, Director"
              values={rule.keywords}
              onChange={(keywords) =>
                onChange(
                  rules.map((candidate) => (candidate === rule ? { ...rule, keywords } : candidate))
                )
              }
            />
          </RuleRow>
        ))}
      </ul>
    )}
  </SectionCard>
);
