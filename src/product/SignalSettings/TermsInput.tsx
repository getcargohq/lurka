import { Badge } from '@cargo-ai/ui/primitives/badge';
import { Button } from '@cargo-ai/ui/primitives/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@cargo-ai/ui/primitives/input-group';
import { XIcon } from 'lucide-react';
import { type KeyboardEvent, useState } from 'react';

type TermsInputProps = {
  id: string;
  terms: string[];
  placeholder: string;
  onChange: (terms: string[]) => void;
};

/** A short list of words or titles, added one at a time. */
export const TermsInput = ({ id, terms, placeholder, onChange }: TermsInputProps) => {
  const [draft, setDraft] = useState('');

  const addDraft = () => {
    const term = draft.trim();
    setDraft('');
    if (term === '' || terms.includes(term) === true) return;
    onChange([...terms, term]);
  };

  const addOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    addDraft();
  };

  return (
    <div className="space-y-2">
      {terms.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {terms.map((term) => (
            <Badge key={term} variant="muted" className="pr-1">
              {term}
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${term}`}
                className="size-4"
                onClick={() => onChange(terms.filter((candidate) => candidate !== term))}
              >
                <XIcon />
              </Button>
            </Badge>
          ))}
        </div>
      ) : null}
      <InputGroup>
        <InputGroupInput
          id={id}
          value={draft}
          placeholder={placeholder}
          maxLength={80}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={addOnEnter}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="xs" disabled={draft.trim() === ''} onClick={addDraft}>
            Add
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
};
