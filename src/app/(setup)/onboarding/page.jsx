import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import AppShell from '@/components/shell/AppShell';
import Onboarding from '@/components/onboarding/Onboarding';

export const metadata = { title: 'Welcome' };

export default async function OnboardingPage() {
  const user = await requireUser({ allowOnboarding: true });
  if (user.onboarded) redirect('/today');
  return (
    <AppShell theme={user.theme} hideNav>
      <Onboarding name={user.name} />
    </AppShell>
  );
}
