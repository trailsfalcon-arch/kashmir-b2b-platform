import { MigrationInterface, QueryRunner } from 'typeorm';

export class GapFixes1788582500000 implements MigrationInterface {
  name = 'GapFixes1788582500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "password_changed_at" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`ALTER TABLE "users" ADD "password_reset_token_hash" character varying(64)`);
    await queryRunner.query(`ALTER TABLE "users" ADD "password_reset_expires_at" TIMESTAMP WITH TIME ZONE`);

    await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "outbound_visible" SET DEFAULT true`);
    await queryRunner.query(`UPDATE "hotels" SET "outbound_visible" = true WHERE "outbound_visible" = false`);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_agent_rate_plans_hotel_agent_wide" ON "agent_rate_plans" ("hotel_id", "agent_id") WHERE "room_type_id" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_agent_rate_plans_hotel_agent_wide"`);
    await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "outbound_visible" SET DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "password_reset_expires_at"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "password_reset_token_hash"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "password_changed_at"`);
  }
}
