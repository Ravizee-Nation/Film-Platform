import type { NotificationsResponse } from '@film/contracts';
import {
  formatRelativeTime,
  groupNotifications,
  notificationFilters,
  notificationKindLabels,
  unreadNotificationCount,
  type NotificationFilterKey,
  type NotificationTarget,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { FilterNav } from './FilterNav';

export function targetHref(target: NotificationTarget): string | null {
  switch (target.kind) {
    case 'opportunity':
      return `/opportunities/${target.id}`;
    case 'conversation':
      return `/messages/${target.id}`;
    case 'person':
      return `/people/${target.id}`;
    case 'none':
      return null;
  }
}

/** Notifications, newest first, grouped by when they arrived. */
export function NotificationList({
  page,
  filter,
  now,
}: {
  page: NotificationsResponse;
  filter: NotificationFilterKey;
  now: Date;
}) {
  const groups = groupNotifications(page.notifications, filter, now);
  const unread = unreadNotificationCount(page.notifications);
  return (
    <div className="stack">
      <p className="banner" role="note">
        Demonstration notifications. {page.viewer.name} is fictional. Notifications are not switched
        on: nothing is sent to you, and these cannot be marked as read.
      </p>
      <div className="actions actions--between">
        <FilterNav
          label="Notification filters"
          basePath="/notifications"
          current={filter}
          filters={notificationFilters.map((item) => ({
            ...item,
            count: item.key === 'unread' ? unread : undefined,
          }))}
        />
        <Link href="/notifications/settings">Notification settings</Link>
      </div>
      {groups.length === 0 ? (
        <StateMessage
          title={filter === 'unread' ? 'Nothing unread' : 'No notifications yet'}
          body={
            filter === 'unread'
              ? 'You are up to date.'
              : 'You will be told here when an application changes, someone writes to you, or a new opportunity matches your interests.'
          }
        />
      ) : (
        groups.map((group) => (
          <section
            key={group.key}
            className="stack stack--tight"
            aria-labelledby={`n-${group.key}`}
          >
            <h2 id={`n-${group.key}`} className="day-label">
              {group.label}
            </h2>
            <ul className="rows">
              {group.notifications.map((notification) => {
                const href = targetHref(notification.target);
                return (
                  <li key={notification.id} className="card row" data-unread={!notification.read}>
                    <div className="row__head">
                      <span className="small">
                        {notificationKindLabels[notification.kind]}
                        {notification.read ? '' : ' · Unread'}
                      </span>
                      <span className="muted small">
                        {formatRelativeTime(notification.at, now)}
                      </span>
                    </div>
                    {href ? (
                      <Link className="row__title" href={href}>
                        {notification.title}
                      </Link>
                    ) : (
                      <strong>{notification.title}</strong>
                    )}
                    <p className="muted">{notification.body}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
