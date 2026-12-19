import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { signUpload, userFolder } from '@/server/cloudinary';

// POST /api/uploads/signature
// Returns signed parameters so the browser can upload straight to Cloudinary,
// into the signed-in user's own folder.
export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    return NextResponse.json(signUpload({ folder: userFolder(session.user.id) }));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Uploads are not configured.' }, { status: 500 });
  }
}
