#!/bin/bash

# ============================================================
# KASHMIR B2B PLATFORM — WEEK 2 SETUP
# Verification + Hotels + Room Types + Inventory
# Run from inside backend/ folder
# ============================================================

echo ""
echo "============================================"
echo "  Week 2: Verification + Hotels + Inventory"
echo "============================================"
echo ""

# Check we're in the right folder
if [ ! -f "package.json" ]; then
    echo "❌ Run this from inside backend/ folder"
    echo "   cd kashmir-b2b-platform/backend"
    echo "   bash week2-setup.sh"
    exit 1
fi

# ── STEP 1: Create Upload Directory ──
echo "📁 Creating uploads directory..."
mkdir -p uploads/verifications
mkdir -p uploads/hotels

echo "✅ Upload directories created"

# ── STEP 2: Add Verification Status Enum ──
echo ""
echo "🔢 Creating verification status enum..."

cat > src/common/enums/verification-status.enum.ts << 'EOF'
export enum VerificationStatus {
  NOT_SUBMITTED = 'not_submitted',
  PENDING = 'pending',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}
EOF

cat > src/common/enums/document-type.enum.ts << 'EOF'
export enum DocumentType {
  // Hotel Documents
  HOTEL_REGISTRATION = 'hotel_registration',
  GST_CERTIFICATE = 'gst_certificate',
  HOTEL_PHOTO_GPS = 'hotel_photo_gps',
  UTILITY_BILL = 'utility_bill',
  PAN_CARD = 'pan_card',

  // Agent Documents
  TRADE_LICENSE = 'trade_license',
  OFFICE_PHOTO_GPS = 'office_photo_gps',
  IATA_CERTIFICATE = 'iata_certificate',

  // Common
  OTHER = 'other',
}
EOF

# Update barrel export
cat > src/common/enums/index.ts << 'EOF'
export { UserRole } from './user-role.enum';
export { BookingStatus } from './booking-status.enum';
export { PaymentStatus } from './payment-status.enum';
export { HotelStatus } from './hotel-status.enum';
export { MealPlan } from './meal-plan.enum';
export { VerificationStatus } from './verification-status.enum';
export { DocumentType } from './document-type.enum';
EOF

echo "✅ Enums created"

# ── STEP 3: Update User Entity ──
echo ""
echo "👤 Updating User entity with verification fields..."

cat > src/users/entities/user.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { UserRole, VerificationStatus } from '../../common/enums';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'text', select: false })
  password_hash: string;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  @Column({ type: 'varchar', length: 255, nullable: true })
  company_name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gst_number: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state: string;

  @Column({ type: 'boolean', default: false })
  is_verified: boolean;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  // ── Verification Fields ──
  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.NOT_SUBMITTED,
  })
  verification_status: VerificationStatus;

  @Column({ type: 'text', nullable: true })
  verification_notes: string; // Admin can leave notes on why rejected

  @Column({ type: 'timestamptz', nullable: true })
  verified_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  last_login_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  // ── Relations (activated as modules are built) ──

  // @OneToOne(() => Hotel, (hotel) => hotel.user)
  // hotel: Hotel;

  // @OneToMany(() => Booking, (booking) => booking.agent)
  // bookings: Booking[];
}
EOF

echo "✅ User entity updated"

# ── STEP 4: Create Verification Module ──
echo ""
echo "📋 Creating Verification module..."

mkdir -p src/verification/entities
mkdir -p src/verification/dto

# Verification Document Entity
cat > src/verification/entities/verification-document.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { DocumentType } from '../../common/enums';

@Entity('verification_documents')
export class VerificationDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'enum', enum: DocumentType })
  document_type: DocumentType;

  @Column({ type: 'varchar', length: 255 })
  original_filename: string;

  @Column({ type: 'varchar', length: 255 })
  stored_filename: string;

  @Column({ type: 'varchar', length: 500 })
  file_path: string;

  @Column({ type: 'varchar', length: 50 })
  mime_type: string;

  @Column({ type: 'int' })
  file_size: number; // bytes

  // GPS metadata from photo (if available)
  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  gps_latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  gps_longitude: number;

  @Column({ type: 'text', nullable: true })
  admin_notes: string;

  @Column({ type: 'boolean', default: false })
  is_approved: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

