// Uploads everything in public/media to Cloudinary under mystory/static/,
// keeping the same paths, so lib/media.js can serve it from Cloudinary.
//
//   npm run media:upload        (reads CLOUDINARY_URL from .env.local)

import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { readCloudinaryUrl } from '../src/lib/cloudinary-url.js';

const ROOT = path.resolve('public/media');
const FOLDER = 'mystory/static';

const config = readCloudinaryUrl(process.env.CLOUDINARY_URL);
if (!config) {
  console.error('Set CLOUDINARY_URL in .env.local');
  process.exit(1);
}
cloudinary.config({
  cloud_name: config.cloudName,
  api_key: config.apiKey,
  api_secret: config.apiSecret,
  secure: true,
});

const files = (await readdir(ROOT, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name));

for (const file of files) {
  const relative = path.relative(ROOT, file).split(path.sep).join('/');
  const publicId = `${FOLDER}/${relative.replace(/\.[^.]+$/, '')}`;
  // Cloudinary stores audio as the "video" resource type
  const resourceType = /\.(mp4|mov|webm|mp3|wav|m4a)$/i.test(file) ? 'video' : 'image';

  const result = await cloudinary.uploader.upload(file, {
    public_id: publicId,
    resource_type: resourceType,
    overwrite: true,
  });
  console.log(`✓ ${relative} → ${result.secure_url}`);
}

console.log('\nDone. The app serves these from Cloudinary automatically when CLOUDINARY_URL is set.');
