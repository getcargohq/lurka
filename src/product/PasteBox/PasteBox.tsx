'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState, useTransition } from 'react';
import { sendPostRefused, sendPostSubmitted } from '@/lib/analytics';
import { PostLinkField } from '@/product/PostLinkField';
import { checkPost } from '@/server/actions/posts';

type PasteBoxProps = {
  /** What a screen reader calls the field, distinct where a page has two paste boxes. */
  fieldLabel?: string;
  placeholder?: string;
  /** The window look of the public site's hero and closing band. */
  isFramed?: boolean;
  className?: string;
};

/** The one input of the public site: a link to a post on X or LinkedIn, and the button that reads it. */
export const PasteBox = ({
  fieldLabel,
  placeholder = 'Paste a link to a post on X or LinkedIn',
  isFramed = false,
  className
}: PasteBoxProps) => {
  const router = useRouter();
  const inputID = useId();
  const errorID = useId();
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await checkPost(link);
      if (result.isOk === false) {
        sendPostRefused('site');
        setError(result.message);
        return;
      }
      sendPostSubmitted(link, 'site');
      router.push(result.data);
    });
  };

  return (
    <form onSubmit={submit} className={cn('flex w-full max-w-xl flex-col gap-2', className)}>
      <PostLinkField
        inputID={inputID}
        errorID={errorID}
        value={link}
        onChange={setLink}
        label="Find my buyers"
        fieldLabel={fieldLabel}
        placeholder={placeholder}
        isPending={isPending}
        hasError={error !== null}
        size="lg"
        isStackedOnPhones
        isFramed={isFramed}
      />
      {error !== null ? (
        <p id={errorID} role="alert" className="px-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
};