# Verification DTOs
cat > src/verification/dto/upload-document.dto.ts << 'EOF'
import { IsEnum, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { DocumentType } from '../../common/enums';

export class UploadDocumentDto {
  @IsEnum(DocumentType)
  @IsNotEmpty()
  document_type: DocumentType;

  @IsNumber()
  @IsOptional()
  gps_latitude?: number;

  @IsNumber()
  @IsOptional()
  gps_longitude?: number;
}
EOF

cat > src/verification/dto/review-document.dto.ts << 'EOF'
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ReviewDocumentDto {
  @IsBoolean()
  @IsNotEmpty()
  is_approved: boolean;

  @IsString()
  @IsOptional()
  admin_notes?: string;
}
EOF

cat > src/verification/dto/review-verification.dto.ts << 'EOF'
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { VerificationStatus } from '../../common/enums';

export class ReviewVerificationDto {
  @IsEnum(VerificationStatus)
  @IsNotEmpty()
  status: VerificationStatus;

  @IsString()
  @IsOptional()
  notes?: string;
}
EOF

cat > src/verification/dto/index.ts << 'EOF'
export { UploadDocumentDto } from './upload-document.dto';
export { ReviewDocumentDto } from './review-document.dto';
export { ReviewVerificationDto } from './review-verification.dto';
EOF

# Verification Service
cat > src/verification/verification.service.ts << 'EOF'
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

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerificationDocument)
    private readonly docRepository: Repository<VerificationDocument>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // ── Required documents per role ──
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

  // ── Save uploaded document record ──
  async saveDocument(
    userId: string,
    documentType: DocumentType,
    file: Express.Multer.File,
    gpsLatitude?: number,
    gpsLongitude?: number,
  ): Promise<VerificationDocument> {
    // Check if this document type already uploaded
    const existing = await this.docRepository.findOne({
      where: { user_id: userId, document_type: documentType },
    });

    if (existing) {
      // Update existing document (re-upload)
      existing.original_filename = file.originalname;
      existing.stored_filename = file.filename;
      existing.file_path = file.path;
      existing.mime_type = file.mimetype;
      existing.file_size = file.size;
      existing.gps_latitude = gpsLatitude;
      existing.gps_longitude = gpsLongitude;
      existing.is_approved = false; // Reset approval on re-upload
      existing.admin_notes = null;
      return this.docRepository.save(existing);
    }

    const doc = this.docRepository.create({
      user_id: userId,
      document_type: documentType,
      original_filename: file.originalname,
      stored_filename: file.filename,
      file_path: file.path,
      mime_type: file.mimetype,
      file_size: file.size,
      gps_latitude: gpsLatitude,
      gps_longitude: gpsLongitude,
    });

    return this.docRepository.save(doc);
  }

  // ── Get user's uploaded documents ──
  async getUserDocuments(userId: string): Promise<VerificationDocument[]> {
    return this.docRepository.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
    });
  }

  // ── Get verification status summary ──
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

  // ── Submit for review (user action) ──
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

  // ── Admin: Get all pending verifications ──
  async getPendingVerifications(): Promise<User[]> {
    return this.userRepository.find({
      where: { verification_status: VerificationStatus.PENDING },
      order: { created_at: 'ASC' },
    });
  }

  // ── Admin: Review individual document ──
  async reviewDocument(
    documentId: string,
    reviewDto: ReviewDocumentDto,
  ): Promise<VerificationDocument> {
    const doc = await this.docRepository.findOne({
      where: { id: documentId },
    });
    if (!doc) throw new NotFoundException('Document not found');

    doc.is_approved = reviewDto.is_approved;
    doc.admin_notes = reviewDto.admin_notes;
    return this.docRepository.save(doc);
  }

  // ── Admin: Final verification decision ──
  async reviewVerification(
    userId: string,
    reviewDto: ReviewVerificationDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    user.verification_status = reviewDto.status;
    user.verification_notes = reviewDto.notes;

    if (reviewDto.status === VerificationStatus.APPROVED) {
      user.is_verified = true;
      user.verified_at = new Date();
    } else if (reviewDto.status === VerificationStatus.REJECTED) {
      user.is_verified = false;
      user.verified_at = null;
    }

    await this.userRepository.save(user);

    return {
      message: `User verification ${reviewDto.status}`,
    };
  }
}
EOF

# Verification Controller
cat > src/verification/verification.controller.ts << 'EOF'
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
EOF

# Verification Module
cat > src/verification/verification.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';
import { VerificationDocument } from './entities/verification-document.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VerificationDocument, User])],
  controllers: [VerificationController],
  providers: [VerificationService],
  exports: [VerificationService],
})
export class VerificationModule {}
EOF

