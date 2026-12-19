import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class SwitchBusinessDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  businessId!: string;
}
