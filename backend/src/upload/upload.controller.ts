import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  ForbiddenException,
  Delete,
  Body,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UploadService } from './upload.service';
import { HotelsService } from '../hotels/hotels.service';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

const IMAGE_FILTER = (req: any, file: Express.Multer.File, cb: Function) => {
  if (!file.mimetype.match(/^image\/(jpeg|jpg|png|webp|heic)$/)) {
    cb(new BadRequestException('Only JPEG, PNG, WebP and HEIC images are allowed'), false);
    return;
  }
  cb(null, true);
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB per file

@Controller('upload')
@UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
@Roles(UserRole.HOTEL)
export class UploadController {
  constructor(
    private readonly uploadService: UploadService,
    private readonly hotelsService: HotelsService,
  ) {}

  // ── Upload single image ──
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: IMAGE_FILTER,
    }),
  )
  async uploadSingle(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    const result = await this.uploadService.uploadImage(
      file.buffer,
      file.originalname,
      'hotels',
    );
    return {
      url: result.url,
      public_id: result.public_id,
      width: result.width,
      height: result.height,
      size_kb: Math.round(result.bytes / 1024),
    };
  }

  // ── Upload multiple images (max 10 at once) ──
  @Post('images')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: IMAGE_FILTER,
    }),
  )
  async uploadMultiple(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) throw new BadRequestException('No files uploaded');
    const results = await this.uploadService.uploadImages(files, 'hotels');
    return { uploaded: results.length, files: results };
  }

  // ── Delete image by public_id ──
  @Delete('image')
  async deleteImage(
    @CurrentUser() user: any,
    @Body('public_id') publicId: string,
  ) {
    if (!publicId) throw new BadRequestException('public_id required');
    if (user.role !== UserRole.ADMIN) {
      let hotel: any;
      try {
        hotel = await this.hotelsService.findByUserId(user.id);
      } catch (err) {
        throw new ForbiddenException('You must have an active hotel listing to delete images');
      }

      if (!hotel) {
        throw new ForbiddenException('You must have an active hotel listing to delete images');
      }

      const isInCover = typeof hotel.cover_image_url === 'string' && hotel.cover_image_url.includes(publicId);
      let isInImages = false;
      if (Array.isArray(hotel.images)) {
        isInImages = hotel.images.some((img: string) => typeof img === 'string' && img.includes(publicId));
      } else if (typeof hotel.images === 'string') {
        isInImages = hotel.images.includes(publicId);
      }

      if (!isInCover && !isInImages) {
        throw new ForbiddenException('You can only delete images belonging to your hotel listing');
      }
    }
    await this.uploadService.deleteImage(publicId);
    return { message: 'Image deleted' };
  }
}
