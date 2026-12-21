import {
  createApiClient,
  fetchSampleConversation,
  fetchSampleInbox,
  fetchSampleNotifications,
  type SampleConversationResult,
  type SampleInboxResult,
  type SampleNotificationsResult,
} from '@film/contracts';
import type { NotificationTarget } from '@film/domain';
import type { Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { apiBaseUrl } from './api';

export type InboxLoader = () => Promise<SampleInboxResult>;
export type ConversationLoader = (id: string) => Promise<SampleConversationResult>;
export type NotificationsLoader = () => Promise<SampleNotificationsResult>;

const client = () => createApiClient(apiBaseUrl());
export const loadInbox: InboxLoader = () => fetchSampleInbox(client());
export const loadConversation: ConversationLoader = (id) => fetchSampleConversation(client(), id);
export const loadNotifications: NotificationsLoader = () => fetchSampleNotifications(client());

export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'not_found' }
  | { status: 'unavailable' };

/** Runs a loader that never throws, and exposes a retry. */
export function useLoaded<T extends { ok: true }>(
  load: () => Promise<T | { ok: false; reason: 'not_found' | 'unavailable' }>,
) {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading' });
  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await load();
    setState(result.ok ? { status: 'ready', value: result } : { status: result.reason });
  }, [load]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { state, reload };
}

/** The screen a notification opens, or null when it is informational only. */
export function targetRoute(target: NotificationTarget): Href | null {
  switch (target.kind) {
    case 'opportunity':
      return { pathname: '/opportunity/[id]', params: { id: target.id } };
    case 'conversation':
      return { pathname: '/messages/[id]', params: { id: target.id } };
    case 'person':
      return { pathname: '/people/[id]', params: { id: target.id } };
    case 'none':
      return null;
  }
}
