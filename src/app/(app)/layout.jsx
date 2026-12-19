import { requireUser } from '@/server/auth';
import AppShell from '@/components/shell/AppShell';

// 🔐 Every route in the (app) group requires a signed-in, onboarded user.
// Pages call requireUser() too: layouts and pages render in parallel.
export default async function AppLayout({ children }) {
  const user = await requireUser();
  return <AppShell theme={user.theme}>{children}</AppShell>;
}
