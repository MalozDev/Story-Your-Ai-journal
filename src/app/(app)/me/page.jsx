import { requireUser } from '@/server/auth';
import { toPublicUser } from '@/server/db/users';
import { getProgress } from '@/server/progress';
import { aiEnabled } from '@/server/engine/client';
import Settings from '@/components/me/Settings';

export const metadata = { title: 'Me' };

export default async function MePage() {
  const user = await requireUser();
  const progress = await getProgress(user);
  return <Settings user={toPublicUser(user)} progress={progress} aiOn={aiEnabled()} />;
}
