import { GstExportType } from '@prisma/client';
import { FinalizeSaleDto } from '../sales/dto/finalize-sale.dto';
export declare class RegisterOfflineTerminalDto {
    branchId: string;
    terminalId: string;
    deviceId: string;
    label: string;
}
export declare class OfflineOperationDto {
    clientOperationId: string;
    operationType: string;
    occurredAt: string;
    payload: FinalizeSaleDto;
}
export declare class SyncOfflineDto {
    offlineTerminalId: string;
    terminalSecret: string;
    operations: OfflineOperationDto[];
}
export declare class GenerateGstExportDto {
    type: GstExportType;
    from: string;
    to: string;
}
export declare class ConfigureLoyaltyDto {
    name?: string;
    earnPointsPerRupee?: string;
    redemptionValuePerPoint?: string;
    minRedeemPoints?: number;
    maxRedeemPercent?: string;
    pointsValidityDays?: number;
    config?: Record<string, unknown>;
}
export declare class AdjustLoyaltyDto {
    customerId: string;
    points: number;
    reason: string;
}
export declare class RedeemLoyaltyDto {
    customerId: string;
    points: number;
    sourceId: string;
    invoiceTotal: string;
}
