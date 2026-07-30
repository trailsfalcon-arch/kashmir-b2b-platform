import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Booking references were allocated by reading the last ref and adding one,
 * which races: two concurrent bookings compute the same number and one dies on
 * the unique constraint.
 *
 * This counter table replaces that read-then-increment. A single
 * INSERT ... ON CONFLICT DO UPDATE ... RETURNING is atomic, and keying it by
 * year preserves the existing PREFIX-YEAR-NNNNN format and its annual reset.
 */
export class BookingRefCounter1785434600000 implements MigrationInterface {
  name = 'BookingRefCounter1785434600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "booking_ref_counters" (
        "year" integer PRIMARY KEY,
        "last_value" integer NOT NULL DEFAULT 0
      )
    `);

    // Seed from bookings already issued, so numbering continues rather than
    // colliding with refs that exist.
    await queryRunner.query(`
      INSERT INTO "booking_ref_counters" ("year", "last_value")
      SELECT
        split_part("booking_ref", '-', 2)::int AS year,
        MAX(split_part("booking_ref", '-', 3)::int) AS last_value
      FROM "bookings"
      WHERE "booking_ref" ~ '^[A-Za-z0-9]+-[0-9]{4}-[0-9]+$'
      GROUP BY split_part("booking_ref", '-', 2)::int
      ON CONFLICT ("year") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "booking_ref_counters"`);
  }
}
