'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useId, useRef, useState, useTransition } from 'react';
import { sendPostRefused, sendPostSubmitted } from '@/lib/analytics';
import { PostLinkField } from '@/product/PostLinkField';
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
        sendPostRefused('app');
        setError(result.message);
        return;
      }
      sendPostSubmitted(link, 'app');
      router.push(result.data);
    });
  };

  return (
    <section id="check" className="flex scroll-mt-20 flex-col gap-2.5">
      <form onSubmit={submit}>
        <PostLinkField
          inputID={inputID}
          errorID={errorID}
          value={link}
          onChange={setLink}
          label="Check"
          placeholder="Paste a link to any post on X or LinkedIn"
          isPending={isPending}
          hasError={error !== null}
          inputRef={input}
          isFramed
        />
      </form>
      {error !== null ? (
        <p id={errorID} role="alert" className="px-1.5 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <p className="px-1 text-xs text-muted-foreground">
        Yours or a competitor's. About 2 credits a post, results in under a minute.
      </p>
    </section>
  );
};
