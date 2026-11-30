import { PrismaService } from '../../database/prisma.service';
/**
 * Dunning workflow: proactively handles PAST_DUE subscriptions.
 *
 * Schedule:
 *  Day 0 (immediate) → Payment failure → subscription becomes PAST_DUE (done by BillingService)
 *  Day 3             → First reminder email/WhatsApp
 *  Day 7             → Second reminder + grace warning
 *  Day 14            → Suspend business (status = SUSPENDED)
 *  Day 30            → Terminate subscription (status = CANCELLED)
 */
export declare class DunningService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    /** Runs every 6 hours to catch any newly lapsed subscriptions. */
    runDunning(): Promise<void>;
    private sendReminder;
    private suspend;
    private terminate;
}
