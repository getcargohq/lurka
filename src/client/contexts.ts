import { createContext } from 'react';

import type { ContactListNavigation, SettingsEditor } from '@/types';

export const SettingsEditorContext = createContext<SettingsEditor | null>(null);

export const ContactListNavigationContext = createContext<ContactListNavigation | null>(null);
