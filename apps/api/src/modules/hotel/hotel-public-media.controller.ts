import { Controller, Get, Param, ParseUUIDPipe, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { createReadStream } from 'node:fs';
import { Public } from '../../common/auth/public.decorator';
import { parseByteRange } from '../../common/http/byte-range';
import { HotelPrivateMediaService } from './hotel-private-media.service';

@Public()
@Controller('public/hotels/media')
export class HotelPublicMediaController {
  constructor(private readonly media: HotelPrivateMediaService) {}

  @Get(':id')
  async content(@Param('id', ParseUUIDPipe) id: string, @Req() req: FastifyRequest, @Res() reply: FastifyReply) {
    const file = await this.media.publicFile(id);
    reply
      .header('Cache-Control', 'public, max-age=86400')
      .header('Cross-Origin-Resource-Policy', 'cross-origin')
      .header('Content-Type', file.type)
      .header('Content-Length', file.size)
      .header('Accept-Ranges', 'bytes')
      .header('X-Content-Type-Options', 'nosniff');
    const range = parseByteRange(req.headers.range, file.size);
    if (range === false) {
      return reply.code(416).header('Content-Range', `bytes */${file.size}`).removeHeader('Content-Length').send();
    }
    if (range) {
      return reply
        .code(206)
        .header('Content-Range', `bytes ${range.start}-${range.end}/${file.size}`)
        .header('Content-Length', range.end - range.start + 1)
        .send(createReadStream(file.path, range));
    }
    return reply.send(createReadStream(file.path));
  }
}
