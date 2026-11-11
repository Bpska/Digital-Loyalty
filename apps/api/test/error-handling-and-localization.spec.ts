// apps/api/test/error-handling-and-localization.spec.ts
import { HttpStatus } from '@nestjs/common';
import { GlobalExceptionFilter } from '../src/common/http/global-exception.filter';
import { DomainException } from '../src/common/errors/domain.exception';
import { ErrorCode } from '../src/common/errors/error-codes';
import { Prisma } from '@prisma/client';

describe('HeyLane Unified Error Handling & Localization Engine', () => {
  let filter: GlobalExceptionFilter;
  let mockResponse: any;
  let mockRequest: any;
  let mockHost: any;

  beforeEach(() => {
    filter = new GlobalExceptionFilter();
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };
    mockRequest = {
      method: 'POST',
      url: '/api/v1/customer/checkins',
      headers: {},
      context: { requestId: 'req_test_12345678' },
    };
    mockHost = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
        getResponse: () => mockResponse,
      }),
    };
  });

  it('translates DomainException into standard RFC envelope with supportRef', () => {
    const error = new DomainException(
      ErrorCode.HL_PTS_001,
      'Insufficient points',
      HttpStatus.BAD_REQUEST,
      { required: 500, actual: 200 }
    );

    filter.catch(error, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockResponse.send).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: 'HL-PTS-001',
          supportRef: 'HL-PTS-001-req_test',
          requestId: 'req_test_12345678',
          details: { required: 500, actual: 200 },
          retryable: false,
        }),
      })
    );
  });

  it('returns Hindi localized message when Accept-Language is hi', () => {
    mockRequest.headers['accept-language'] = 'hi';
    const error = new DomainException(
      ErrorCode.HL_PTS_001,
      'Insufficient points',
      HttpStatus.BAD_REQUEST
    );

    filter.catch(error, mockHost);

    expect(mockResponse.send).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          message: 'इस पास को रिडीम करने के लिए आपके पास पर्याप्त अंक नहीं हैं।',
        }),
      })
    );
  });

  it('returns Odia localized message when Accept-Language is or-IN', () => {
    mockRequest.headers['accept-language'] = 'or-IN';
    const error = new DomainException(
      ErrorCode.HL_PTS_001,
      'Insufficient points',
      HttpStatus.BAD_REQUEST
    );

    filter.catch(error, mockHost);

    expect(mockResponse.send).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          message: 'ଏହି ପାସ୍ ପାଇବା ପାଇଁ ଆପଣଙ୍କ ପାଖରେ ଯଥେଷ୍ଟ ପଏଣ୍ଟ ନାହିଁ।',
        }),
      })
    );
  });

  it('maps Prisma P2002 unique constraint to 409 Conflict with retryable status', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '5.0.0',
      meta: { target: ['user_id', 'business_id'] },
    });

    filter.catch(prismaError, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(mockResponse.send).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: 'HL-PTS-002',
          details: { target: ['user_id', 'business_id'] },
        }),
      })
    );
  });

  it('maps Prisma P2025 record not found to 404', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '5.0.0',
    });

    filter.catch(prismaError, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(mockResponse.send).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: 'RESOURCE_NOT_FOUND',
        }),
      })
    );
  });
});
