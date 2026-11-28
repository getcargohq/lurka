import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon, ExternalLinkIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type ConnectButtonProps = {
  isConnected: boolean;
  connectURL: string | null;
  connectedLabel: ReactNode;
  onToggle: () => void;
};

export const ConnectButton = ({
  isConnected,
  connectURL,
  connectedLabel,
  onToggle
}: ConnectButtonProps) => {
  if (connectURL === null) {
    return (
      <Button variant={isConnected === true ? 'ghost' : 'outline'} size="sm" onClick={onToggle}>
        {isConnected === true ? connectedLabel : 'Connect'}
      </Button>
    );
  }
  if (isConnected === true) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 text-sm text-muted-foreground">
        <CheckIcon className="size-4 animate-in fade-in" />
        Connected
      </span>
    );
  }
  return (
    <Button asChild variant="outline" size="sm">
      <a href={connectURL} target="_blank" rel="noreferrer">
        Connect
        <ExternalLinkIcon />
      </a>
    </Button>
  );
};
