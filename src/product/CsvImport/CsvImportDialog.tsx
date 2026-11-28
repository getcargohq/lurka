import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@cargo-ai/ui/primitives/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@cargo-ai/ui/primitives/field';
import { Input } from '@cargo-ai/ui/primitives/input';
import { useState } from 'react';
import { useRunAction } from '@/client/hooks';
import { readServerActionData } from '@/lib/serverActionResult';
import { importCsvFiles } from '@/server/actions/imports';

type CsvImportDialogProps = {
  onImported?: () => void;
};

const pluralize = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export const CsvImportDialog = ({ onImported }: CsvImportDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [organizationsFile, setOrganizationsFile] = useState<File | null>(null);
  const [contactsFile, setContactsFile] = useState<File | null>(null);
  const { runAction } = useRunAction();

  const runImport = async () => {
    setIsImporting(true);
    await runAction(async () => {
      const result = readServerActionData(
        await importCsvFiles({
          organizationsCsv: organizationsFile !== null ? await organizationsFile.text() : undefined,
          contactsCsv: contactsFile !== null ? await contactsFile.text() : undefined
        })
      );
      setIsOpen(false);
      if (onImported !== undefined) onImported();
      return `Added ${pluralize(result.addedOrganizationCount, 'organization')} and ${pluralize(result.addedContactCount, 'contact')}. They show up in your lists within a minute.`;
    });
    setIsImporting(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Import
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import from CSV</DialogTitle>
          <DialogDescription>
            Add a CSV of companies, a CSV of people, or both. Companies you already have are kept as
            they are.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="import-organizations">Organizations</FieldLabel>
            <Input
              id="import-organizations"
              type="file"
              accept=".csv,text/csv"
              onChange={(event) =>
                setOrganizationsFile(
                  event.target.files !== null ? event.target.files.item(0) : null
                )
              }
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="import-contacts">People</FieldLabel>
            <Input
              id="import-contacts"
              type="file"
              accept=".csv,text/csv"
              onChange={(event) =>
                setContactsFile(event.target.files !== null ? event.target.files.item(0) : null)
              }
            />
            <FieldDescription>
              People are added when their company is one of your organizations.
            </FieldDescription>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            disabled={isImporting === true || (organizationsFile === null && contactsFile === null)}
            onClick={runImport}
          >
            {isImporting === true ? 'Importing…' : 'Import'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
