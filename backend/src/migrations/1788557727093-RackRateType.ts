import { MigrationInterface, QueryRunner } from "typeorm";

export class RackRateType1788557727093 implements MigrationInterface {
    name = 'RackRateType1788557727093'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_in_time" SET DEFAULT '14:00'`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_out_time" SET DEFAULT '11:00'`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d80f9c498494c493d8e7be5bb0"`);
        await queryRunner.query(`ALTER TYPE "public"."room_type_rates_rate_type_enum" RENAME TO "room_type_rates_rate_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."room_type_rates_rate_type_enum" AS ENUM('local', 'outbound', 'rack')`);
        await queryRunner.query(`ALTER TABLE "room_type_rates" ALTER COLUMN "rate_type" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "room_type_rates" ALTER COLUMN "rate_type" TYPE "public"."room_type_rates_rate_type_enum" USING "rate_type"::"text"::"public"."room_type_rates_rate_type_enum"`);
        await queryRunner.query(`ALTER TABLE "room_type_rates" ALTER COLUMN "rate_type" SET DEFAULT 'local'`);
        await queryRunner.query(`DROP TYPE "public"."room_type_rates_rate_type_enum_old"`);
        await queryRunner.query(`CREATE INDEX "IDX_d80f9c498494c493d8e7be5bb0" ON "room_type_rates" ("room_type_id", "meal_plan", "rate_type") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_d80f9c498494c493d8e7be5bb0"`);
        await queryRunner.query(`CREATE TYPE "public"."room_type_rates_rate_type_enum_old" AS ENUM('local', 'outbound')`);
        await queryRunner.query(`ALTER TABLE "room_type_rates" ALTER COLUMN "rate_type" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "room_type_rates" ALTER COLUMN "rate_type" TYPE "public"."room_type_rates_rate_type_enum_old" USING "rate_type"::"text"::"public"."room_type_rates_rate_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "room_type_rates" ALTER COLUMN "rate_type" SET DEFAULT 'local'`);
        await queryRunner.query(`DROP TYPE "public"."room_type_rates_rate_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."room_type_rates_rate_type_enum_old" RENAME TO "room_type_rates_rate_type_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_d80f9c498494c493d8e7be5bb0" ON "room_type_rates" ("meal_plan", "rate_type", "room_type_id") `);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_out_time" SET DEFAULT '11:00:00'`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_in_time" SET DEFAULT '14:00:00'`);
    }

}