echo "✅ Verification module created"

# ── STEP 5: Create Verified Guard ──
echo ""
echo "🛡️  Creating Verified guard..."

cat > src/common/guards/verified.guard.ts << 'EOF'
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class VerifiedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user.is_verified) {
      throw new ForbiddenException(
        'Your account must be verified before you can perform this action. Please upload required documents and wait for admin approval.',
      );
    }

    return true;
  }
}
EOF

# Update guards barrel export
cat > src/common/guards/index.ts << 'EOF'
export { JwtAuthGuard } from './jwt-auth.guard';
export { RolesGuard } from './roles.guard';
export { VerifiedGuard } from './verified.guard';
EOF

echo "✅ Verified guard created"

# ── STEP 6: Create Hotels Module ──
echo ""
echo "🏨 Creating Hotels module..."

# Hotel Entity
cat > src/hotels/entities/hotel.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { HotelStatus } from '../../common/enums';

@Entity('hotels')
export class Hotel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 255 })
  hotel_name: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  slug: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  area: string;

  @Column({ type: 'text' })
  address: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'smallint', default: 0 })
  star_rating: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'simple-array', nullable: true })
  amenities: string[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  contact_phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  contact_email: string;

  @Column({ type: 'time', default: '14:00' })
  check_in_time: string;

  @Column({ type: 'time', default: '11:00' })
  check_out_time: string;

  @Column({ type: 'text', nullable: true })
  cancellation_policy: string;

  @Column({ type: 'text', nullable: true })
  cover_image_url: string;

  @Column({ type: 'simple-array', nullable: true })
  images: string[];

  @Column({ type: 'enum', enum: HotelStatus, default: HotelStatus.ACTIVE })
  status: HotelStatus;

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  // Relations
  // @OneToMany(() => RoomType, (roomType) => roomType.hotel)
  // room_types: RoomType[];
}
EOF

# Hotel DTOs
cat > src/hotels/dto/create-hotel.dto.ts << 'EOF'
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsArray,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

export class CreateHotelDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  hotel_name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  area?: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsNumber()
  @IsOptional()
  latitude?: number;

  @IsNumber()
  @IsOptional()
  longitude?: number;

  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  star_rating?: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsOptional()
  amenities?: string[];

  @IsString()
  @IsOptional()
  contact_phone?: string;

  @IsString()
  @IsOptional()
  contact_email?: string;

  @IsString()
  @IsOptional()
  check_in_time?: string;

  @IsString()
  @IsOptional()
  check_out_time?: string;

  @IsString()
  @IsOptional()
  cancellation_policy?: string;
}
EOF

cat > src/hotels/dto/update-hotel.dto.ts << 'EOF'
import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

export class UpdateHotelDto {
  @IsString()
  @IsOptional()
  @MaxLength(255)
  hotel_name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  area?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsNumber()
  @IsOptional()
  latitude?: number;

  @IsNumber()
  @IsOptional()
  longitude?: number;

  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  star_rating?: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsOptional()
  amenities?: string[];

  @IsString()
  @IsOptional()
  contact_phone?: string;

  @IsString()
  @IsOptional()
  contact_email?: string;

  @IsString()
  @IsOptional()
  check_in_time?: string;

  @IsString()
  @IsOptional()
  check_out_time?: string;

  @IsString()
  @IsOptional()
  cancellation_policy?: string;
}
EOF

cat > src/hotels/dto/search-hotel.dto.ts << 'EOF'
import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class SearchHotelDto {
  @IsString()
  @IsOptional()
  city?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(5)
  @Type(() => Number)
  min_rating?: number;

  @IsString()
  @IsOptional()
  area?: string;
}
EOF

cat > src/hotels/dto/index.ts << 'EOF'
export { CreateHotelDto } from './create-hotel.dto';
export { UpdateHotelDto } from './update-hotel.dto';
export { SearchHotelDto } from './search-hotel.dto';
EOF

# Hotel Service
cat > src/hotels/hotels.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hotel } from './entities/hotel.entity';
import { CreateHotelDto, UpdateHotelDto, SearchHotelDto } from './dto';

@Injectable()
export class HotelsService {
  constructor(
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
  ) {}

