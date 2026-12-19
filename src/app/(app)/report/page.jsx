import { requireUser } from '@/server/auth';
import PageHeader from '@/components/shell/PageHeader';
import Conversation from '@/components/entry/Conversation';

export const metadata = { title: 'Report my day' };

export default async function ReportPage() {
  await requireUser();
  return (
    <>
      <PageHeader
        back={{ href: '/today', label: 'Today' }}
        eyebrow='Report my day'
        title='How was today?'
        intro='A short chat. Story turns it into today’s diary page, in your words.'
      />
      <Conversation mode='report' saveLabel='Write today’s page' />
    </>
  );
}
