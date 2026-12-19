import { requireUser } from '@/server/auth';
import { getTodayQuestions } from '@/server/engine/questions';
import { getProgress } from '@/server/progress';
import { greeting, hourIn } from '@/lib/dates';
import TodayView from '@/components/today/TodayView';

export const metadata = { title: 'Today' };

export default async function TodayPage() {
  const user = await requireUser();
  const [questions, progress] = await Promise.all([getTodayQuestions(user), getProgress(user)]);
  const hour = hourIn(user.timezone);

  return (
    <TodayView
      name={user.name}
      dateLabel={new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', timeZone: user.timezone })}
      greeting={greeting(hour)}
      evening={hour >= 17 || hour < 4}
      morning={hour >= 4 && hour < 11}
      questions={questions.items}
      progress={progress}
    />
  );
}
