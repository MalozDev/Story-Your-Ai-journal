'use client';

import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { uploadToCloudinary } from '@/lib/upload';
import styles from './PhotoPicker.module.css';

const MAX_BYTES = 20 * 1024 * 1024;

/** Add photos to an entry; each is uploaded straight to Cloudinary. */
export default function PhotoPicker({ photos, onChange, onBusyChange, max = 6 }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (event) => {
    const files = [...(event.target.files ?? [])].slice(0, max - photos.length);
    event.target.value = '';
    if (!files.length) return;
    if (files.some((f) => f.size > MAX_BYTES)) {
      setError('Photos must be under 20 MB.');
      return;
    }

    setBusy(true);
    onBusyChange?.(true);
    setError('');
    try {
      const uploaded = [];
      for (const file of files) {
        const { publicId, url } = await uploadToCloudinary(file);
        uploaded.push({ publicId, url });
      }
      onChange([...photos, ...uploaded]);
    } catch (e) {
      setError(e.message || 'Upload failed.');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  };

  return (
    <div className={styles.picker}>
      {photos.map((photo) => (
        <figure key={photo.publicId} className={styles.thumb}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already optimizes */}
          <img src={photo.url} alt='' />
          <button
            type='button'
            aria-label='Remove photo'
            onClick={() => onChange(photos.filter((p) => p.publicId !== photo.publicId))}
          >
            <X size={14} aria-hidden />
          </button>
        </figure>
      ))}
      {photos.length < max && (
        <button type='button' className={styles.add} onClick={() => inputRef.current?.click()} disabled={busy}>
          <ImagePlus size={18} aria-hidden />
          <span>{busy ? 'Uploading…' : 'Photo'}</span>
        </button>
      )}
      <input ref={inputRef} type='file' accept='image/*' multiple hidden onChange={add} />
      {error && <p className='error-text'>{error}</p>}
    </div>
  );
}
