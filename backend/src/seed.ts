import 'reflect-metadata';
import dataSource from './config/typeorm-datasource';
import { Hotel } from './hotels/entities/hotel.entity';
import { RoomType } from './room-types/entities/room-type.entity';
import { RoomTypeRate, RateType } from './room-type-rates/entities/room-type-rate.entity';
import { Inventory } from './inventory/entities/inventory.entity';
import { VerificationDocument } from './verification/entities/verification-document.entity';
import { Booking } from './bookings/entities/booking.entity';
import { User } from './users/entities/user.entity';
import { MealPlan, UserRole, DocumentType } from './common/enums';

async function runSeed() {
  console.log('Starting database seed and forward inventory generation...');
  await dataSource.initialize();

  const hotelRepo = dataSource.getRepository(Hotel);
  const roomTypeRepo = dataSource.getRepository(RoomType);
  const rateRepo = dataSource.getRepository(RoomTypeRate);
  const invRepo = dataSource.getRepository(Inventory);
  const docRepo = dataSource.getRepository(VerificationDocument);
  const userRepo = dataSource.getRepository(User);
  const bookingRepo = dataSource.getRepository(Booking);

  // 0. Clean up test booking
  await bookingRepo.delete({ booking_ref: 'KBB-2026-00006' });

  // 1. Update hotels
  const hotels = await hotelRepo.find();
  console.log(`Found ${hotels.length} hotels.`);

  for (let i = 0; i < hotels.length; i++) {
    const h = hotels[i];
    h.outbound_visible = true;
    h.status = 'active' as any;
    if (i === 0) {
      h.is_featured = true;
      h.agents_choice = true;
      h.hracc_verified = true;
      h.hotel_category = 'five_star_deluxe';
      h.market_category = 'luxury';
    } else if (i === 1) {
      h.is_featured = true;
      h.agents_choice = false;
      h.hracc_verified = true;
      h.hotel_category = 'four_star';
      h.market_category = 'deluxe';
    } else if (i === 2) {
      h.is_featured = false;
      h.agents_choice = true;
      h.hracc_verified = true;
      h.hotel_category = 'three_star';
      h.market_category = 'standard';
    } else if (i === 3) {
      h.is_featured = true;
      h.agents_choice = true;
      h.hracc_verified = true;
      h.hotel_category = 'three_star';
      h.market_category = 'premium';
    }
    await hotelRepo.save(h);
  }
  console.log('Hotels updated with outbound visibility and badge data.');

  // 2. Room Types & Rates
  const roomTypes = await roomTypeRepo.find();
  console.log(`Found ${roomTypes.length} room types.`);

  for (const rt of roomTypes) {
    const basePrice = Number(rt.base_price) || 4500;

    // Check rate cards for LOCAL and OUTBOUND
    for (const rateType of [RateType.LOCAL, RateType.OUTBOUND]) {
      const multiplier = rateType === RateType.OUTBOUND ? 1.2 : 1.0;
      for (const mealPlan of [MealPlan.EP, MealPlan.CP, MealPlan.MAP]) {
        const mealBonus = mealPlan === MealPlan.CP ? 500 : mealPlan === MealPlan.MAP ? 1200 : 0;
        const doubleRate = Math.round((basePrice + mealBonus) * multiplier);
        const singleRate = Math.round(doubleRate * 0.85);
        const tripleRate = Math.round(doubleRate * 1.35);

        const existingRate = await rateRepo.findOne({
          where: {
            room_type_id: rt.id,
            meal_plan: mealPlan,
            rate_type: rateType,
          },
        });

        if (existingRate) {
          // If the existing rate card is expired, clear validity window so it becomes active
          if (existingRate.valid_to && new Date(existingRate.valid_to) < new Date()) {
            existingRate.valid_from = null as any;
            existingRate.valid_to = null as any;
            existingRate.is_active = true;
            await rateRepo.save(existingRate);
          }
        } else {
          const newRate = rateRepo.create({
            room_type_id: rt.id,
            meal_plan: mealPlan,
            rate_type: rateType,
            single_available: true,
            single_rate: singleRate,
            double_available: true,
            double_rate: doubleRate,
            triple_available: true,
            triple_rate: tripleRate,
            quad_available: false,
            extra_bed_charge: 1000,
            child_with_bed_rate: 600,
            child_no_bed_rate: 300,
            infant_rate: 0,
            is_active: true,
          });
          await rateRepo.save(newRate);
        }
      }
    }

    // 3. Forward Inventory for next 180 days
    const totalRooms = rt.total_rooms || 10;
    const today = new Date();
    const inventoryToSave: Inventory[] = [];

    for (let d = 0; d < 180; d++) {
      const cur = new Date(today);
      cur.setDate(today.getDate() + d);
      const dateStr = cur.toISOString().split('T')[0];

      const existingInv = await invRepo.findOne({
        where: { room_type_id: rt.id, date: dateStr },
      });

      if (!existingInv) {
        inventoryToSave.push(
          invRepo.create({
            room_type_id: rt.id,
            date: dateStr,
            available_rooms: totalRooms,
            is_closed: false,
            min_nights: 1,
          }),
        );
      }
    }

    if (inventoryToSave.length > 0) {
      await invRepo.save(inventoryToSave, { chunk: 100 });
    }
  }
  console.log('Forward inventory generated for next 180 days for all room types.');

  // 4. Link existing verification upload files to demo users
  const hotelUser = await userRepo.findOne({ where: { role: UserRole.HOTEL } });
  const agentUser = await userRepo.findOne({ where: { role: UserRole.AGENT } });

  const demoDocs = [
    {
      user: hotelUser,
      type: DocumentType.HOTEL_REGISTRATION,
      filename: '2e6d53ec-88ad-4c7d-8297-d45a17533d1d.png',
      orig: 'hotel_registration.png',
      mime: 'image/png',
      size: 121099,
    },
    {
      user: hotelUser,
      type: DocumentType.GST_CERTIFICATE,
      filename: '3577b0e0-c844-4ca5-9582-2676bc7574e9.png',
      orig: 'gst_certificate.png',
      mime: 'image/png',
      size: 121099,
    },
    {
      user: hotelUser,
      type: DocumentType.HOTEL_PHOTO_GPS,
      filename: 'd3e016e1-fc65-4264-9ecd-f3c47d19f6ba.jpeg',
      orig: 'hotel_front_gps.jpeg',
      mime: 'image/jpeg',
      size: 193040,
    },
    {
      user: agentUser,
      type: DocumentType.TRADE_LICENSE,
      filename: 'e35f3642-2906-4117-8559-ae4baf373753.PNG',
      orig: 'trade_license.png',
      mime: 'image/png',
      size: 530207,
    },
    {
      user: agentUser,
      type: DocumentType.OFFICE_PHOTO_GPS,
      filename: 'fc72acb6-3c65-41f0-a8e2-1a9d00f9f6ba.jpeg',
      orig: 'agent_office_gps.jpeg',
      mime: 'image/jpeg',
      size: 106078,
    },
    {
      user: agentUser,
      type: DocumentType.PAN_CARD,
      filename: 'fcebda04-f664-4633-9166-8dc04b59909e.pdf',
      orig: 'pan_card.pdf',
      mime: 'application/pdf',
      size: 232231,
    },
  ];

  for (const item of demoDocs) {
    if (!item.user) continue;
    const existing = await docRepo.findOne({
      where: { user_id: item.user.id, document_type: item.type },
    });
    if (!existing) {
      const doc = docRepo.create({
        user_id: item.user.id,
        document_type: item.type,
        original_filename: item.orig,
        stored_filename: item.filename,
        file_path: `uploads/verifications/${item.filename}`,
        mime_type: item.mime,
        file_size: item.size,
        is_approved: true,
      });
      await docRepo.save(doc);
    }
  }
  console.log('Verification documents linked to demo accounts.');

  await dataSource.destroy();
  console.log('Seed complete!');
}

runSeed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
