import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class UploadService {
  constructor(private readonly configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('cloudinary.cloud_name'),
      api_key: this.configService.get<string>('cloudinary.api_key'),
      api_secret: this.configService.get<string>('cloudinary.api_secret'),
    });
  }

  // ── Upload a single image buffer to Cloudinary ──
  async uploadImage(
    fileBuffer: Buffer,
    originalName: string,
    folder: string = 'hotels',
  ): Promise<{
    url: string;
    public_id: string;
    width: number;
    height: number;
    format: string;
    bytes: number;
  }> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          // Auto-optimize quality and format
          transformation: [
            { quality: 'auto', fetch_format: 'auto' },
          ],
          // Limit max dimensions — prevents huge uploads
          eager: [
            { width: 1920, height: 1080, crop: 'limit' },
          ],
        },
        (error, result) => {
          if (error || !result) {
            reject(new BadRequestException(error?.message || 'Upload failed'));
            return;
          }
          resolve({
            url: result.secure_url,
            public_id: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        },
		
		
      );
      uploadStream.end(fileBuffer);
    });
  }

  // ── Delete an image from Cloudinary ──
  async deleteImage(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId);
  }

  // ── Upload multiple images ──
  async uploadImages(
    files: Express.Multer.File[],
    folder: string = 'hotels',
  ): Promise<Array<{ url: string; public_id: string }>> {
    const results = await Promise.all(
      files.map(file => this.uploadImage(file.buffer, file.originalname, folder)),
    );
    return results.map(r => ({ url: r.url, public_id: r.public_id }));
  }
}
