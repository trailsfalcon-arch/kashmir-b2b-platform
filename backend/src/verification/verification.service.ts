import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VerificationDocument } from './entities/verification-document.entity';
import { User } from '../users/entities/user.entity';
import { VerificationStatus, DocumentType, UserRole } from '../common/enums';
import { ReviewDocumentDto, ReviewVerificationDto } from './dto';
import { unlink } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerificationDocument)
    private readonly docRepository: Repository<VerificationDocument>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  getRequiredDocuments(role: UserRole): DocumentType[] {
    if (role === UserRole.HOTEL) {
      return [
        DocumentType.HOTEL_REGISTRATION,
        DocumentType.GST_CERTIFICATE,
        DocumentType.HOTEL_PHOTO_GPS,
        DocumentType.UTILITY_BILL,
        DocumentType.PAN_CARD,
      ];
    }
    if (role === UserRole.AGENT) {
      return [
        DocumentType.GST_CERTIFICATE,
        DocumentType.TRADE_LICENSE,
        DocumentType.OFFICE_PHOTO_GPS,
        DocumentType.PAN_CARD,
      ];
    }
    return [];
  }

  async getDocumentById(id: string): Promise<VerificationDocument | null> {
    return this.docRepository.findOne({ where: { id } });
  }

  async saveDocument(
    userId: string,
    documentType: DocumentType,
    file: Express.Multer.File,
    gpsLatitude?: number,
    gpsLongitude?: number,
  ): Promise<VerificationDocument> {
    const existing = await this.docRepository.findOne({
      where: { user_id: userId, document_type: documentType },
    });

    const webPath = `uploads/verifications/${file.filename}`;

    if (existing) {
      const previousPath = existing.file_path;
      existing.original_filename = file.originalname;
      existing.stored_filename = file.filename;
      existing.file_path = webPath;
      existing.mime_type = file.mimetype;
      existing.file_size = file.size;
      existing.gps_latitude = gpsLatitude ?? null as any;
      existing.gps_longitude = gpsLongitude ?? null as any;
      existing.is_approved = false;
      existing.admin_notes = null as any;
      const saved = await this.docRepository.save(existing);
      if (previousPath && previousPath !== webPath) {
        await unlink(join(process.cwd(), previousPath)).catch(() => undefined);
      }
      return saved;
    }

    const doc = this.docRepository.create({
      user_id: userId,
      document_type: documentType,
      original_filename: file.originalname,
      stored_filename: file.filename,
      file_path: webPath,
      mime_type: file.mimetype,
      file_size: file.size,
      gps_latitude: gpsLatitude,
      gps_longitude: gpsLongitude,
    });

    return this.docRepository.save(doc);
  }

  async getUserDocuments(userId: string): Promise<VerificationDocument[]> {
    return this.docRepository.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
    });
  }

  async getVerificationStatus(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const documents = await this.getUserDocuments(userId);
    const required = this.getRequiredDocuments(user.role);

    const uploaded = documents.map((d) => d.document_type);
    const missing = required.filter((r) => !uploaded.includes(r));
    const allUploaded = missing.length === 0;

    return {
      verification_status: user.verification_status,
      verification_notes: user.verification_notes,
      role: user.role,
      required_documents: required,
      uploaded_documents: documents.map((d) => ({
        id: d.id,
        type: d.document_type,
        filename: d.original_filename,
        is_approved: d.is_approved,
        admin_notes: d.admin_notes,
        uploaded_at: d.created_at,
      })),
      missing_documents: missing,
      all_documents_uploaded: allUploaded,
      can_submit_for_review: allUploaded && user.verification_status !== VerificationStatus.PENDING,
    };
  }

  async submitForReview(userId: string): Promise<{ message: string }> {
    const status = await this.getVerificationStatus(userId);

    if (!status.all_documents_uploaded) {
      throw new BadRequestException(
        `Missing documents: ${status.missing_documents.join(', ')}`,
      );
    }

    if (status.verification_status === VerificationStatus.PENDING) {
      throw new BadRequestException('Already submitted for review');
    }

    if (status.verification_status === VerificationStatus.APPROVED) {
      throw new BadRequestException('Already verified');
    }

    await this.userRepository.update(userId, {
      verification_status: VerificationStatus.PENDING,
    });

    return { message: 'Documents submitted for review. You will be notified once verified.' };
  }

  async getPendingVerifications(): Promise<User[]> {
    return this.userRepository.find({
      where: { verification_status: VerificationStatus.PENDING },
      order: { created_at: 'ASC' },
    });
  }

  async reviewDocument(
    documentId: string,
    reviewDto: ReviewDocumentDto,
  ): Promise<VerificationDocument> {
    const doc = await this.docRepository.findOne({
      where: { id: documentId },
    });
    if (!doc) throw new NotFoundException('Document not found');

    doc.is_approved = reviewDto.is_approved;
    doc.admin_notes = reviewDto.admin_notes || (null as any);
    return this.docRepository.save(doc);
  }

  async reviewVerification(
    userId: string,
    reviewDto: ReviewVerificationDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    user.verification_status = reviewDto.status;
    user.verification_notes = reviewDto.notes || (null as any);

    if (reviewDto.status === VerificationStatus.APPROVED) {
      user.is_verified = true;
      user.verified_at = new Date();
    } else if (reviewDto.status === VerificationStatus.REJECTED) {
      user.is_verified = false;
      user.verified_at = null as any;
    }

    await this.userRepository.save(user);

    return {
      message: `User verification ${reviewDto.status}`,
    };
  }
}