  // ── Create Hotel (verified hotel users only) ──
  async create(userId: string, createHotelDto: CreateHotelDto): Promise<Hotel> {
    // Check if user already has a hotel
    const existing = await this.hotelRepository.findOne({
      where: { user_id: userId },
    });
    if (existing) {
      throw new ConflictException('You already have a hotel listed. Update it instead.');
    }

    // Generate slug from hotel name
    const slug = createHotelDto.hotel_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const hotel = this.hotelRepository.create({
      ...createHotelDto,
      user_id: userId,
      slug: `${slug}-${Date.now()}`, // Ensure uniqueness
    });

    return this.hotelRepository.save(hotel);
  }

  // ── Search Hotels (agents use this) ──
  async search(searchDto: SearchHotelDto): Promise<Hotel[]> {
    const query = this.hotelRepository
      .createQueryBuilder('hotel')
      .where('hotel.status = :status', { status: 'active' });

    if (searchDto.city) {
      query.andWhere('LOWER(hotel.city) = LOWER(:city)', { city: searchDto.city });
    }

    if (searchDto.min_rating) {
      query.andWhere('hotel.star_rating >= :rating', { rating: searchDto.min_rating });
    }

    if (searchDto.area) {
      query.andWhere('LOWER(hotel.area) LIKE LOWER(:area)', {
        area: `%${searchDto.area}%`,
      });
    }

    return query.orderBy('hotel.star_rating', 'DESC').getMany();
  }

  // ── Get hotel by ID ──
  async findById(id: string): Promise<Hotel> {
    const hotel = await this.hotelRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!hotel) throw new NotFoundException('Hotel not found');
    return hotel;
  }

  // ── Get hotel by owner user ID ──
  async findByUserId(userId: string): Promise<Hotel> {
    const hotel = await this.hotelRepository.findOne({
      where: { user_id: userId },
    });
    if (!hotel) throw new NotFoundException('You have not listed a hotel yet');
    return hotel;
  }

  // ── Update hotel (only owner) ──
  async update(
    hotelId: string,
    userId: string,
    updateDto: UpdateHotelDto,
  ): Promise<Hotel> {
    const hotel = await this.findById(hotelId);

    if (hotel.user_id !== userId) {
      throw new ForbiddenException('You can only update your own hotel');
    }

    Object.assign(hotel, updateDto);
    return this.hotelRepository.save(hotel);
  }

  // ── Get all hotels (Admin) ──
  async findAll(): Promise<Hotel[]> {
    return this.hotelRepository.find({
      order: { created_at: 'DESC' },
    });
  }
}
EOF

# Hotel Controller
cat > src/hotels/hotels.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { HotelsService } from './hotels.service';
import { CreateHotelDto, UpdateHotelDto, SearchHotelDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  // ── Search hotels (agents use this) ──
  @Get('search')
  @UseGuards(JwtAuthGuard)
  search(@Query() searchDto: SearchHotelDto) {
    return this.hotelsService.search(searchDto);
  }

  // ── Create hotel (verified hotel owners only) ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() createHotelDto: CreateHotelDto) {
    return this.hotelsService.create(user.id, createHotelDto);
  }

  // ── Get my hotel (hotel owner) ──
  @Get('my-hotel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyHotel(@CurrentUser() user: any) {
    return this.hotelsService.findByUserId(user.id);
  }

  // ── Get hotel by ID ──
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.hotelsService.findById(id);
  }

  // ── Update hotel (verified owner only) ──
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() updateHotelDto: UpdateHotelDto,
  ) {
    return this.hotelsService.update(id, user.id, updateHotelDto);
  }

  // ── Admin: Get all hotels ──
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.hotelsService.findAll();
  }
}
EOF

# Hotel Module
cat > src/hotels/hotels.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { Hotel } from './entities/hotel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Hotel])],
  controllers: [HotelsController],
  providers: [HotelsService],
  exports: [HotelsService],
})
export class HotelsModule {}
EOF

echo "✅ Hotels module created"

# ── STEP 7: Create Room Types Module ──
echo ""
echo "🛏️  Creating Room Types module..."

# Room Type Entity
cat > src/room-types/entities/room-type.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Hotel } from '../../hotels/entities/hotel.entity';
import { MealPlan } from '../../common/enums';

@Entity('room_types')
export class RoomType {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  hotel_id: string;

  @ManyToOne(() => Hotel)
  @JoinColumn({ name: 'hotel_id' })
  hotel: Hotel;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int' })
  total_rooms: number;

  @Column({ type: 'smallint', default: 2 })
  max_adults: number;

  @Column({ type: 'smallint', default: 1 })
  max_children: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  base_price: number;

  @Column({ type: 'enum', enum: MealPlan, default: MealPlan.CP })
  meal_plan: MealPlan;

