'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@cargo-ai/ui/primitives/input-group';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState, useTransition } from 'react';
import { XLogo } from '@/product/Brand';
import { checkPost } from '@/server/actions/posts';

type PasteBoxProps = {
  /** "Find my buyers" on the landing page, "Check" in the app's empty states. */
  label?: string;
  placeholder?: string;
  className?: string;
};

/** The one input of the public site: a link to a post on X, and the button that reads it. */
export const PasteBox = ({
  label = 'Find my buyers',
  placeholder = 'x.com/you/status/…',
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
        setError(result.message);
        return;
      }
      router.push(result.data);
    });
  };

  const renderButton = (className: string) => (
    <Button type="submit" size="lg" disabled={isPending === true} className={className}>
      {isPending === true ? <Spinner /> : null}
      {label}
    </Button>
  );

  return (
    <form onSubmit={submit} className={cn('flex w-full max-w-xl flex-col gap-2', className)}>
      <label htmlFor={inputID} className="sr-only">
        A link to a post on X
      </label>
      <InputGroup className="h-13 rounded-2xl bg-card pl-2 shadow-sm md:h-14 md:rounded-full md:pr-1.5">
        <InputGroupAddon>
          <XLogo className="size-4 text-foreground" />
        </InputGroupAddon>
        <InputGroupInput
          id={inputID}
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder={placeholder}
          inputMode="url"
          autoComplete="off"
          aria-invalid={error !== null}
          aria-describedby={error !== null ? errorID : undefined}
          className="text-base"
        />
        <InputGroupAddon align="inline-end" className="hidden md:flex">
          {renderButton('shrink-0')}
        </InputGroupAddon>
      </InputGroup>
      {renderButton('w-full md:hidden')}
      {error !== null ? (
        <p id={errorID} role="alert" className="px-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
};
