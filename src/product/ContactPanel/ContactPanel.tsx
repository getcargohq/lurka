'use client';

import { Sheet } from '@cargo-ai/ui/primitives/sheet';
import { useEffect } from 'react';
import { useAppStore } from '@/client/store';
import { OpenContactPanel } from './OpenContactPanel';

export const ContactPanel = () => {
  const openContactID = useAppStore((store) => store.openContactID);
  const closeContact = useAppStore((store) => store.closeContact);

  useEffect(() => closeContact, [closeContact]);

  return (
    <Sheet
      open={openContactID !== null}
      onOpenChange={(isOpen) => {
        if (isOpen === false) closeContact();
      }}
    >
      {openContactID !== null ? (
        <OpenContactPanel contactID={openContactID} onClose={closeContact} />
      ) : null}
    </Sheet>
  );
};
