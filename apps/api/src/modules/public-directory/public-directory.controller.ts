import { Controller, Get, Header, Param, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { Public } from '../../common/auth/public.decorator';
import { PublicDirectoryService } from './public-directory.service';

@ApiTags('public-directory')
@Public()
@Controller('public')
export class PublicDirectoryController {
  constructor(private readonly directory: PublicDirectoryService) {}

  private originFromRequest(req: FastifyRequest): string {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https');
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'heylane.in');
    return `${proto}://${host}`;
  }

  @Get('places')
  @ApiOperation({ summary: 'Search and list active public businesses for web directory' })
  listPlaces(
    @Query('city') city?: string,
    @Query('area') area?: string,
    @Query('category') category?: string,
    @Query('q') q?: string,
    @Query('isOpen') isOpen?: string,
    @Query('sort') sort?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.directory.listPlaces({
      city,
      area,
      category,
      q,
      isOpen,
      sort,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('directory/cities')
  @ApiOperation({ summary: 'List active cities and categories with business counts' })
  cities() {
    return this.directory.getDirectoryCities();
  }

  @Get('places/:slug')
  @ApiOperation({ summary: 'Get full public business profile with SEO Schema.org JSON-LD' })
  getPlace(@Param('slug') slug: string, @Req() req: FastifyRequest) {
    return this.directory.getPlaceBySlug(slug, this.originFromRequest(req));
  }

  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  sitemap(@Req() req: FastifyRequest) {
    return this.directory.buildSitemapXml(this.originFromRequest(req));
  }

  @Get('robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  robots(@Req() req: FastifyRequest) {
    return this.directory.buildRobotsTxt(this.originFromRequest(req));
  }

  @Get('llms.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  llms(@Req() req: FastifyRequest) {
    return this.directory.buildLlmsTxt(this.originFromRequest(req));
  }

  @Get('render/place/:slug')
  @Header('Content-Type', 'text/html; charset=utf-8')
  renderPlaceSeoHtml(@Param('slug') slug: string, @Req() req: FastifyRequest) {
    return this.directory.renderPlaceSeoHtml(slug, this.originFromRequest(req));
  }

  @Get('render/directory')
  @Header('Content-Type', 'text/html; charset=utf-8')
  renderDirectorySeoHtml(
    @Query('city') city: string | undefined,
    @Query('category') category: string | undefined,
    @Req() req: FastifyRequest,
  ) {
    return this.directory.renderDirectorySeoHtml(city, category, this.originFromRequest(req));
  }
}
