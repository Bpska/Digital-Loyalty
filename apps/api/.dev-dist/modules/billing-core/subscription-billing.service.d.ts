import { PrismaService } from "../../database/prisma.service";
/** Without a recurring mandate, only verified receipts can extend a paid period. */
export declare class SubscriptionBillingService {
    private readonly prisma;
    private readonly logger;
    private isRunning;
    constructor(prisma: PrismaService);
    runDailyBillingCycle(): Promise<void>;
}