  @Column({ type: 'simple-array', nullable: true })
  amenities: string[];

  @Column({ type: 'simple-array', nullable: true })
  images: string[];

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'smallint', default: 0 })
  sort_order: number;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

# Room Type DTOs
cat > src/room-types/dto/create-room-type.dto.ts << 'EOF'
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  Min,
  MaxLength,
} from 'class-validator';
import { MealPlan } from '../../common/enums';

export class CreateRoomTypeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(1)
  total_rooms: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  max_adults?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  max_children?: number;

  @IsNumber()
  @Min(0)
  base_price: number;

  @IsEnum(MealPlan)
  @IsOptional()
  meal_plan?: MealPlan;

  @IsArray()
  @IsOptional()
  amenities?: string[];
}
EOF

cat > src/room-types/dto/update-room-type.dto.ts << 'EOF'
import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  IsBoolean,
  Min,
  MaxLength,
} from 'class-validator';
import { MealPlan } from '../../common/enums';

export class UpdateRoomTypeDto {
  @IsString()
  @IsOptional()
  @MaxLength(150)
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  total_rooms?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  max_adults?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  max_children?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  base_price?: number;

  @IsEnum(MealPlan)
  @IsOptional()
  meal_plan?: MealPlan;

  @IsArray()
  @IsOptional()
  amenities?: string[];

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
EOF

cat > src/room-types/dto/index.ts << 'EOF'
export { CreateRoomTypeDto } from './create-room-type.dto';
export { UpdateRoomTypeDto } from './update-room-type.dto';
EOF

# Room Type Service
cat > src/room-types/room-types.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomType } from './entities/room-type.entity';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from './dto';
import { HotelsService } from '../hotels/hotels.service';

@Injectable()
export class RoomTypesService {
  constructor(
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    private readonly hotelsService: HotelsService,
  ) {}

  // ── Create room type (hotel owner) ──
  async create(userId: string, createDto: CreateRoomTypeDto): Promise<RoomType> {
    // Get hotel owned by this user
    const hotel = await this.hotelsService.findByUserId(userId);

    const roomType = this.roomTypeRepository.create({
      ...createDto,
      hotel_id: hotel.id,
    });

    return this.roomTypeRepository.save(roomType);
  }

  // ── Get room types for a hotel ──
  async findByHotelId(hotelId: string): Promise<RoomType[]> {
    return this.roomTypeRepository.find({
      where: { hotel_id: hotelId, is_active: true },
      order: { sort_order: 'ASC', base_price: 'ASC' },
    });
  }

  // ── Get my room types (hotel owner) ──
  async findMyRoomTypes(userId: string): Promise<RoomType[]> {
    const hotel = await this.hotelsService.findByUserId(userId);
    return this.roomTypeRepository.find({
      where: { hotel_id: hotel.id },
      order: { sort_order: 'ASC' },
    });
  }

  // ── Get room type by ID ──
  async findById(id: string): Promise<RoomType> {
    const roomType = await this.roomTypeRepository.findOne({
      where: { id },
      relations: ['hotel'],
    });
    if (!roomType) throw new NotFoundException('Room type not found');
    return roomType;
  }

  // ── Update room type (owner only) ──
  async update(
    roomTypeId: string,
    userId: string,
    updateDto: UpdateRoomTypeDto,
  ): Promise<RoomType> {
    const roomType = await this.findById(roomTypeId);
    const hotel = await this.hotelsService.findByUserId(userId);

    if (roomType.hotel_id !== hotel.id) {
      throw new ForbiddenException('You can only update your own room types');
    }

    Object.assign(roomType, updateDto);
    return this.roomTypeRepository.save(roomType);
  }
}
EOF

# Room Type Controller
cat > src/room-types/room-types.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RoomTypesService } from './room-types.service';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('room-types')
export class RoomTypesController {
  constructor(private readonly roomTypesService: RoomTypesService) {}

  // ── Create room type (verified hotel owner) ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() createDto: CreateRoomTypeDto) {
    return this.roomTypesService.create(user.id, createDto);
  }

  // ── Get my room types (hotel owner) ──
  @Get('my-rooms')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRoomTypes(@CurrentUser() user: any) {
    return this.roomTypesService.findMyRoomTypes(user.id);
  }

  // ── Get room types for a specific hotel (agents) ──
  @Get('hotel/:hotelId')
  @UseGuards(JwtAuthGuard)
  getByHotel(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.roomTypesService.findByHotelId(hotelId);
  }

  // ── Update room type (verified hotel owner) ──
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() updateDto: UpdateRoomTypeDto,
  ) {
    return this.roomTypesService.update(id, user.id, updateDto);
  }
}
EOF

