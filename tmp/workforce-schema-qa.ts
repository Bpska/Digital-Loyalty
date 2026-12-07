import { SalonService } from '../apps/api/src/modules/salon/salon.service';
import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import { randomUUID, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import * as argon2 from 'argon2';
import { PrismaService } from '../apps/api/src/database/prisma.service';
import { StaffPanelsService } from '../apps/api/src/modules/staff-panels/staff-panels.service';
import { IdentityService } from '../apps/api/src/modules/identity/identity.service';
import { AuthGuard } from '../apps/api/src/common/auth/auth.guard';
import { StaffPanelGuard } from '../apps/api/src/common/auth/staff-panel.guard';

async function main(){const env=await readFile('apps/api/.env','utf8');process.env.DATABASE_URL=env.match(/^DATABASE_URL\s*=\s*(.+)$/m)![1]!.trim().replace(/^['"]|['"]$/g,'');const db=new PrismaService();try{console.log(await db.$queryRawUnsafe("SELECT table_name,column_name,data_type,column_default,is_nullable FROM information_schema.columns WHERE table_name IN ('salon_staff_attendance','salon_staff_salary_payments') ORDER BY table_name,ordinal_position"));console.log(await db.$queryRawUnsafe("SELECT tablename,indexdef FROM pg_indexes WHERE tablename IN ('salon_staff_attendance','salon_staff_salary_payments')"));}finally{await db.$disconnect();}}main();