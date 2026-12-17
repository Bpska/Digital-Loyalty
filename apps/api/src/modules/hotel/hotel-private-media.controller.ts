import { Controller, Get, Param, ParseUUIDPipe, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { createReadStream } from 'node:fs';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { parseByteRange } from '../../common/http/byte-range';
import { HotelPrivateMediaService } from './hotel-private-media.service';

@Controller('business/hotel/private-media')
export class HotelPrivateMediaController {
  constructor(private readonly media: HotelPrivateMediaService) {}
  @Get(':id')
  @RequirePermission('catalogue:read')
  async content(@CurrentPrincipal() principal: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Req() req: FastifyRequest, @Res() reply: FastifyReply) {
    // Guards check live session/membership/assigned staff panel before this lookup.
    reply.header('Cache-Control', 'private, no-store').header('Vary', 'Authorization');
    const file = await this.media.file(principal.businessId!, id);
    reply.header('Content-Type', file.type).header('Content-Length', file.size).header('Accept-Ranges', 'bytes').header('X-Content-Type-Options', 'nosniff');
    const range = parseByteRange(req.headers.range, file.size);
    if (range === false) return reply.code(416).header('Content-Range', `bytes */${file.size}`).removeHeader('Content-Length').send();
    if (range) return reply.code(206).header('Content-Range', `bytes ${range.start}-${range.end}/${file.size}`).header('Content-Length', range.end-range.start+1).send(createReadStream(file.path, range));
    return reply.send(createReadStream(file.path));
  }
}