# Room Type Module
cat > src/room-types/room-types.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomTypesController } from './room-types.controller';
import { RoomTypesService } from './room-types.service';
import { RoomType } from './entities/room-type.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
  imports: [TypeOrmModule.forFeature([RoomType]), HotelsModule],
  controllers: [RoomTypesController],
  providers: [RoomTypesService],
  exports: [RoomTypesService],
})
export class RoomTypesModule {}
EOF

echo "✅ Room Types module created"

# ── STEP 8: Create Inventory Module ──
echo ""
echo "📊 Creating Inventory module..."

# Inventory Entity
cat > src/inventory/entities/inventory.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { RoomType } from '../../room-types/entities/room-type.entity';

@Entity('inventory')
@Unique(['room_type_id', 'date']) // One row per room type per date
export class Inventory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  room_type_id: string;

  @ManyToOne(() => RoomType)
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'int' })
  available_rooms: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  price_override: number; // NULL = use base_price from room_type

  @Column({ type: 'boolean', default: false })
  is_closed: boolean; // Stop-sell for this date

  @Column({ type: 'smallint', default: 1 })
  min_nights: number;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

# Inventory DTOs
cat > src/inventory/dto/set-inventory.dto.ts << 'EOF'
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsUUID,
  Min,
  IsDateString,
} from 'class-validator';

export class SetInventoryDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

  @IsDateString()
  @IsNotEmpty()
  start_date: string; // YYYY-MM-DD

  @IsDateString()
  @IsNotEmpty()
  end_date: string; // YYYY-MM-DD

  @IsNumber()
  @Min(0)
  available_rooms: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  price_override?: number;

  @IsBoolean()
  @IsOptional()
  is_closed?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(1)
  min_nights?: number;
}
EOF

cat > src/inventory/dto/check-availability.dto.ts << 'EOF'
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsDateString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CheckAvailabilityDto {
  @IsString()
  @IsNotEmpty()
  city: string;

  @IsDateString()
  @IsNotEmpty()
  check_in: string; // YYYY-MM-DD

  @IsDateString()
  @IsNotEmpty()
  check_out: string; // YYYY-MM-DD

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  rooms: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  adults?: number;
}
EOF

cat > src/inventory/dto/index.ts << 'EOF'
export { SetInventoryDto } from './set-inventory.dto';
export { CheckAvailabilityDto } from './check-availability.dto';
EOF

