import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';

export const FEEDBACK_CATEGORIES = ['FEEDBACK', 'SUGGESTION'] as const;
export const MAX_FEEDBACK_PHOTOS = 3;
export const MAX_FEEDBACK_PHOTO_MB = 2;

export class FeedbackDto {
  @IsUUID('4')
  submissionId!: string;

  @IsIn(FEEDBACK_CATEGORIES)
  category!: (typeof FEEDBACK_CATEGORIES)[number];

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 2000)
  message!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_FEEDBACK_PHOTOS)
  @IsString({ each: true })
  @MaxLength(Math.ceil(MAX_FEEDBACK_PHOTO_MB * 1024 * 1024 / 3) * 4 + 32, { each: true })
  photos?: string[];
}
