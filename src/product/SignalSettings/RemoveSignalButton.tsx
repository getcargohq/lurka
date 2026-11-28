import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@cargo-ai/ui/primitives/alert-dialog';
import { Button } from '@cargo-ai/ui/primitives/button';
import type { Signal } from '@/types';

type RemoveSignalButtonProps = {
  signal: Signal;
  onRemove: () => void;
};

export const RemoveSignalButton = ({ signal, onRemove }: RemoveSignalButtonProps) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button variant="ghost" size="sm">
        Remove
      </Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Remove {signal.name}?</AlertDialogTitle>
        <AlertDialogDescription>
          Cargo stops looking for it and deletes its model. What it already found stays in Today and
          your lists.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep it</AlertDialogCancel>
        <AlertDialogAction variant="destructive" onClick={onRemove}>
          Remove
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
