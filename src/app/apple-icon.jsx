import { GET } from './icons/[variant]/route';

// iOS home-screen icon (180px) reusing the app icon drawing at 192px; iOS scales it.
export const size = { width: 192, height: 192 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return GET(null, { params: Promise.resolve({ variant: '192' }) });
}
