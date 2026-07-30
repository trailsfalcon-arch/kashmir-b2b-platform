import api from './client';

// ── Upload a single image file
// Returns { url, public_id, width, height, size_kb }
export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// ── Upload multiple image files (max 10)
// Returns { uploaded, files: [{ url, public_id }] }
export const uploadImages = (files) => {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));
  return api.post('/upload/images', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// ── Delete an image by its Cloudinary public_id
export const deleteImage = (publicId) =>
  api.delete('/upload/image', { data: { public_id: publicId } });
