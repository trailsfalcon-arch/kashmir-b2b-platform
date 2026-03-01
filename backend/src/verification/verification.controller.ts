import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuid } from 'uuid';
import { VerificationService } from './verification.service';
import { UploadDocumentDto, ReviewDocumentDto, ReviewVerificationDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

// File upload config
const uploadConfig = {
  storage: diskStorage({
    destination: './uploads/verifications',
    filename: (req, file, callback) => {
      const uniqueName = `${uuid()}${extname(file.originalname)}`;
      callback(null, uniqueName);
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (req: any, file: any, callback: any) => {
    const allowed = /\.(jpg|jpeg|png|pdf|webp)$/i;
    if (!allowed.test(extname(file.originalname))) {
      return callback(
        new BadRequestException('Only JPG, PNG, PDF, and WebP files are allowed'),
        false,
      );
    }
    callback(null, true);
  },
};

@Controller('verification')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  // ── User: Get required documents for their role ──
  @Get('requirements')
  @UseGuards(JwtAuthGuard)
  getRequirements(@CurrentUser() user: any) {
    const required = this.verificationService.getRequiredDocuments(user.role);
    return {
      role: user.role,
      required_documents: required,
    };
  }

  // ── User: Get their verification status ──
  @Get('status')
  @UseGuards(JwtAuthGuard)
  getStatus(@CurrentUser() user: any) {
    return this.verificationService.getVerificationStatus(user.id);
  }

  // ── User: Upload a document ──
  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', uploadConfig))
  async uploadDocument(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadDocumentDto,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    return this.verificationService.saveDocument(
      user.id,
      uploadDto.document_type,
      file,
      uploadDto.gps_latitude,
      uploadDto.gps_longitude,
    );
  }

  // ── User: Submit all documents for review ──
  @Post('submit')
  @UseGuards(JwtAuthGuard)
  submitForReview(@CurrentUser() user: any) {
    return this.verificationService.submitForReview(user.id);
  }

  // ── Admin: Get all pending verifications ──
  @Get('admin/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getPending() {
    return this.verificationService.getPendingVerifications();
  }

  // ── Admin: View user's documents ──
  @Get('admin/user/:userId/documents')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getUserDocuments(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.verificationService.getVerificationStatus(userId);
  }

  // ── Admin: Review individual document ──
  @Patch('admin/document/:documentId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  reviewDocument(
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() reviewDto: ReviewDocumentDto,
  ) {
    return this.verificationService.reviewDocument(documentId, reviewDto);
  }

  // ── Admin: Final verification decision ──
  @Patch('admin/user/:userId/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  reviewVerification(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() reviewDto: ReviewVerificationDto,
  ) {
    return this.verificationService.reviewVerification(userId, reviewDto);
  }
}
