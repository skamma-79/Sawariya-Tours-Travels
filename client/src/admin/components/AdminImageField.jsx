import { useState } from 'react';
import { Upload } from 'lucide-react';

export default function AdminImageField({
  id,
  label,
  value = '',
  onChange,
  uploadConfig,
  placeholder = '/images/home/... or https://...'
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const cloudName = uploadConfig?.cloudName || import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
  const uploadPreset = uploadConfig?.uploadPreset || import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';
  const canUpload = Boolean(cloudName && uploadPreset);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !canUpload) return;
    setUploading(true);
    setUploadErr('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData
      });
      const json = await res.json();
      if (!res.ok || !json.secure_url) {
        throw new Error(json?.error?.message || 'Cloudinary upload failed');
      }
      setPreviewFailed(false);
      onChange(json.secure_url);
    } catch (err) {
      setUploadErr(err?.message || 'Image upload failed');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="form-group admin-image-field">
      <label className="label" htmlFor={id}>{label}</label>
      <div className="admin-image-row">
        <input
          id={id}
          type="text"
          className="input"
          style={{ flex: '1 1 200px' }}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setPreviewFailed(false);
            onChange(e.target.value);
          }}
        />
        {value && !previewFailed && (
          <img
            src={value}
            alt="Preview"
            width={72}
            height={54}
            className="admin-image-preview"
            onError={() => setPreviewFailed(true)}
          />
        )}
      </div>
      <div className="admin-image-row">
        {canUpload ? (
          <label className="btn btn-outline" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }}>
            <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload to Cloudinary'}
            <input
              type="file"
              accept="image/*"
              hidden
              disabled={uploading}
              onChange={handleFileChange}
            />
          </label>
        ) : (
          <small className="muted" style={{ fontSize: '0.75rem' }}>
            Enter a static `/images/...` path or external image URL (HTTPS / Cloudinary).
          </small>
        )}
        {uploadErr && <small style={{ color: '#991b1b' }}>{uploadErr}</small>}
      </div>
    </div>
  );
}
