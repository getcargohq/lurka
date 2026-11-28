'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@cargo-ai/ui/primitives/input-group';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useId, useRef, useState, useTransition } from 'react';
import { XLogo } from '@/product/Brand';
import { checkPostInWorkspace } from '@/server/actions/posts';

/** Check any post, yours or a competitor's, in the user's own workspace. */
export const PostComposer = () => {
  const router = useRouter();
  const inputID = useId();
  const errorID = useId();
  const input = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    // "Check a post" in the sidebar lands here with #check: the field is ready to paste into.
    const focusOnHash = () => {
      if (window.location.hash === '#check' && input.current !== null) input.current.focus();
    };
    focusOnHash();
    window.addEventListener('hashchange', focusOnHash);
    return () => window.removeEventListener('hashchange', focusOnHash);
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await checkPostInWorkspace(link);
      if (result.isOk === false) {
        setError(result.message);
        return;
      }
      router.push(result.data);
    });
  };

  return (
    <section
      id="check"
      className="flex scroll-mt-6 flex-col gap-2.5 rounded-2xl border bg-card p-4"
    >
      <form onSubmit={submit}>
        <label htmlFor={inputID} className="sr-only">
          A link to any post on X
        </label>
        <InputGroup className="h-12 rounded-full bg-background pl-2.5 pr-1.5">
          <InputGroupAddon>
            <XLogo className="size-4 text-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            id={inputID}
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Paste a link to any post on X"
            inputMode="url"
            autoComplete="off"
            aria-invalid={error !== null}
            aria-describedby={error !== null ? errorID : undefined}
            className="text-base"
          />
          <InputGroupAddon align="inline-end">
            <Button type="submit" disabled={isPending === true}>
              {isPending === true ? <Spinner /> : null}
              Check
            </Button>
          </InputGroupAddon>
        </InputGroup>
      </form>
      {error !== null ? (
        <p id={errorID} role="alert" className="px-1.5 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <p className="flex flex-wrap gap-x-4 gap-y-1 px-1.5 text-xs text-muted-foreground">
        <span>Yours or a competitor's.</span>
        <span>About 2 credits a post, results in under a minute.</span>
      </p>
    </section>
  );
};
