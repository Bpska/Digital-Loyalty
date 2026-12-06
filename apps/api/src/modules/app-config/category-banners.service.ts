import { BadRequestException, Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { PrismaService } from '../../database/prisma.service';
import { saveMediaImage } from '../../common/media-image';

const starterImages = {
  cafe: ['Café banner 1', 'Café banner 2', 'Your Café Companion', 'Café banner 4'],
  restaurant: ['Indian thali served at a restaurant', 'Dosa with chutney and sambar'],
  stay: ['Sunlit boutique hotel room', 'Leafy resort courtyard'],
  grocery: ['Basket of fresh vegetables', 'Fresh produce on grocery shelves'],
  salon: ['Salon chair and mirror', 'Hair styling tools on a salon counter'],
  pharmacy: ['Neighborhood pharmacy', 'Pharmacy counter'],
  clinic: ['Clinic waiting area', 'Clinic consultation room'],
  ride: ['Auto-rickshaw on a city street', 'Taxi on a city boulevard'],
};

const starterUrl = '/api/v1/app/category-banner-images/';
const uploadedUrl = /^\/uploads\/category-banners\/[a-f\d-]{36}\.(jpg|png|webp)$/;

type Category = keyof typeof starterImages;
type Slide = { imageUrl: string; alt: string };

function starterSlides(category: Category): Slide[] {
  return starterImages[category].map((alt, index) => ({
    alt,
    imageUrl: `${starterUrl}${category}-${index + 1}.jpg`,
  }));
}

function readCategory(category: string): Category {
  if (!Object.hasOwn(starterImages, category)) throw new NotFoundException('Unknown app category');
  return category as Category;
}

const starterFiles = new Set(Object.keys(starterImages).flatMap((category) =>
  starterSlides(readCategory(category)).map(({ imageUrl }) => imageUrl.slice(starterUrl.length)),
));

@Injectable()
export class CategoryBannersService {
  constructor(private readonly prisma: PrismaService) {}

  async get(category: string) {
    const key = readCategory(category);
    const config = await this.prisma.categoryBannerConfig.findUnique({ where: { category: key } });
    return { slides: config ? config.slides : starterSlides(key) };
  }

  async save(category: string, slides: Slide[]) {
    const key = readCategory(category);
    const defaults = starterSlides(key);
    for (const { imageUrl } of slides) {
      if (!uploadedUrl.test(imageUrl) && !defaults.some((slide) => slide.imageUrl === imageUrl)) {
        throw new BadRequestException('Choose an uploaded or starter banner for this category');
      }
    }
    const config = await this.prisma.categoryBannerConfig.upsert({
      where: { category: key },
      create: { category: key, slides },
      update: { slides },
    });
    return { slides: config.slides };
  }

  async upload(image: string) {
    const uploadsRoot = join(__dirname, '../../../../../uploads');
    return { imageUrl: await saveMediaImage(image, 'category-banners', uploadsRoot) };
  }

  starterImage(file: string) {
    if (!starterFiles.has(file)) throw new NotFoundException('Banner image not found');
    const stream = createReadStream(join(__dirname, '../../../category-banner-assets', file));
    return new StreamableFile(stream, { type: 'image/jpeg' });
  }
}
