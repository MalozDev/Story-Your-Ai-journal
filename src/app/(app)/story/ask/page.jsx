import { requireUser } from '@/server/auth';
import PageHeader from '@/components/shell/PageHeader';
import AskStory from '@/components/story/AskStory';

export const metadata = { title: 'Ask my story' };

export default async function AskPage() {
  await requireUser();
  return (
    <>
      <PageHeader
        back={{ href: '/story', label: 'My story' }}
        eyebrow='Ask my story'
        title='What do you want to remember?'
        intro='Ask anything about your past. Story answers only from what you’ve written.'
      />
      <AskStory />
    </>
  );
}
