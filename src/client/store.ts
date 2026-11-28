import { create } from 'zustand';

import type { Organization, Page, PendingSave } from '@/types';

type AppStore = {
  openContactID: string | null;
  openContact: (contactID: string) => void;
  closeContact: () => void;
  shownOrganizationPages: Record<string, Page<Organization>>;
  rememberOrganizationPage: (path: string, page: Page<Organization>) => void;
  pendingSaves: Record<string, PendingSave>;
  rememberPendingSave: (organization: Organization, expiresAt: number) => void;
  forgetPendingSave: (organizationID: string) => void;
};

export const useAppStore = create<AppStore>((set) => ({
  openContactID: null,
  openContact: (contactID) => set({ openContactID: contactID }),
  closeContact: () => set({ openContactID: null }),
  shownOrganizationPages: {},
  rememberOrganizationPage: (path, page) =>
    set((store) =>
      store.shownOrganizationPages[path] === page
        ? store
        : { shownOrganizationPages: { ...store.shownOrganizationPages, [path]: page } }
    ),
  pendingSaves: {},
  rememberPendingSave: (organization, expiresAt) =>
    set((store) => ({
      pendingSaves: {
        ...store.pendingSaves,
        [organization.organizationID]: { organization, expiresAt }
      }
    })),
  forgetPendingSave: (organizationID) =>
    set((store) => {
      const { [organizationID]: forgotten, ...pendingSaves } = store.pendingSaves;
      return forgotten !== undefined ? { pendingSaves } : store;
    })
}));
