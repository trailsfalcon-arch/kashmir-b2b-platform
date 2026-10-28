import { MigrationInterface, QueryRunner } from "typeorm";

export class HotelInvites1788556981586 implements MigrationInterface {
    name = 'HotelInvites1788556981586'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "invite_token_hash" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "invite_expires_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "invited_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "invite_accepted_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "invited_by" uuid`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_in_time" SET DEFAULT '14:00'`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_out_time" SET DEFAULT '11:00'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_out_time" SET DEFAULT '11:00:00'`);
        await queryRunner.query(`ALTER TABLE "hotels" ALTER COLUMN "check_in_time" SET DEFAULT '14:00:00'`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "invited_by"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "invite_accepted_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "invited_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "invite_expires_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "invite_token_hash"`);
    }

}
