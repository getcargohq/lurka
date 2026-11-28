import { Spinner } from '@cargo-ai/ui/primitives/spinner';

type LoadingProps = {
  text: string;
};

/** A step still waiting on Cargo. */
export const Loading = ({ text }: LoadingProps) => (
  <p className="flex items-center gap-2 text-sm text-muted-foreground">
    <Spinner />
    {text}
  </p>
);
