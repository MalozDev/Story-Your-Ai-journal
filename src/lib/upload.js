// Browser-side upload straight to Cloudinary, using parameters signed by our API.

export async function uploadToCloudinary(file) {
  const signRes = await fetch('/api/uploads/signature', { method: 'POST' });
  if (!signRes.ok) throw new Error('Could not start the upload.');
  const { apiKey, cloudName, signature, timestamp, folder } = await signRes.json();

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);

  // `auto` lets Cloudinary accept both images and videos
  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: 'POST',
    body: form,
  });
  const result = await uploadRes.json();
  if (!uploadRes.ok) throw new Error(result?.error?.message || 'Upload failed.');

  return {
    publicId: result.public_id,
    url: result.secure_url,
    resourceType: result.resource_type,
    width: result.width,
    height: result.height,
  };
}
