import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@cargo-ai/ui/primitives/sheet';
import { CircleHelpIcon } from 'lucide-react';

type ScoreHelpSheetProps = {
  tab: 'organizations' | 'leads';
};

type HelpStep = {
  title: string;
  body: string;
};

const organizationSteps: HelpStep[] = [
  { title: 'Rank a moment higher', body: 'Raise its points in Activity.' },
  {
    title: 'Favor companies like your customers',
    body: 'Move the slider toward Fit, then add Fit rules.'
  },
  {
    title: 'Bury companies reps dislike',
    body: 'Raise the Marked not useful points or days.'
  },
  { title: 'Change who reads Excellent', body: 'Move where each label starts in Labels.' }
];

const leadSteps: HelpStep[] = [
  { title: 'Rank an action higher', body: 'Raise its points in Activity.' },
  { title: 'Favor people at strong companies', body: 'Raise Company score in Activity.' },
  { title: 'Favor certain roles', body: 'Add title words and points in Titles.' },
  { title: 'Change who reads Excellent', body: 'Move where each label starts in Labels.' }
];

export const ScoreHelpSheet = ({ tab }: ScoreHelpSheetProps) => {
  const isOrganizations = tab === 'organizations';
  const steps = isOrganizations === true ? organizationSteps : leadSteps;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm" variant="ghost">
          <CircleHelpIcon />
          How scores work
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-6 overflow-y-auto">
        <SheetHeader className="gap-2">
          <SheetTitle>
            {isOrganizations === true ? 'How company scores work' : 'How people scores work'}
          </SheetTitle>
          <SheetDescription>
            A score is a rank, not a grade: a score of 80 means it beats about 80% of the{' '}
            {isOrganizations === true ? 'companies' : 'people'} you watch.
          </SheetDescription>
        </SheetHeader>
        <section className="flex flex-col gap-3 px-4 pb-6">
          <h3 className="text-sm font-medium">To change who comes first</h3>
          <ol className="flex flex-col divide-y rounded-2xl border bg-card">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-3 p-4">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </SheetContent>
    </Sheet>
  );
};
