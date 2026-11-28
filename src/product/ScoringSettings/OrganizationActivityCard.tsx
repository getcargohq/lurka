import { FieldGroup, FieldSeparator } from '@cargo-ai/ui/primitives/field';
import { Slider } from '@cargo-ai/ui/primitives/slider';
import { SectionCard } from '@/product/SectionCard';
import type { MomentSlug, OrganizationScoreSettings } from '@/types';
import { MomentPointsFields } from './MomentPointsFields';
import { NumberField } from './NumberField';
import { WindowSelect } from './WindowSelect';

type OrganizationActivityCardProps = {
  draft: OrganizationScoreSettings;
  moments: Record<MomentSlug, boolean>;
  onChange: (changes: Partial<OrganizationScoreSettings>) => void;
};

export const OrganizationActivityCard = ({
  draft,
  moments,
  onChange
}: OrganizationActivityCardProps) => (
  <SectionCard title="Activity" description="Points for what a company and its people do.">
    <FieldGroup>
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span>Activity {draft.behaviorWeightPercent}%</span>
          <span className="text-muted-foreground">Fit {100 - draft.behaviorWeightPercent}%</span>
        </div>
        <Slider
          aria-label="How much activity counts against fit"
          min={0}
          max={100}
          step={5}
          value={[draft.behaviorWeightPercent]}
          onValueChange={([value]) =>
            onChange({ behaviorWeightPercent: value !== undefined ? value : 0 })
          }
        />
      </div>
      <WindowSelect
        id="organization-window"
        windowDays={draft.windowDays}
        onChange={(windowDays) => onChange({ windowDays })}
      />
      <FieldSeparator />
      <MomentPointsFields
        idPrefix="organization"
        momentPoints={draft.momentPoints}
        moments={moments}
        onChange={(momentPoints) => onChange({ momentPoints })}
      />
      <NumberField
        id="organization-new-contacts"
        label="New contact"
        description="Each person new to the company in the period."
        value={draft.newContactPoints}
        onChange={(newContactPoints) => onChange({ newContactPoints })}
      />
      <NumberField
        id="organization-growth-threshold"
        label="Contact growth from"
        description="Growth in contacts that earns the points below."
        value={draft.contactGrowth.thresholdPercent}
        minimum={0}
        maximum={1000}
        unit="%"
        onChange={(thresholdPercent) =>
          onChange({ contactGrowth: { ...draft.contactGrowth, thresholdPercent } })
        }
      />
      <NumberField
        id="organization-growth-points"
        label="Contact growth"
        value={draft.contactGrowth.points}
        onChange={(points) => onChange({ contactGrowth: { ...draft.contactGrowth, points } })}
      />
      <FieldSeparator />
      <NumberField
        id="organization-not-useful-points"
        label="Marked not useful"
        description="Taken off when a rep says a company was not useful."
        value={draft.notUseful.points}
        maximum={0}
        onChange={(points) => onChange({ notUseful: { ...draft.notUseful, points } })}
      />
      <NumberField
        id="organization-not-useful-days"
        label="For"
        value={draft.notUseful.days}
        minimum={0}
        maximum={365}
        unit="days"
        onChange={(days) => onChange({ notUseful: { ...draft.notUseful, days } })}
      />
    </FieldGroup>
  </SectionCard>
);
