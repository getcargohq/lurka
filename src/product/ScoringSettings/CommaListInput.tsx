import { Input } from '@cargo-ai/ui/primitives/input';
import { useState } from 'react';

type CommaListInputProps = {
  label: string;
  placeholder: string;
  values: string[];
  onChange: (values: string[]) => void;
};

function splitCommaList(text: string): string[] {
  return [
    ...new Set(
      text
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
    )
  ];
}

export const CommaListInput = ({ label, placeholder, values, onChange }: CommaListInputProps) => {
  const [text, setText] = useState(values.join(', '));

  return (
    <Input
      aria-label={label}
      placeholder={placeholder}
      value={text}
      maxLength={600}
      onChange={(event) => {
        setText(event.target.value);
        onChange(splitCommaList(event.target.value));
      }}
    />
  );
};
