import 'reflect-metadata';
import { join } from 'path';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';

// Standalone DataSource for the TypeORM CLI (migration:generate / run / revert).
//
// This is deliberately separate from database.config.ts: that file exports a
// NestJS registerAs() factory, which the CLI cannot consume — the migration
// scripts used to point at it and could never have run.
//
// synchronize is always false here. The CLI's job is to produce migrations by
// diffing the entities against the live schema; letting it sync would defeat
// the point.
loadEnv();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'kashmir_b2b',
  entities: [join(__dirname, '..', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, '..', 'migrations', '*.{ts,js}')],
  synchronize: false,
});
