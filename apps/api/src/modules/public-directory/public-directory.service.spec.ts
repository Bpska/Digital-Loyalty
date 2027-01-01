import { PublicDirectoryService } from './public-directory.service';

describe('PublicDirectoryService', () => {
  const sampleBranch = {
    id: 'branch-1',
    businessId: 'biz-1',
    name: 'Patia Main',
    phone: '+919876543210',
    addressLine1: 'Plot 12, KIIT Road',
    addressLine2: 'Patia',
    city: 'Bhubaneswar',
    state: 'Odisha',
    postalCode: '751024',
    latitude: 20.3533,
    longitude: 85.8266,
    metadata: {
      tagline: 'Specialty filter coffee & snacks',
      description: 'Artisan cafe in Patia Bhubaneswar.',
      coverPhotos: ['/uploads/branches/cafe1.jpg'],
      tags: ['Wi-Fi', 'Filter Coffee'],
      vibeReviews: [{ id: 'v1', guestName: 'Aarav', rating: 5, comment: 'Great coffee!', date: 'Today' }],
    },
    updatedAt: new Date('2026-12-10T00:00:00Z'),
    business: {
      id: 'biz-1',
      name: 'Filter Coffee Lab',
      slug: 'filter-coffee-lab',
      category: 'CAFE',
      timezone: 'Asia/Kolkata',
      industryPacks: [{ pack: 'CAFE' }],
    },
  };

  const cache = {
    wrap: jest.fn((_k: string, _ttl: number, fn: () => Promise<unknown>) => fn()),
  };

  it('filters directory places by city, category, and query', async () => {
    const prisma = {
      branch: { findMany: jest.fn().mockResolvedValue([sampleBranch]) },
      $queryRaw: jest.fn().mockResolvedValue([{ branchId: sampleBranch.id, count: 1, average: 5 }]),
    };
    const service = new PublicDirectoryService(prisma as never, cache as never);

    const res = await service.listPlaces({ city: 'bhubaneswar', category: 'cafe', q: 'patia' });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]!.slug).toBe('filter-coffee-lab');
    expect(res.items[0]!.vibeScore).toBe(5);
    expect(res.meta.total).toBe(1);
  });

  it('builds public place profile with Schema.org JSON-LD and SEO HTML', async () => {
    const prisma = {
      // One stored review for the branch shown on the page.
      $queryRaw: jest.fn(async () => [{ data: { id: 'vibe-1', guestName: 'Riya', rating: 5, comment: 'Great', vibeTags: [] }, createdAt: new Date('2026-12-01'), branchId: sampleBranch.id }]),
      business: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'biz-1',
          name: 'Filter Coffee Lab',
          slug: 'filter-coffee-lab',
          category: 'CAFE',
          timezone: 'Asia/Kolkata',
          updatedAt: new Date('2026-12-10T00:00:00Z'),
          industryPacks: [{ pack: 'CAFE' }],
          branches: [sampleBranch],
          memberships: [],
        }),
      },
      item: { findMany: jest.fn().mockResolvedValue([]) },
      salonService: { findMany: jest.fn().mockResolvedValue([]) },
      hotelProperty: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const service = new PublicDirectoryService(prisma as never, cache as never);

    const profile = await service.getPlaceBySlug('filter-coffee-lab', 'https://heylane.in');
    const graph = profile.jsonLd['@graph'] as Array<Record<string, any>>;
    expect(graph[0]!['@type']).toBe('CafeOrCoffeeShop');
    expect(graph[0]!.aggregateRating?.ratingValue).toBe(5);
    expect(graph.some((n) => n['@type'] === 'FAQPage')).toBe(true);
    expect(graph.some((n) => n['@type'] === 'BreadcrumbList')).toBe(true);

    const html = await service.renderPlaceSeoHtml('filter-coffee-lab', 'https://heylane.in');
    expect(html).toContain('<title>Filter Coffee Lab');
    expect(html).toContain('application/ld+json');
  });

  it('generates sitemap.xml and llms.txt', async () => {
    const prisma = {
      business: {
        findMany: jest.fn().mockResolvedValue([{ slug: 'filter-coffee-lab', updatedAt: new Date('2026-12-10T00:00:00Z') }]),
      },
      branch: {
        findMany: jest.fn().mockResolvedValue([
          { city: 'Bhubaneswar', business: { category: 'CAFE', industryPacks: [{ pack: 'CAFE' }] } },
        ]),
      },
    };
    const service = new PublicDirectoryService(prisma as never, cache as never);

    const xml = await service.buildSitemapXml('https://heylane.in');
    expect(xml).toContain('https://heylane.in/place/filter-coffee-lab');
    expect(xml).toContain('https://heylane.in/in/bhubaneswar');

    const llms = await service.buildLlmsTxt('https://heylane.in');
    expect(llms).toContain('# HeyLane Local Business Directory');
    expect(llms).toContain('Bhubaneswar');
  });
});
