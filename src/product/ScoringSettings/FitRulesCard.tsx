import { Button } from '@cargo-ai/ui/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@cargo-ai/ui/primitives/dropdown-menu';
import { PlusIcon } from 'lucide-react';
import { SectionCard } from '@/product/SectionCard';
import type { FitRule } from '@/types';
import { FitRuleEditor } from './FitRuleEditor';
import { RuleRow } from './RuleRow';

type FitRulesCardProps = {
  rules: FitRule[];
  onChange: (rules: FitRule[]) => void;
};

const fitRuleTitles: Record<FitRule['field'], string> = {
  industry: 'Industry',
  location: 'Location',
  employeeCount: 'Size',
  isInCRM: 'In your CRM'
};

function createRuleID(field: FitRule['field']): string {
  return `${field}-${crypto.randomUUID().slice(0, 8)}`;
}

function createRule(field: FitRule['field']): FitRule {
  const ruleID = createRuleID(field);
  if (field === 'employeeCount') return { ruleID, field, minimum: 50, maximum: null, points: 5 };
  if (field === 'isInCRM') return { ruleID, field, points: 5 };
  return { ruleID, field, values: [], points: 5 };
}

export const FitRulesCard = ({ rules, onChange }: FitRulesCardProps) => {
  const replaceRule = (ruleID: string, rule: FitRule) =>
    onChange(rules.map((candidate) => (candidate.ruleID === ruleID ? rule : candidate)));

  return (
    <SectionCard
      title="Fit"
      description="Points for companies that look like your best customers."
      action={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline" disabled={rules.length >= 20}>
              <PlusIcon />
              Add rule
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(fitRuleTitles) as FitRule['field'][]).map((field) => (
              <DropdownMenuItem
                key={field}
                onSelect={() => onChange([...rules, createRule(field)])}
              >
                {fitRuleTitles[field]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      }
    >
      {rules.length === 0 ? (
        <p className="text-sm text-muted-foreground">No fit rules yet, so only activity counts.</p>
      ) : (
        <ul className="divide-y">
          {rules.map((rule) => (
            <RuleRow
              key={rule.ruleID}
              title={fitRuleTitles[rule.field]}
              points={rule.points}
              onPointsChange={(points) => replaceRule(rule.ruleID, { ...rule, points })}
              onRemove={() => onChange(rules.filter((candidate) => candidate !== rule))}
            >
              <FitRuleEditor rule={rule} onChange={(next) => replaceRule(rule.ruleID, next)} />
            </RuleRow>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};
