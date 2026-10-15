import { Module } from '@nestjs/common';
import { SalesModule } from '../sales/sales.module';
import { Phase7Controller } from './phase7.controller';
import { Phase7Service } from './phase7.service';
@Module({imports:[SalesModule],controllers:[Phase7Controller],providers:[Phase7Service]})
export class Phase7Module{}
