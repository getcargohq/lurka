import { Button } from '@cargo-ai/ui/primitives/button';
import { ExternalLinkIcon, FileUpIcon, RefreshCwIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { connections } from '@/lib/connections';
import { ConnectButton } from '@/product/ConnectButton';
import { CsvImportDialog } from '@/product/CsvImport';
import { IntegrationLogo } from '@/product/IntegrationLogo';
import { SectionCard } from '@/product/SectionCard';
import type { ConnectorChoice, Settings, SettingsUpdate } from '@/types';
import { ConnectorPicker } from './ConnectorPicker';

type ConnectionsCardProps = {
  settings: Settings;
  onSave: (update: SettingsUpdate) => Promise<void>;
  onRecheck: () => Promise<void>;
};

type ToolRowProps = {
  logo: ReactNode;
  name: string;
  description: string;
  action: ReactNode;
};

const ToolRow = ({ logo, name, description, action }: ToolRowProps) => (
  <div className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-background">
      {logo}
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-sm font-medium">{name}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
    <div className="flex items-center gap-2">{action}</div>
  </div>
);

type AddConnectorButtonProps = {
  connectURL: string;
};

/** Opens Cargo to add another connector; "Check again" then lists it. */
const AddConnectorButton = ({ connectURL }: AddConnectorButtonProps) => (
  <Button asChild variant="outline" size="sm">
    <a href={connectURL} target="_blank" rel="noreferrer">
      Create one
      <ExternalLinkIcon />
    </a>
  </Button>
);

type RecheckButtonProps = {
  onRecheck: () => Promise<void>;
};

/** Connections are made in Cargo, in another tab: this reads them again once back. */
const RecheckButton = ({ onRecheck }: RecheckButtonProps) => {
  const [isChecking, setIsChecking] = useState(false);

  const recheck = async () => {
    setIsChecking(true);
    try {
      await onRecheck();
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <Button variant="ghost" size="sm" disabled={isChecking === true} onClick={() => void recheck()}>
      <RefreshCwIcon className={isChecking === true ? 'animate-spin' : undefined} />
      {isChecking === true ? 'Checking…' : 'Check again'}
    </Button>
  );
};

/** The connector in use, and whether it got there by following Cargo's default, as in Olna. */
function describeInUse(connectorChoice: ConnectorChoice): string {
  const { inUse, isFollowingDefault } = connectorChoice;
  if (inUse === null) return 'None in this workspace yet.';
  return isFollowingDefault === true ? `${inUse.name}, Cargo default` : inUse.name;
}

export const ConnectionsCard = ({ settings, onSave, onRecheck }: ConnectionsCardProps) => (
  <SectionCard
    title="Connectors"
    description="The connections Tiltly uses in this workspace: your CRM for target accounts, Slack for daily lists and alerts. Managed in Cargo."
    action={settings.connectURL !== null ? <RecheckButton onRecheck={onRecheck} /> : undefined}
  >
    <div className="flex flex-col divide-y">
      {connections.map((connection) => {
        const isConnected = settings.connections[connection.slug];
        const logo = settings.connectionLogos[connection.slug];
        const connectorChoice = settings.connectorChoices[connection.slug];
        const hasChoices = settings.connectURL !== null && connectorChoice.choices.length > 0;
        return (
          <ToolRow
            key={connection.slug}
            logo={logo !== undefined ? <IntegrationLogo svg={logo} /> : null}
            name={connection.name}
            description={
              hasChoices === true ? describeInUse(connectorChoice) : connection.description
            }
            action={
              hasChoices === true && settings.connectURL !== null ? (
                <>
                  <ConnectorPicker slug={connection.slug} connectorChoice={connectorChoice} />
                  <AddConnectorButton connectURL={settings.connectURL} />
                </>
              ) : (
                <ConnectButton
                  isConnected={isConnected}
                  connectURL={settings.connectURL}
                  connectedLabel="Disconnect"
                  onToggle={() =>
                    onSave({ connections: { [connection.slug]: isConnected === false } })
                  }
                />
              )
            }
          />
        );
      })}
      <ToolRow
        logo={<FileUpIcon className="size-4 text-muted-foreground" />}
        name="A CSV file"
        description="Companies and people from any tool that exports CSV."
        action={<CsvImportDialog />}
      />
    </div>
  </SectionCard>
);
