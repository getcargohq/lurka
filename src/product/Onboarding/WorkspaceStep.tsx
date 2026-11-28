'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { PlusIcon } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { useDebouncedValue } from '@/client/useDebouncedValue';
import { createWorkspace, listWorkspaces } from '@/server/actions/onboarding';
import type { WorkspacePage } from '@/types';
import { Loading } from './Loading';
import { OptionButton } from './OptionButton';

type WorkspaceStepProps = {
  /** The first page, unsearched. */
  workspaces: WorkspacePage | undefined;
  selectedUuid: string | undefined;
  onPick: (workspaceUuid: string) => Promise<void>;
};

export const WorkspaceStep = ({ workspaces, selectedUuid, onPick }: WorkspaceStepProps) => {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<WorkspacePage | undefined>(undefined);
  const [pending, setPending] = useState<string | undefined>(undefined);
  const { debouncedValue } = useDebouncedValue(query.trim());

  // A slower answer to an older search is dropped.
  useEffect(() => {
    if (debouncedValue === '') {
      setFound(undefined);
      return;
    }
    const search = { isLatest: true };
    void listWorkspaces(debouncedValue).then((result) => {
      if (search.isLatest === true && result.outcome === 'listed') setFound(result);
    });
    return () => {
      search.isLatest = false;
    };
  }, [debouncedValue]);

  if (workspaces === undefined) return <Loading text="Reading your Cargo workspaces…" />;

  const page = found !== undefined ? found : workspaces;

  const pick = (workspaceUuid: string) => {
    setPending(workspaceUuid);
    void onPick(workspaceUuid).finally(() => setPending(undefined));
  };

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">Choose a workspace</h2>
      {workspaces.hasMore === true ? (
        <Input
          autoFocus
          placeholder="Search your workspaces"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ) : null}
      {workspaces.workspaces.length > 0 ? (
        <div className="flex flex-col gap-2">
          {page.workspaces.map((workspace) => (
            <OptionButton
              key={workspace.uuid}
              title={workspace.name}
              detail={workspace.uuid === selectedUuid ? 'Current workspace' : undefined}
              isBusy={pending === workspace.uuid}
              isDisabled={pending !== undefined}
              onClick={() => pick(workspace.uuid)}
            />
          ))}
          {page.workspaces.length === 0 ? (
            <p className="text-sm text-muted-foreground">No workspace matches “{query.trim()}”.</p>
          ) : null}
          {page.hasMore === true ? (
            <p className="text-xs text-muted-foreground">More match: type more of the name.</p>
          ) : null}
        </div>
      ) : null}
      <NewWorkspace isFirst={workspaces.workspaces.length === 0} onCreated={onPick} />
      {workspaces.workspaces.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Not seeing your team's workspace? An admin allows Realreach in Cargo, under Settings,
          Apps.
        </p>
      ) : null}
    </section>
  );
};

type NewWorkspaceProps = {
  isFirst: boolean;
  onCreated: (workspaceUuid: string) => Promise<void>;
};

/** A new Cargo workspace on Cargo's normal plan, picked once created, as in Olna. */
const NewWorkspace = ({ isFirst, onCreated }: NewWorkspaceProps) => {
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const canCreate = isCreating === false && name.trim() !== '';

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canCreate === false) return;
    setIsCreating(true);
    setError(undefined);
    const created = await createWorkspace(name);
    if (created.outcome === 'created') await onCreated(created.uuid);
    else setError(created.message);
    setIsCreating(false);
  };

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border bg-card p-4"
      onSubmit={(event) => void create(event)}
    >
      <div>
        <p className="text-sm font-medium">
          {isFirst === true ? 'Create your workspace' : 'Or create a new workspace'}
        </p>
        <p className="text-xs text-muted-foreground">
          A Cargo workspace on Cargo's normal plan, named after your company.
        </p>
      </div>
      <div className="flex gap-2">
        <Input
          autoFocus={isFirst}
          placeholder="Your company"
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" disabled={canCreate === false}>
          {isCreating === true ? <Spinner /> : <PlusIcon />}
          Create
        </Button>
      </div>
      {error !== undefined ? <p className="text-xs text-destructive">{error}</p> : null}
    </form>
  );
};
