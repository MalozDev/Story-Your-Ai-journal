import { readCloudinaryUrl } from './src/lib/cloudinary-url.js';

// The cloud name is the only public part of CLOUDINARY_URL; expose just that to
// the browser so static media URLs can point at Cloudinary.
const cloudName = readCloudinaryUrl(process.env.CLOUDINARY_URL)?.cloudName ?? '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: cloudName,
  },
};

export default nextConfig;
