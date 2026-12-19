import 'server-only';
import webpush from 'web-push';
import { deletePushSubscriptionByEndpoint, listPushSubscriptions } from '@/server/db/push';

let configured = false;

/** Push works once VAPID keys are set (see .env.example). */
export function pushEnabled() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function configure() {
  if (configured) return;
  // The subject tells push services who to contact about this sender: a mailto: or https: URL.
  const subject = process.env.VAPID_SUBJECT || 'https://github.com/MalozDev/Story-Your-Ai-journal';
  webpush.setVapidDetails(subject, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  configured = true;
}

/**
 * Sends one notification to every device of a user.
 * payload: { title, body, url, tag }. Returns how many devices received it.
 * Subscriptions the push service reports as gone (404/410) are removed.
 */
export async function notifyUser(userId, payload) {
  if (!pushEnabled()) return 0;
  configure();

  const subs = await listPushSubscriptions(userId);
  const body = JSON.stringify(payload);
  let delivered = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, body, { TTL: 60 * 60 * 6, urgency: 'normal' });
        delivered += 1;
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await deletePushSubscriptionByEndpoint(sub.endpoint);
        } else {
          console.error('Push failed', error.statusCode ?? '', error.body ?? error.message);
        }
      }
    }),
  );
  return delivered;
}
