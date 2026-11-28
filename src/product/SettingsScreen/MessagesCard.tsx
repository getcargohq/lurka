import { Button } from '@cargo-ai/ui/primitives/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@cargo-ai/ui/primitives/field';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { Textarea } from '@cargo-ai/ui/primitives/textarea';
import { useState } from 'react';
import { countCharactersLeft, describeCharactersLeft } from '@/lib/format';
import { sellerDescriptionLimit } from '@/lib/settingsRules';
import { SectionCard } from '@/product/SectionCard';
import type { Settings, SettingsUpdate } from '@/types';

type MessagesCardProps = {
  settings: Settings;
  onSave: (update: SettingsUpdate) => Promise<void>;
};

/** What the seller sells, which suggested messages may claim. Saved with its button, as in Olna. */
export const MessagesCard = ({ settings, onSave }: MessagesCardProps) => {
  const [sellerDescription, setSellerDescription] = useState(settings.sellerDescription);
  const [isSaving, setIsSaving] = useState(false);
  const hasChanged = sellerDescription.trim() !== settings.sellerDescription;
  const charactersLeft = countCharactersLeft(sellerDescription, sellerDescriptionLimit);
  const isTooLong = charactersLeft < 0;

  const save = async () => {
    setIsSaving(true);
    try {
      await onSave({ sellerDescription: sellerDescription.trim() });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard title="Suggested messages">
      <Field>
        <FieldLabel htmlFor="seller-description">What you sell</FieldLabel>
        <Textarea
          id="seller-description"
          value={sellerDescription}
          aria-invalid={isTooLong}
          rows={3}
          placeholder="For example: a scheduling tool that helps clinics fill last-minute cancellations."
          onChange={(event) => setSellerDescription(event.target.value)}
        />
        {isTooLong === true ? (
          <FieldError>{describeCharactersLeft(charactersLeft)}</FieldError>
        ) : (
          <FieldDescription>{describeCharactersLeft(charactersLeft)}</FieldDescription>
        )}
        <FieldDescription>
          Suggested messages only say what this supports. Leave it empty and they make no claims
          about your product.
        </FieldDescription>
      </Field>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          disabled={hasChanged === false || isTooLong === true || isSaving === true}
          onClick={() => void save()}
        >
          {isSaving === true ? <Spinner /> : null}
          Save
        </Button>
      </div>
    </SectionCard>
  );
};