# Inventory Service
cat > src/inventory/inventory.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { SetInventoryDto, CheckAvailabilityDto } from './dto';
import { HotelsService } from '../hotels/hotels.service';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
    private readonly hotelsService: HotelsService,
  ) {}

  // ── Set inventory for date range (hotel owner) ──
  async setInventory(userId: string, setDto: SetInventoryDto): Promise<{ message: string; count: number }> {
    // Verify room type belongs to this hotel owner
    const hotel = await this.hotelsService.findByUserId(userId);
    const roomType = await this.roomTypeRepository.findOne({
      where: { id: setDto.room_type_id, hotel_id: hotel.id },
    });

    if (!roomType) {
      throw new ForbiddenException('Room type not found or does not belong to your hotel');
    }

    const startDate = new Date(setDto.start_date);
    const endDate = new Date(setDto.end_date);

    if (startDate >= endDate) {
      throw new BadRequestException('Start date must be before end date');
    }

    if (startDate < new Date(new Date().toDateString())) {
      throw new BadRequestException('Cannot set inventory for past dates');
    }

    // Generate rows for each date in range
    const dates: Date[] = [];
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    let count = 0;
    for (const date of dates) {
      const dateStr = date.toISOString().split('T')[0];

      // Upsert: update if exists, create if not
      const existing = await this.inventoryRepository.findOne({
        where: { room_type_id: setDto.room_type_id, date: dateStr },
      });

      if (existing) {
        existing.available_rooms = setDto.available_rooms;
        if (setDto.price_override !== undefined) existing.price_override = setDto.price_override;
        if (setDto.is_closed !== undefined) existing.is_closed = setDto.is_closed;
        if (setDto.min_nights !== undefined) existing.min_nights = setDto.min_nights;
        await this.inventoryRepository.save(existing);
      } else {
        const inv = this.inventoryRepository.create({
          room_type_id: setDto.room_type_id,
          date: dateStr,
          available_rooms: setDto.available_rooms,
          price_override: setDto.price_override,
          is_closed: setDto.is_closed || false,
          min_nights: setDto.min_nights || 1,
        });
        await this.inventoryRepository.save(inv);
      }
      count++;
    }

    return { message: `Inventory set for ${count} dates`, count };
  }

  // ── Get inventory for a room type (hotel owner view) ──
  async getInventory(
    userId: string,
    roomTypeId: string,
    startDate: string,
    endDate: string,
  ): Promise<Inventory[]> {
    const hotel = await this.hotelsService.findByUserId(userId);
    const roomType = await this.roomTypeRepository.findOne({
      where: { id: roomTypeId, hotel_id: hotel.id },
    });

    if (!roomType) {
      throw new ForbiddenException('Room type not found or does not belong to your hotel');
    }

    return this.inventoryRepository.find({
      where: {
        room_type_id: roomTypeId,
        date: Between(startDate, endDate),
      },
      order: { date: 'ASC' },
    });
  }

  // ── Check availability (agents search this) ──
  async checkAvailability(query: CheckAvailabilityDto) {
    const checkIn = new Date(query.check_in);
    const checkOut = new Date(query.check_out);
    const nights = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (nights <= 0) {
      throw new BadRequestException('Check-out must be after check-in');
    }

    // Find hotels in the city
    const hotels = await this.hotelRepository
      .createQueryBuilder('hotel')
      .where('LOWER(hotel.city) = LOWER(:city)', { city: query.city })
      .andWhere('hotel.status = :status', { status: 'active' })
      .getMany();

    if (hotels.length === 0) {
      return { results: [], message: 'No hotels found in this city' };
    }

    const hotelIds = hotels.map((h) => h.id);

    // Find room types in those hotels
    const roomTypes = await this.roomTypeRepository
      .createQueryBuilder('rt')
      .where('rt.hotel_id IN (:...hotelIds)', { hotelIds })
      .andWhere('rt.is_active = true')
      .leftJoinAndSelect('rt.hotel', 'hotel')
      .getMany();

    // Check inventory for each room type across all dates
    const results = [];

    for (const rt of roomTypes) {
      // Get inventory for all nights
      const inventory = await this.inventoryRepository
        .createQueryBuilder('inv')
        .where('inv.room_type_id = :rtId', { rtId: rt.id })
        .andWhere('inv.date >= :checkIn', { checkIn: query.check_in })
        .andWhere('inv.date < :checkOut', { checkOut: query.check_out })
        .andWhere('inv.is_closed = false')
        .andWhere('inv.available_rooms >= :rooms', { rooms: query.rooms })
        .orderBy('inv.date', 'ASC')
        .getMany();

      // All dates must have availability
      if (inventory.length === nights) {
        const totalPrice = inventory.reduce((sum, inv) => {
          const nightPrice = inv.price_override
            ? Number(inv.price_override)
            : Number(rt.base_price);
          return sum + nightPrice * query.rooms;
        }, 0);

        results.push({
          hotel: {
            id: rt.hotel.id,
            name: rt.hotel.hotel_name,
            city: rt.hotel.city,
            area: rt.hotel.area,
            star_rating: rt.hotel.star_rating,
            check_in_time: rt.hotel.check_in_time,
            check_out_time: rt.hotel.check_out_time,
          },
          room_type: {
            id: rt.id,
            name: rt.name,
            max_adults: rt.max_adults,
            max_children: rt.max_children,
            meal_plan: rt.meal_plan,
            base_price: rt.base_price,
            amenities: rt.amenities,
          },
          availability: {
            rooms_available: Math.min(...inventory.map((i) => i.available_rooms)),
            rooms_requested: query.rooms,
            nights,
            total_price: Math.round(totalPrice * 100) / 100,
            price_per_night: inventory.map((inv) => ({
              date: inv.date,
              price: inv.price_override || rt.base_price,
            })),
          },
        });
      }
    }

    // Sort by total price
    results.sort((a, b) => a.availability.total_price - b.availability.total_price);

    return {
      search: {
        city: query.city,
        check_in: query.check_in,
        check_out: query.check_out,
        rooms: query.rooms,
        nights,
      },
      results_count: results.length,
      results,
    };
  }
}
EOF

