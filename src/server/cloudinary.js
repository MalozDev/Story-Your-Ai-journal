import 'server-only';
import { v2 as cloudinary } from 'cloudinary';
import { readCloudinaryUrl } from '@/lib/cloudinary-url';

// Credentials come from CLOUDINARY_URL (cloudinary://<api_key>:<api_secret>@<cloud_name>),
// exactly as shown in the Cloudinary dashboard.
const config = readCloudinaryUrl(process.env.CLOUDINARY_URL);

if (config) {
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
}

export const UPLOAD_ROOT = 'mystory';

/** Folder that holds everything one user uploads. */
export const userFolder = (userId) => `${UPLOAD_ROOT}/users/${userId}`;

/**
 * Signs the parameters for a direct browser-to-Cloudinary upload, so files
 * never pass through our server and the API secret never reaches the browser.
 */
export function signUpload(params) {
  if (!config) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_URL in .env.local.');
  }

  const timestamp = Math.round(Date.now() / 1000);
  const toSign = { ...params, timestamp };
  const signature = cloudinary.utils.api_sign_request(toSign, config.apiSecret);

  return {
    ...toSign,
    signature,
    apiKey: config.apiKey,
    cloudName: config.cloudName,
  };
}

export { cloudinary };
