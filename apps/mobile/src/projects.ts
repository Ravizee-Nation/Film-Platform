import type { StudioProject } from '@film/domain';
import { useCallback, useSyncExternalStore } from 'react';

/** Where studio projects are kept. Injectable so screens can be tested without shared state. */
export interface ProjectsStore {
  get(): StudioProject[];
  set(projects: StudioProject[]): void;
  subscribe(listener: () => void): () => void;
}

/**
 * Projects live in memory: they last while the app is open and are gone when it is
 * closed. Nothing is written to the phone's storage or sent anywhere.
 */
export function createMemoryProjectsStore(initial: StudioProject[] = []): ProjectsStore {
  let projects = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => projects,
    set(next) {
      projects = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
export const sessionProjects = createMemoryProjectsStore();

export function useProjects(store: ProjectsStore) {
  const projects = useSyncExternalStore(store.subscribe, store.get, store.get);
  const change = useCallback(
    (next: (current: StudioProject[]) => StudioProject[]) => store.set(next(store.get())),
    [store],
  );
  return { projects, change };
}