# Inventory Controller
cat > src/inventory/inventory.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { SetInventoryDto, CheckAvailabilityDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // ── Set inventory for date range (verified hotel owner) ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  setInventory(@CurrentUser() user: any, @Body() setDto: SetInventoryDto) {
    return this.inventoryService.setInventory(user.id, setDto);
  }

  // ── Get my inventory (hotel owner) ──
  @Get('my-inventory/:roomTypeId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyInventory(
    @CurrentUser() user: any,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Query('start_date') startDate: string,
    @Query('end_date') endDate: string,
  ) {
    return this.inventoryService.getInventory(user.id, roomTypeId, startDate, endDate);
  }

  // ── Check availability (agents search) ──
  @Get('availability')
  @UseGuards(JwtAuthGuard)
  checkAvailability(@Query() query: CheckAvailabilityDto) {
    return this.inventoryService.checkAvailability(query);
  }
}
EOF

# Inventory Module
cat > src/inventory/inventory.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { Inventory } from './entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Inventory, RoomType, Hotel]),
    HotelsModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
EOF

echo "✅ Inventory module created"

# ── STEP 9: Update App Module ──
echo ""
echo "🔗 Updating app.module.ts with all new modules..."

cat > src/app.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import appConfig from './config/app.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VerificationModule } from './verification/verification.module';
import { HotelsModule } from './hotels/hotels.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { InventoryModule } from './inventory/inventory.module';

@Module({
  imports: [
    // ── Load environment variables ──
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, appConfig],
    }),

    // ── Database connection ──
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port'),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.database'),
        autoLoadEntities: true,
        synchronize: true,
        logging: configService.get<string>('app.environment') === 'development',
      }),
      inject: [ConfigService],
    }),

    // ── Feature Modules ──
    AuthModule,
    UsersModule,
    VerificationModule,
    HotelsModule,
    RoomTypesModule,
    InventoryModule,
    // BookingsModule,      ← Week 3
    // TransactionsModule,  ← Week 3
    // AdminModule,         ← Week 4
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
EOF

echo "✅ App module updated"

# ── STEP 10: Update JWT Strategy to include is_verified ──
echo ""
echo "🔑 Updating JWT strategy..."

cat > src/auth/strategies/jwt.strategy.ts << 'EOF'
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.secret'),
    });
  }

  async validate(payload: { sub: string; email: string; role: string }) {
    const user = await this.usersService.findById(payload.sub);

    if (!user || !user.is_active) {
      throw new UnauthorizedException('Invalid or deactivated account');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      is_verified: user.is_verified,
      verification_status: user.verification_status,
    };
  }
}
EOF

echo "✅ JWT strategy updated"

# ── DONE ──
echo ""
echo "============================================"
echo "  ✅ WEEK 2 SETUP COMPLETE"
echo "============================================"
echo ""
echo "New modules created:"
echo "  📋 Verification (document upload + admin review)"
echo "  🏨 Hotels (CRUD + search)"
echo "  🛏️  Room Types (CRUD per hotel)"
echo "  📊 Inventory (date-based availability)"
echo ""
echo "NEXT STEPS:"
echo "  1. Install new dependency:"
echo "     npm install @nestjs/platform-express multer @types/multer"
echo "  2. Restart your server:"
echo "     npm run start:dev"
echo "  3. Test in Postman"
echo ""
echo "NEW API ENDPOINTS:"
echo ""
echo "  VERIFICATION:"
echo "    GET  /api/verification/requirements"
echo "    GET  /api/verification/status"
echo "    POST /api/verification/upload"
echo "    POST /api/verification/submit"
echo "    GET  /api/verification/admin/pending"
echo "    PATCH /api/verification/admin/document/:id"
echo "    PATCH /api/verification/admin/user/:id/verify"
echo ""
echo "  HOTELS:"
echo "    POST /api/hotels"
echo "    GET  /api/hotels/search?city=Srinagar"
echo "    GET  /api/hotels/my-hotel"
echo "    GET  /api/hotels/:id"
echo "    PATCH /api/hotels/:id"
echo ""
echo "  ROOM TYPES:"
echo "    POST /api/room-types"
echo "    GET  /api/room-types/my-rooms"
echo "    GET  /api/room-types/hotel/:hotelId"
echo "    PATCH /api/room-types/:id"
echo ""
echo "  INVENTORY:"
echo "    POST /api/inventory"
echo "    GET  /api/inventory/my-inventory/:roomTypeId"
echo "    GET  /api/inventory/availability?city=Srinagar&check_in=2025-04-01&check_out=2025-04-03&rooms=2"
echo ""
echo "============================================"
