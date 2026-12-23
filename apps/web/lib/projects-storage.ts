import type { StudioProject } from '@film/domain';

/** Where studio projects are kept. Injectable so tests need no browser storage. */
export interface ProjectsStorage {
  read(): unknown;
  write(projects: StudioProject[]): void;
}

const KEY = 'studio-projects';

/** This browser only. Every call is guarded: the editor works without storage. */
export const browserProjectsStorage: ProjectsStorage = {
  read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(projects) {
    try {
      if (projects.length === 0) window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, JSON.stringify(projects));
    } catch {
      // The projects stay in memory for this visit.
    }
  },
};
