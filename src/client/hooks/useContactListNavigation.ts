import { use } from 'react';
import type { ContactListNavigation } from '@/types';
import { ContactListNavigationContext } from '../contexts';

export function useContactListNavigation(): ContactListNavigation {
  const navigation = use(ContactListNavigationContext);
  if (navigation === null) throw new Error('useContactListNavigation needs a ContactListView.');
  return navigation;
}
