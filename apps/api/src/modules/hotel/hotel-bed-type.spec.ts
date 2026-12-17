import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from './dto/hotel.dto';
import { SaveHotelCategorySetupDto } from './dto/room-setup.dto';

const details = { name: 'Dummy category', bedType: '  Bunk Bed  ', maxAdults: 2, maxOccupancy: 2 };

describe('category bed type validation', () => {
  it('accepts and trims a custom value on category setup', async () => {
    const dto = plainToInstance(SaveHotelCategorySetupDto, { details, media: [] });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.details.bedType).toBe('Bunk Bed');
  });
  it('accepts and trims custom values on the legacy create and edit endpoints', async () => {
    const create = plainToInstance(CreateRoomTypeDto, details);
    const edit = plainToInstance(UpdateRoomTypeDto, { bedType: '  Loft Bunk  ' });
    expect(await validate(create)).toHaveLength(0);
    expect(await validate(edit)).toHaveLength(0);
    expect(create.bedType).toBe('Bunk Bed');
    expect(edit.bedType).toBe('Loft Bunk');
  });
  it.each(['KING', 'QUEEN', 'TWIN', 'SINGLE', 'DOUBLE', 'Super King Bed'])('keeps saved preset or legacy value %s valid', async bedType => {
    expect(await validate(plainToInstance(SaveHotelCategorySetupDto, { details: { ...details, bedType }, media: [] }))).toHaveLength(0);
  });
  it.each(['', '   ', 'x'.repeat(81), null, 123])('rejects invalid bed type %j', async bedType => {
    const dto = plainToInstance(SaveHotelCategorySetupDto, { details: { ...details, bedType }, media: [] });
    expect((await validate(dto)).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(UpdateRoomTypeDto, { bedType: bedType ?? '' }))).length).toBeGreaterThan(0);
  });
});
