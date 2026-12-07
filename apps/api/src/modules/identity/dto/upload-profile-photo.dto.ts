import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';

export class UploadProfilePhotoDto {
  @ApiProperty({ description: 'PNG, JPEG or WebP photo as a base64 data URL (up to 5 MB)' })
  @IsString()
  @MaxLength(6_990_608)
  @Matches(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
  dataUrl!: string;
}
