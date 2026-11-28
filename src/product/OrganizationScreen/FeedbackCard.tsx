'use client';

import { ToggleGroup, ToggleGroupItem } from '@cargo-ai/ui/primitives/toggle-group';
import { useFeedbackAnswer } from '@/client/hooks';
import { SectionCard } from '@/product/SectionCard';

type FeedbackCardProps = {
  organizationID: string;
  initialFeedback: boolean | null;
};

const answers = [
  { value: 'yes', isUseful: true, label: 'Yes' },
  { value: 'no', isUseful: false, label: 'Not really' }
];

export const FeedbackCard = ({ organizationID, initialFeedback }: FeedbackCardProps) => {
  const { shownFeedback, answer: recordAnswer } = useFeedbackAnswer(
    organizationID,
    initialFeedback
  );
  const selectedAnswer = answers.find((answer) => answer.isUseful === shownFeedback);
  const selectedValue = selectedAnswer !== undefined ? selectedAnswer.value : '';

  const answer = (value: string) => {
    const chosen = answers.find((candidate) => candidate.value === value);
    if (chosen !== undefined) recordAnswer(chosen.isUseful);
  };

  return (
    <SectionCard title="Was this useful?">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={selectedValue}
        onValueChange={answer}
      >
        {answers.map(({ value, label }) => (
          <ToggleGroupItem key={value} value={value} className="px-3">
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </SectionCard>
  );
};
