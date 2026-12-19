import { redirect } from 'next/navigation';

// Unknown routes go back to the landing page, as in the original app
export default function NotFound() {
  redirect('/');
}
