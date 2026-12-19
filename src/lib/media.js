// URLs for the app's own static media (landing page images, video, audio).
//
// When CLOUDINARY_URL is set, next.config.mjs exposes its cloud name as
// NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and files are served from Cloudinary (upload
// them once with `npm run media:upload`). Otherwise they are served from
// /public/media, so the app also works without Cloudinary.

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
export const STATIC_MEDIA_FOLDER = 'mystory/static';

/**
 * @param {string} path  path under /public/media, e.g. 'images/one.jpg'
 * @param {'image'|'video'} type  Cloudinary resource type (audio is 'video')
 */
export function mediaUrl(path, type = 'image') {
  if (!CLOUD_NAME) return `/media/${path}`;
  const publicId = `${STATIC_MEDIA_FOLDER}/${path.replace(/\.[^.]+$/, '')}`;
  const base = `https://res.cloudinary.com/${CLOUD_NAME}/${type}/upload`;
  // Images: let Cloudinary pick the best format and quality for each browser.
  // Video/audio: keep the extension, which selects the delivered format.
  if (type === 'image') return `${base}/f_auto,q_auto/${publicId}`;
  return `${base}/q_auto/${publicId}.${path.split('.').pop()}`;
}
