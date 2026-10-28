import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeasonalRateCards1785434700000 implements MigrationInterface {
  name = 'SeasonalRateCards1785434700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "room_type_rates" DROP CONSTRAINT IF EXISTS "UQ_d80f9c498494c493d8e7be5bb09"`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_room_type_rates_lookup" ON "room_type_rates" ("room_type_id", "meal_plan", "rate_type")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_room_type_rates_period" ON "room_type_rates" ("room_type_id", "meal_plan", "rate_type", COALESCE("valid_from", '-infinity'::date), COALESCE("valid_to", 'infinity'::date))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_room_type_rates_period"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_room_type_rates_lookup"`);
    await queryRunner.query(
      `ALTER TABLE "room_type_rates" ADD CONSTRAINT "UQ_d80f9c498494c493d8e7be5bb09" UNIQUE ("room_type_id", "meal_plan", "rate_type")`,
    );
  }
}
