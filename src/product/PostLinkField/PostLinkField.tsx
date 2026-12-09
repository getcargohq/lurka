'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@cargo-ai/ui/primitives/input-group';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import type { RefObject } from 'react';
import { getPlatform } from '@/lib/platform';
import { parseLinkedInShareLink, parsePostID } from '@/lib/postURL';
import { NetworkLogo } from '@/product/Brand';

const SIZES = {
  /** The landing's hero field; on phones the button drops below the field. */
  lg: { group: 'h-14', button: 'px-6 text-base', text: 'text-base' },
  /** The app's Posts page and the empty states. */
  md: { group: 'h-12', button: 'px-5', text: 'text-base' }
};

type PostLinkFieldProps = {
  inputID: string;
  errorID: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
  /** What a screen reader calls the field. */
  fieldLabel?: string;
  placeholder: string;
  isPending: boolean;
  hasError: boolean;
  size?: keyof typeof SIZES;
  /** On phones the button sits under the field at full width, where a long label fits. */
  isStackedOnPhones?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  /**
   * The public site's window look: an ink border and a solid ink offset shadow; while the field is
   * focused only the shadow turns brand pink, never changing size; hover changes nothing.
   * The shadow sits on a rounded wrapper because the kit's own soft shadow and translucent focus
   * ring would otherwise survive the class merge and show through.
   */
  isFramed?: boolean;
  className?: string;
};

/**
 * Both networks' logos while nothing readable is pasted, so the field says which posts it takes,
 * and only the pasted post's network once its link is recognised.
 */
const FieldLogos = ({ value }: { value: string }) => {
  const postID = parsePostID(value);
  if (postID !== null) {
    return <NetworkLogo platform={getPlatform(postID)} className="size-4 text-foreground" />;
  }
  if (parseLinkedInShareLink(value) !== null) {
    return <NetworkLogo platform="linkedin" className="size-4 text-foreground" />;
  }
  return (
    <>
      <NetworkLogo platform="x" className="size-4 text-foreground" />
      <NetworkLogo platform="linkedin" className="size-4 text-foreground" />
    </>
  );
};

/**
 * The field every post is pasted into, in the app and on the public site. The button fills the
 * field's height minus one even padding, so it sits the same distance from the top, the bottom
 * and the end at any size; the kit pulls a button in an addon outward, which this cancels.
 */
export const PostLinkField = ({
  inputID,
  errorID,
  value,
  onChange,
  label,
  fieldLabel = 'A link to a post on X or LinkedIn',
  placeholder,
  isPending,
  hasError,
  size = 'md',
  isStackedOnPhones = false,
  inputRef,
  isFramed = false,
  className
}: PostLinkFieldProps) => {
  const measures = SIZES[size];
  const button = (buttonClassName: string) => (
    <Button
      type="submit"
      disabled={isPending === true}
      className={cn('h-full rounded-full', measures.button, buttonClassName)}
    >
      {isPending === true ? <Spinner /> : null}
      {label}
    </Button>
  );
  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <label htmlFor={inputID} className="sr-only">
        {fieldLabel}
      </label>
      <div
        className={
          isFramed === true
            ? 'rounded-full shadow-window-md transition-shadow focus-within:shadow-window-focus'
            : undefined
        }
      >
        <InputGroup
          className={cn(
            'rounded-full bg-card py-1 pr-1 pl-2.5',
            isFramed === true
              ? 'border-2 border-window-edge! shadow-none ring-0! dark:bg-card'
              : 'shadow-xs',
            measures.group,
            isStackedOnPhones === true ? 'pr-4 md:pr-1' : undefined
          )}
        >
          <InputGroupAddon className="gap-1.5">
            <FieldLogos value={value} />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            id={inputID}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            inputMode="url"
            autoComplete="off"
            aria-invalid={hasError}
            aria-describedby={hasError === true ? errorID : undefined}
            className={measures.text}
          />
          <InputGroupAddon
            align="inline-end"
            className={cn(
              'h-full self-stretch py-0 pr-0 has-[>button]:mr-0',
              isStackedOnPhones === true ? 'hidden md:flex' : undefined
            )}
          >
            {button('shrink-0')}
          </InputGroupAddon>
        </InputGroup>
      </div>
      {isStackedOnPhones === true ? button('h-12 w-full md:hidden') : null}
    </div>
  );
};
