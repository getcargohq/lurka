import { InputGroup, InputGroupAddon, InputGroupInput } from '@cargo-ai/ui/primitives/input-group';
import { SearchIcon } from 'lucide-react';

type SearchFieldProps = {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
};

export const SearchField = ({ value, placeholder, onChange }: SearchFieldProps) => (
  <InputGroup className="w-60 max-sm:w-full">
    <InputGroupInput
      type="search"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
    <InputGroupAddon>
      <SearchIcon />
    </InputGroupAddon>
  </InputGroup>
);
