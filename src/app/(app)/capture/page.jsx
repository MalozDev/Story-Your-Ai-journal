import { requireUser } from '@/server/auth';
import PageHeader from '@/components/shell/PageHeader';
import CaptureView from '@/components/entry/CaptureView';

export const metadata = { title: 'Capture a moment' };

export default async function CapturePage({ searchParams }) {
  await requireUser();
  const { year } = await searchParams;
  const defaultYear = Number(year) || undefined;

  return (
    <>
      <PageHeader
        eyebrow='Capture'
        title='Keep a moment'
        intro='Something from today, or from long ago. Write it, say it, or add a photo.'
      />
      <CaptureView defaultYear={defaultYear} />
    </>
  );
}
