import { Field, FieldContent, FieldDescription, FieldLabel } from '@cargo-ai/ui/primitives/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText
} from '@cargo-ai/ui/primitives/input-group';

type NumberFieldProps = {
  id: string;
  label: string;
  description?: string;
  value: number;
  minimum?: number;
  maximum?: number;
  unit?: string;
  onChange: (value: number) => void;
};

export const NumberField = ({
  id,
  label,
  description,
  value,
  minimum = -10,
  maximum = 10,
  unit = 'pts',
  onChange
}: NumberFieldProps) => (
  <Field orientation="horizontal">
    <FieldContent>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {description !== undefined ? <FieldDescription>{description}</FieldDescription> : null}
    </FieldContent>
    <InputGroup className="w-28 shrink-0">
      <InputGroupInput
        id={id}
        type="number"
        inputMode="numeric"
        step={1}
        min={minimum}
        max={maximum}
        className="tabular-nums"
        value={Number.isNaN(value) === true ? '' : value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupText>{unit}</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  </Field>
);
