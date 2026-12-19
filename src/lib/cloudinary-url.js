/**
 * Parses CLOUDINARY_URL: cloudinary://<api_key>:<api_secret>@<cloud_name>
 * Shared by the server code, next.config.mjs and scripts (plain ESM, no aliases).
 * @returns {{ cloudName: string, apiKey: string, apiSecret: string } | null}
 */
export function readCloudinaryUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'cloudinary:' || !url.hostname || !url.username || !url.password) {
      return null;
    }
    return {
      cloudName: url.hostname,
      apiKey: decodeURIComponent(url.username),
      apiSecret: decodeURIComponent(url.password),
    };
  } catch {
    return null;
  }
}
