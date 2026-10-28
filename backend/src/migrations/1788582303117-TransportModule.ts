import { MigrationInterface, QueryRunner } from "typeorm";

export class TransportModule1788582303117 implements MigrationInterface {
    name = 'TransportModule1788582303117'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."vehicles_vehicle_type_enum" AS ENUM('hatchback', 'sedan', 'suv', 'tempo_traveller', 'minibus', 'bus')`);
        await queryRunner.query(`CREATE TYPE "public"."vehicles_availability_enum" AS ENUM('available', 'on_trip', 'off_duty')`);
        await queryRunner.query(`CREATE TABLE "vehicles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "transporter_id" uuid NOT NULL, "vehicle_type" "public"."vehicles_vehicle_type_enum" NOT NULL, "make_model" character varying(120) NOT NULL, "registration_number" character varying(20) NOT NULL, "seats" smallint NOT NULL DEFAULT '4', "has_ac" boolean NOT NULL DEFAULT true, "year" smallint, "photos" text, "driver_name" character varying(150) NOT NULL, "driver_phone" character varying(20) NOT NULL, "driver_licence_number" character varying(40), "availability" "public"."vehicles_availability_enum" NOT NULL DEFAULT 'off_duty', "current_base" character varying(100), "availability_updated_at" TIMESTAMP WITH TIME ZONE, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_2abf18fae2b9477bc1927675311" UNIQUE ("registration_number"), CONSTRAINT "PK_18d8646b59304dce4af3a9e35b6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_566e5bf2184309f1527c9f55f2" ON "vehicles" ("transporter_id", "availability") `);
        await queryRunner.query(`CREATE TYPE "public"."transport_routes_trip_type_enum" AS ENUM('one_way', 'round_trip', 'airport_transfer', 'full_day_local', 'multi_day')`);
        await queryRunner.query(`CREATE TYPE "public"."transport_routes_vehicle_type_enum" AS ENUM('hatchback', 'sedan', 'suv', 'tempo_traveller', 'minibus', 'bus')`);
        await queryRunner.query(`CREATE TABLE "transport_routes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "transporter_id" uuid NOT NULL, "from_location" character varying(100) NOT NULL, "to_location" character varying(100), "trip_type" "public"."transport_routes_trip_type_enum" NOT NULL, "vehicle_type" "public"."transport_routes_vehicle_type_enum" NOT NULL, "rate" numeric(10,2) NOT NULL, "extra_km_rate" numeric(10,2), "included_km" smallint, "estimated_hours" smallint, "driver_allowance_included" boolean NOT NULL DEFAULT true, "tolls_and_permits_included" boolean NOT NULL DEFAULT false, "notes" text, "valid_from" date, "valid_to" date, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e4eb047cf1dd4133a5fe314ddf7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_bc6304c0b87f20f8cbe6bd3614" ON "transport_routes" ("from_location", "to_location", "vehicle_type") `);
        await queryRunner.query(`CREATE INDEX "IDX_7e8fa9b08731168ee379c990f5" ON "transport_routes" ("transporter_id", "is_active") `);
        await queryRunner.query(`CREATE TYPE "public"."transport_bookings_trip_type_enum" AS ENUM('one_way', 'round_trip', 'airport_transfer', 'full_day_local', 'multi_day')`);
        await queryRunner.query(`CREATE TYPE "public"."transport_bookings_vehicle_type_enum" AS ENUM('hatchback', 'sedan', 'suv', 'tempo_traveller', 'minibus', 'bus')`);
        await queryRunner.query(`CREATE TYPE "public"."transport_bookings_status_enum" AS ENUM('requested', 'accepted', 'declined', 'cancelled', 'completed', 'no_show')`);
        await queryRunner.query(`CREATE TABLE "transport_bookings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "booking_ref" character varying(20) NOT NULL, "agent_id" uuid NOT NULL, "transporter_id" uuid NOT NULL, "vehicle_id" uuid, "route_id" uuid, "from_location" character varying(100) NOT NULL, "to_location" character varying(100), "trip_type" "public"."transport_bookings_trip_type_enum" NOT NULL, "vehicle_type" "public"."transport_bookings_vehicle_type_enum" NOT NULL, "travel_date" date NOT NULL, "return_date" date, "pickup_time" TIME, "pickup_address" character varying(255), "vehicles_required" smallint NOT NULL DEFAULT '1', "passengers" smallint NOT NULL DEFAULT '1', "lead_passenger_name" character varying(150) NOT NULL, "lead_passenger_phone" character varying(20), "special_requests" text, "agent_rate" numeric(10,2) NOT NULL, "platform_commission" numeric(10,2) NOT NULL DEFAULT '0', "driver_payout" numeric(10,2), "status" "public"."transport_bookings_status_enum" NOT NULL DEFAULT 'requested', "decline_reason" text, "cancellation_reason" text, "accepted_at" TIMESTAMP WITH TIME ZONE, "completed_at" TIMESTAMP WITH TIME ZONE, "cancelled_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_bf58829ee87c6116f2fa2d10ac3" UNIQUE ("booking_ref"), CONSTRAINT "PK_d2507cb30419fdd0e713376c3df" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_15ddd5143860e1a46269e98499" ON "transport_bookings" ("transporter_id", "status") `);
        await queryRunner.query(`CREATE INDEX "IDX_af1e73f2cfa4e2edfa76646d99" ON "transport_bookings" ("agent_id", "status") `);
        await queryRunner.query(`ALTER TYPE "public"."users_role_enum" RENAME TO "users_role_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('agent', 'hotel', 'admin', 'transporter')`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" TYPE "public"."users_role_enum" USING "role"::"text"::"public"."users_role_enum"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum_old"`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_in_time" SET DEFAULT '14:00'`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_out_time" SET DEFAULT '11:00'`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_3ca07d6425a6d755b905a9b8553" FOREIGN KEY ("transporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transport_routes" ADD CONSTRAINT "FK_5f0255ecf1521d70d22d4484f57" FOREIGN KEY ("transporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" ADD CONSTRAINT "FK_6060f89b2e360f766f978928de8" FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" ADD CONSTRAINT "FK_a8bceb6c4247bf4de416d414467" FOREIGN KEY ("transporter_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" ADD CONSTRAINT "FK_04aa12f5e8fe0a584b2a60c6920" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" ADD CONSTRAINT "FK_8eb173dc22360cdcf900334a2df" FOREIGN KEY ("route_id") REFERENCES "transport_routes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "transport_bookings" DROP CONSTRAINT "FK_8eb173dc22360cdcf900334a2df"`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" DROP CONSTRAINT "FK_04aa12f5e8fe0a584b2a60c6920"`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" DROP CONSTRAINT "FK_a8bceb6c4247bf4de416d414467"`);
        await queryRunner.query(`ALTER TABLE "transport_bookings" DROP CONSTRAINT "FK_6060f89b2e360f766f978928de8"`);
        await queryRunner.query(`ALTER TABLE "transport_routes" DROP CONSTRAINT "FK_5f0255ecf1521d70d22d4484f57"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_3ca07d6425a6d755b905a9b8553"`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_out_time" SET DEFAULT '11:00:00'`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_in_time" SET DEFAULT '14:00:00'`);
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum_old" AS ENUM('agent', 'hotel', 'admin')`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" TYPE "public"."users_role_enum_old" USING "role"::"text"::"public"."users_role_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."users_role_enum_old" RENAME TO "users_role_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_af1e73f2cfa4e2edfa76646d99"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_15ddd5143860e1a46269e98499"`);
        await queryRunner.query(`DROP TABLE "transport_bookings"`);
        await queryRunner.query(`DROP TYPE "public"."transport_bookings_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."transport_bookings_vehicle_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."transport_bookings_trip_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7e8fa9b08731168ee379c990f5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bc6304c0b87f20f8cbe6bd3614"`);
        await queryRunner.query(`DROP TABLE "transport_routes"`);
        await queryRunner.query(`DROP TYPE "public"."transport_routes_vehicle_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."transport_routes_trip_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_566e5bf2184309f1527c9f55f2"`);
        await queryRunner.query(`DROP TABLE "vehicles"`);
        await queryRunner.query(`DROP TYPE "public"."vehicles_availability_enum"`);
        await queryRunner.query(`DROP TYPE "public"."vehicles_vehicle_type_enum"`);
    }

}
