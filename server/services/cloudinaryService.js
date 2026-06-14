import cloudinary from 'cloudinary';
import fs from 'fs';
import env from '../config/env.js';

cloudinary.v2.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
});

const uploadToCloudinary = async (filePath) => {
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
  }

  const result = await cloudinary.v2.uploader.upload(filePath, {
    folder: env.cloudinary.folder,
  });

  await fs.promises.unlink(filePath);
  return { url: result.secure_url, publicId: result.public_id };
};

export default { uploadToCloudinary };
