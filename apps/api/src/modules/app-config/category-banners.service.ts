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
type BannerPlacement = Category | 'home';
type Slide = {
  imageUrl: string;
  alt: string;
  headline?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaDestination?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'DISABLED';
  startAt?: string;
  endAt?: string;
  timezone?: string;
};

function isSlideActiveNow(slide: Slide, now = new Date()): boolean {
  const status = slide.status ?? 'PUBLISHED';
  if (status !== 'PUBLISHED') return false;
  if (slide.startAt) {
    const start = new Date(slide.startAt);
    if (!Number.isNaN(start.getTime()) && now < start) return false;
  }
  if (slide.endAt) {
    const end = new Date(slide.endAt);
    if (!Number.isNaN(end.getTime()) && now > end) return false;
  }
  return true;
}

function starterSlides(category: BannerPlacement): Slide[] {
  if (category === 'home') {
    return [
      {
        imageUrl: `${starterUrl}cafe-1.jpg`,
        alt: 'Coffee and a croissant in a café',
        headline: 'Discover great cafés around you',
        subtitle: 'Coffee, desserts and local favourites',
        ctaLabel: 'Explore Cafés',
        ctaDestination: 'cafe',
        status: 'PUBLISHED',
      },
      {
        imageUrl: `${starterUrl}restaurant-1.jpg`,
        alt: 'An Indian thali at a restaurant',
        headline: 'Find your next favourite restaurant',
        ctaLabel: 'Explore Restaurants',
        ctaDestination: 'restaurant',
        status: 'PUBLISHED',
      },
      {
        imageUrl: `${starterUrl}stay-1.jpg`,
        alt: 'A sunlit hotel room',
        headline: 'Discover stays near you',
        ctaLabel: 'Find a Stay',
        ctaDestination: 'stay',
        status: 'PUBLISHED',
      },
      {
        imageUrl: `${starterUrl}salon-1.jpg`,
        alt: 'A salon chair and mirror',
        headline: 'Find a salon near you',
        ctaLabel: 'Explore Salons',
        ctaDestination: 'salon',
        status: 'PUBLISHED',
      },
    ];
  }
  const headlines: Record<Category, string> = {
    cafe: 'Craft Coffee & Neighborhood Cafés',
    restaurant: 'Local Dining & Chef Specials',
    stay: 'Boutique Stays & Weekend Escapes',
    grocery: 'Fresh Daily Essentials Nearby',
    salon: 'Book Top Salons & Grooming',
    pharmacy: 'Trusted Neighborhood Pharmacies',
    clinic: 'Nearby Clinics & Care',
    ride: 'Fast Local Rides & Transfers',
  };
  return starterImages[category].map((alt, index) => ({
    alt,
    imageUrl: `${starterUrl}${category}-${index + 1}.jpg`,
    headline: index === 0 ? headlines[category] : alt,
    status: 'PUBLISHED',
  }));
}

function readCategory(category: string): BannerPlacement {
  if (category === 'home') return category;
  if (!Object.hasOwn(starterImages, category)) throw new NotFoundException('Unknown app category');
  return category as Category;
}

const starterFiles = new Set(Object.keys(starterImages).flatMap((category) =>
  starterSlides(readCategory(category)).map(({ imageUrl }) => imageUrl.slice(starterUrl.length)),
));

@Injectable()
export class CategoryBannersService {
  constructor(private readonly prisma: PrismaService) {}

  async get(category: string, now = new Date()) {
    const key = readCategory(category);
    const config = await this.prisma.categoryBannerConfig.findUnique({ where: { category: key } });
    const rawSlides = (config ? (config.slides as unknown as Slide[]) : starterSlides(key)) ?? [];
    return { slides: rawSlides.filter((s) => isSlideActiveNow(s, now)) };
  }

  async getAdmin(category: string) {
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
    return { imageUrl: await saveMediaImage(image, 'category-banners') };
  }

  starterImage(file: string) {
    if (!starterFiles.has(file)) throw new NotFoundException('Banner image not found');
    const stream = createReadStream(join(__dirname, '../../../category-banner-assets', file));
    return new StreamableFile(stream, { type: 'image/jpeg' });
  }
}
