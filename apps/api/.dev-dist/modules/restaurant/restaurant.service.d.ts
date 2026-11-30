import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateRestaurantOrderDto, OpenTableDto, ProvisionRestaurantDto, UpdateKitchenStatusDto } from './dto/restaurant.dto';
import type { AttachModifierGroupDto, CreateModifierGroupDto, MergeSessionDto, TransferTableDto, UpsertRecipeDto } from './dto/restaurant-admin.dto';
import type { CreateZReportDto } from './dto/restaurant-erp.dto';
export declare class RestaurantService {
    private readonly db;
    constructor(db: TenantPrismaService);
    resolveBranchId(tx: Prisma.TransactionClient, businessId: string, branchId?: string): Promise<string>;
    provision(businessId: string, dto: ProvisionRestaurantDto): Promise<{
        tables: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            status: import(".prisma/client").$Enums.DiningTableStatus;
            branchId: string;
            code: string;
            area: string | null;
            capacity: number;
            positionX: number | null;
            positionY: number | null;
        }[];
        stations: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            branchId: string;
            printerConfig: Prisma.JsonValue;
        }[];
        sessions: {
            id: string;
            businessId: string;
            status: import(".prisma/client").$Enums.TableSessionStatus;
            branchId: string;
            openedBy: string;
            closedBy: string | null;
            openedAt: Date;
            closedAt: Date | null;
            guestCount: number;
            tableId: string;
        }[];
    }>;
    setup(businessId: string, branchId?: string): Promise<{
        tables: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            status: import(".prisma/client").$Enums.DiningTableStatus;
            branchId: string;
            code: string;
            area: string | null;
            capacity: number;
            positionX: number | null;
            positionY: number | null;
        }[];
        stations: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            branchId: string;
            printerConfig: Prisma.JsonValue;
        }[];
        sessions: {
            id: string;
            businessId: string;
            status: import(".prisma/client").$Enums.TableSessionStatus;
            branchId: string;
            openedBy: string;
            closedBy: string | null;
            openedAt: Date;
            closedAt: Date | null;
            guestCount: number;
            tableId: string;
        }[];
    }>;
    private setupWithin;
    listTables(businessId: string, branchId?: string): Promise<{
        status: string;
        activeSession: {
            id: string;
            businessId: string;
            status: import(".prisma/client").$Enums.TableSessionStatus;
            branchId: string;
            openedBy: string;
            closedBy: string | null;
            openedAt: Date;
            closedAt: Date | null;
            guestCount: number;
            tableId: string;
        } | null;
        activeOrder: {
            id: string;
            documentId: string;
            kotId: string;
            openedAt: string;
            time: string;
            guestCount: number;
            customerId: string | null;
            customerName: any;
            customerPhone: any;
            orderSource: string;
            items: {
                id: string;
                variantId: string;
                name: string;
                qty: number;
                price: number;
                total: number;
            }[];
            subtotal: number;
            tax: number;
            discountAmount: number;
            couponCode: any;
            total: number;
        } | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        branchId: string;
        code: string;
        area: string | null;
        capacity: number;
        positionX: number | null;
        positionY: number | null;
    }[]>;
    createTable(businessId: string, dto: {
        name: string;
        code?: string;
        capacity?: number;
        area?: string;
        branchId?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        status: import(".prisma/client").$Enums.DiningTableStatus;
        branchId: string;
        code: string;
        area: string | null;
        capacity: number;
        positionX: number | null;
        positionY: number | null;
    }>;
    updateTableStatus(businessId: string, tableId: string, status: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        status: import(".prisma/client").$Enums.DiningTableStatus;
        branchId: string;
        code: string;
        area: string | null;
        capacity: number;
        positionX: number | null;
        positionY: number | null;
    }>;
    settleBill(businessId: string, actorId: string, dto: any): Promise<{
        success: boolean;
        invoiceNo: any;
    }>;
    listBills(businessId: string, branchId?: string): Promise<{
        id: any;
        invoiceNo: any;
        date: any;
        time: any;
        createdAt: any;
        tableName: string;
        area: string;
        customerId: any;
        customerPhone: string;
        customerName: string;
        subtotal: number;
        discountAmount: number;
        taxableAmount: number;
        gstRate: number;
        gstAmount: number;
        cgstAmount: number;
        sgstAmount: number;
        grandTotal: number;
        paymentMode: string;
        items: any;
    }[]>;
    updateTable(businessId: string, tableId: string, dto: {
        name?: string;
        code?: string;
        capacity?: number;
        area?: string;
        status?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        status: import(".prisma/client").$Enums.DiningTableStatus;
        branchId: string;
        code: string;
        area: string | null;
        capacity: number;
        positionX: number | null;
        positionY: number | null;
    }>;
    deleteTable(businessId: string, tableId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        businessId: string;
        status: import(".prisma/client").$Enums.DiningTableStatus;
        branchId: string;
        code: string;
        area: string | null;
        capacity: number;
        positionX: number | null;
        positionY: number | null;
    }>;
    getTableQr(businessId: string, tableId: string): Promise<{
        tableId: string;
        tableCode: string;
        tableName: string;
        capacity: number;
        area: string | null;
        status: import(".prisma/client").$Enums.DiningTableStatus;
        orderUrl: string;
        qrPayload: string;
    }>;
    openTable(businessId: string, actorId: string, tableId: string, dto: OpenTableDto): Promise<{
        id: string;
        businessId: string;
        status: import(".prisma/client").$Enums.TableSessionStatus;
        branchId: string;
        openedBy: string;
        closedBy: string | null;
        openedAt: Date;
        closedAt: Date | null;
        guestCount: number;
        tableId: string;
    }>;
    closeTable(businessId: string, actorId: string, sessionId: string): Promise<{
        closed: boolean;
    }>;
    createOrder(businessId: string, actorId: string, idempotencyKey: string, dto: CreateRestaurantOrderDto): Promise<{
        lines: {
            taxRate: Prisma.Decimal;
            id: string;
            businessId: string;
            cgst: Prisma.Decimal;
            sgst: Prisma.Decimal;
            igst: Prisma.Decimal;
            cess: Prisma.Decimal;
            hsnSac: string | null;
            mrp: Prisma.Decimal | null;
            variantId: string;
            batchId: string | null;
            qty: Prisma.Decimal;
            unitId: string;
            unitPrice: Prisma.Decimal;
            discount: Prisma.Decimal;
            baseQty: Prisma.Decimal;
            taxableValue: Prisma.Decimal;
            lineTotal: Prisma.Decimal;
            modifiers: Prisma.JsonValue;
            kitchenStatus: import(".prisma/client").$Enums.KitchenLineStatus | null;
            note: string | null;
            documentId: string;
        }[];
    } & {
        idempotencyKey: string;
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.SalesDocumentStatus;
        version: number;
        branchId: string;
        terminalId: string | null;
        docType: import(".prisma/client").$Enums.SalesDocumentType;
        docNo: string | null;
        channel: import(".prisma/client").$Enums.SalesChannel;
        customerId: string | null;
        diningTableId: string | null;
        tableSessionId: string | null;
        placeOfSupply: string;
        subtotal: Prisma.Decimal;
        discountTotal: Prisma.Decimal;
        taxableTotal: Prisma.Decimal;
        cgst: Prisma.Decimal;
        sgst: Prisma.Decimal;
        igst: Prisma.Decimal;
        cess: Prisma.Decimal;
        roundOff: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
        paidTotal: Prisma.Decimal;
        balanceDue: Prisma.Decimal;
        calculationVersion: number;
        createdBy: string;
        finalizedAt: Date | null;
    }>;
    priceOrderWithin(tx: Prisma.TransactionClient, businessId: string, dto: Pick<CreateRestaurantOrderDto, 'branchId' | 'placeOfSupply' | 'lines' | 'couponCode'>): Promise<{
        prepared: {
            line: {
                variantId: string;
                unitId: string;
                quantity: string;
                modifierIds?: string[];
                note?: string;
            };
            variant: {
                item: {
                    taxRate: {
                        id: string;
                        name: string;
                        businessId: string | null;
                        cess: Prisma.Decimal;
                        rate: Prisma.Decimal;
                        effectiveFrom: Date;
                        effectiveTo: Date | null;
                        isExempt: boolean;
                    } | null;
                    category: {
                        id: string;
                        name: string;
                        isActive: boolean;
                        businessId: string;
                        details: Prisma.JsonValue;
                        parentId: string | null;
                    } | null;
                    baseUnit: {
                        id: string;
                        name: string;
                        businessId: string;
                        code: string;
                        decimalPlaces: number;
                    };
                } & {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    name: string;
                    isActive: boolean;
                    businessId: string;
                    version: number;
                    kind: import(".prisma/client").$Enums.ItemKind;
                    baseUnitId: string;
                    categoryId: string | null;
                    taxRateId: string | null;
                    hsnSac: string | null;
                    mrp: Prisma.Decimal | null;
                    priceIncludesTax: boolean;
                    tracksStock: boolean;
                    sellsByWeight: boolean;
                    isVeg: boolean | null;
                    kitchenStationId: string | null;
                    requiresPrescription: boolean;
                    drugSchedule: string | null;
                    tracksBatches: boolean;
                    tracksExpiry: boolean;
                    shortName: string | null;
                    brand: string | null;
                    tracksSerial: boolean;
                    mrpEnforced: boolean;
                    isSwitchEligible: boolean;
                    switchHeadline: string | null;
                    switchCons: Prisma.JsonValue | null;
                    switchPros: Prisma.JsonValue | null;
                    switchApproved: boolean;
                    switchRejectionReason: string | null;
                    switchUpdatedBy: string | null;
                    switchUpdatedAt: Date | null;
                };
                conversions: {
                    id: string;
                    businessId: string;
                    variantId: string;
                    unitId: string;
                    factorToBase: Prisma.Decimal;
                    isPurchaseUnit: boolean;
                    isSalesUnit: boolean;
                }[];
                prices: {
                    id: string;
                    businessId: string;
                    branchId: string | null;
                    channel: import(".prisma/client").$Enums.SalesChannel | null;
                    variantId: string;
                    validFrom: Date;
                    priceListId: string;
                    unitId: string;
                    price: Prisma.Decimal;
                    validTo: Date | null;
                }[];
            } & {
                id: string;
                name: string;
                businessId: string;
                sku: string;
                barcode: string | null;
                itemId: string;
                attributes: Prisma.JsonValue;
            };
            selected: {
                id: string;
                name: string;
                isActive: boolean;
                businessId: string;
                ingredientVariantId: string | null;
                priceDelta: Prisma.Decimal;
                ingredientQty: Prisma.Decimal | null;
                groupId: string;
            }[];
            qty: Prisma.Decimal;
            baseQty: Prisma.Decimal;
            unitPrice: Prisma.Decimal;
            tax: import("../billing-core/tax-calculator").TaxResult;
        }[];
        coupon: import("../phase7/coupon.rules").BusinessCoupon | null;
        couponAmount: Prisma.Decimal;
    }>;
    createOrderWithin(tx: Prisma.TransactionClient, businessId: string, actorId: string, idempotencyKey: string, dto: CreateRestaurantOrderDto, customerId?: string): Promise<{
        lines: {
            taxRate: Prisma.Decimal;
            id: string;
            businessId: string;
            cgst: Prisma.Decimal;
            sgst: Prisma.Decimal;
            igst: Prisma.Decimal;
            cess: Prisma.Decimal;
            hsnSac: string | null;
            mrp: Prisma.Decimal | null;
            variantId: string;
            batchId: string | null;
            qty: Prisma.Decimal;
            unitId: string;
            unitPrice: Prisma.Decimal;
            discount: Prisma.Decimal;
            baseQty: Prisma.Decimal;
            taxableValue: Prisma.Decimal;
            lineTotal: Prisma.Decimal;
            modifiers: Prisma.JsonValue;
            kitchenStatus: import(".prisma/client").$Enums.KitchenLineStatus | null;
            note: string | null;
            documentId: string;
        }[];
    } & {
        idempotencyKey: string;
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.SalesDocumentStatus;
        version: number;
        branchId: string;
        terminalId: string | null;
        docType: import(".prisma/client").$Enums.SalesDocumentType;
        docNo: string | null;
        channel: import(".prisma/client").$Enums.SalesChannel;
        customerId: string | null;
        diningTableId: string | null;
        tableSessionId: string | null;
        placeOfSupply: string;
        subtotal: Prisma.Decimal;
        discountTotal: Prisma.Decimal;
        taxableTotal: Prisma.Decimal;
        cgst: Prisma.Decimal;
        sgst: Prisma.Decimal;
        igst: Prisma.Decimal;
        cess: Prisma.Decimal;
        roundOff: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
        paidTotal: Prisma.Decimal;
        balanceDue: Prisma.Decimal;
        calculationVersion: number;
        createdBy: string;
        finalizedAt: Date | null;
    }>;
    sendToKitchen(businessId: string, actorId: string, documentId: string): Promise<{
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.KitchenTicketStatus;
        branchId: string;
        tableSessionId: string | null;
        createdBy: string;
        documentId: string;
        notes: string | null;
        stationId: string;
        sequence: number;
        acceptedAt: Date | null;
        readyAt: Date | null;
        servedAt: Date | null;
    }[]>;
    sendToKitchenWithin(tx: Prisma.TransactionClient, businessId: string, actorId: string, documentId: string): Promise<{
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.KitchenTicketStatus;
        branchId: string;
        tableSessionId: string | null;
        createdBy: string;
        documentId: string;
        notes: string | null;
        stationId: string;
        sequence: number;
        acceptedAt: Date | null;
        readyAt: Date | null;
        servedAt: Date | null;
    }[]>;
    kitchen(businessId: string, branchId: string, includeCompleted?: boolean): Promise<{
        tableId: string | null;
        tableCode: any;
        tableNumber: any;
        customerId: string | null;
        customerName: any;
        customerPhone: any;
        orderSource: string;
        total: Prisma.Decimal | undefined;
        orderNumber: string;
        lines: {
            quantity: Prisma.Decimal;
            id: string;
            businessId: string;
            status: import(".prisma/client").$Enums.KitchenLineStatus;
            qty: Prisma.Decimal;
            modifiers: Prisma.JsonValue;
            note: string | null;
            ticketId: string;
            salesLineId: string;
            itemName: string;
        }[];
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.KitchenTicketStatus;
        branchId: string;
        tableSessionId: string | null;
        createdBy: string;
        documentId: string;
        notes: string | null;
        stationId: string;
        sequence: number;
        acceptedAt: Date | null;
        readyAt: Date | null;
        servedAt: Date | null;
    }[]>;
    updateTicket(businessId: string, ticketId: string, dto: UpdateKitchenStatusDto): Promise<{
        id: string;
        createdAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.KitchenTicketStatus;
        branchId: string;
        tableSessionId: string | null;
        createdBy: string;
        documentId: string;
        notes: string | null;
        stationId: string;
        sequence: number;
        acceptedAt: Date | null;
        readyAt: Date | null;
        servedAt: Date | null;
    }>;
    createModifierGroup(businessId: string, dto: CreateModifierGroupDto): Promise<{
        modifiers: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            ingredientVariantId: string | null;
            priceDelta: Prisma.Decimal;
            ingredientQty: Prisma.Decimal | null;
            groupId: string;
        }[];
        id: string;
        name: string;
        isActive: boolean;
        businessId: string;
        selectionMode: import(".prisma/client").$Enums.ModifierSelectionMode;
        minSelections: number;
        maxSelections: number;
        isRequired: boolean;
    }>;
    attachModifierGroup(businessId: string, itemId: string, dto: AttachModifierGroupDto): Promise<{
        id: string;
        businessId: string;
        sortOrder: number;
        itemId: string;
        groupId: string;
    }>;
    upsertRecipe(businessId: string, dto: UpsertRecipeDto): Promise<{
        lines: {
            id: string;
            businessId: string;
            qty: Prisma.Decimal;
            unitId: string;
            recipeId: string;
            ingredientVariantId: string;
            wastagePct: Prisma.Decimal;
        }[];
        id: string;
        isActive: boolean;
        businessId: string;
        version: number;
        itemId: string;
        yieldQty: Prisma.Decimal;
    }>;
    transferTable(businessId: string, sessionId: string, dto: TransferTableDto): Promise<{
        sessionId: string;
        tableId: string;
    }>;
    mergeSession(businessId: string, targetSessionId: string, dto: MergeSessionDto): Promise<{
        targetSessionId: string;
        mergedSessionId: string;
    }>;
    moveTableOrder(businessId: string, sourceTableId: string, targetTableId: string): Promise<{
        moved: boolean;
        sourceTableId: string;
        targetTableId: string;
    }>;
    mergeTableOrders(businessId: string, sourceTableId: string, targetTableId: string): Promise<{
        merged: boolean;
        sourceTableId: string;
        targetTableId: string;
    }>;
    getRecipes(businessId: string): Promise<{
        item: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            businessId: string;
            version: number;
            kind: import(".prisma/client").$Enums.ItemKind;
            baseUnitId: string;
            categoryId: string | null;
            taxRateId: string | null;
            hsnSac: string | null;
            mrp: Prisma.Decimal | null;
            priceIncludesTax: boolean;
            tracksStock: boolean;
            sellsByWeight: boolean;
            isVeg: boolean | null;
            kitchenStationId: string | null;
            requiresPrescription: boolean;
            drugSchedule: string | null;
            tracksBatches: boolean;
            tracksExpiry: boolean;
            shortName: string | null;
            brand: string | null;
            tracksSerial: boolean;
            mrpEnforced: boolean;
            isSwitchEligible: boolean;
            switchHeadline: string | null;
            switchCons: Prisma.JsonValue | null;
            switchPros: Prisma.JsonValue | null;
            switchApproved: boolean;
            switchRejectionReason: string | null;
            switchUpdatedBy: string | null;
            switchUpdatedAt: Date | null;
        } | null;
        lines: {
            id: string;
            businessId: string;
            qty: Prisma.Decimal;
            unitId: string;
            recipeId: string;
            ingredientVariantId: string;
            wastagePct: Prisma.Decimal;
        }[];
        id: string;
        isActive: boolean;
        businessId: string;
        version: number;
        itemId: string;
        yieldQty: Prisma.Decimal;
    }[]>;
    getErpOutbox(businessId: string, branchId?: string): Promise<{
        id: string;
        createdAt: Date;
        businessId: string | null;
        status: import(".prisma/client").$Enums.OutboxStatus;
        eventType: string;
        version: number;
        branchId: string | null;
        aggregateId: string;
        payload: Prisma.JsonValue;
        attempts: number;
        availableAt: Date;
        deliveredAt: Date | null;
        lastError: string | null;
        occurredAt: Date;
    }[]>;
    retryErpOutbox(businessId: string, eventId: string): Promise<{
        id: string;
        createdAt: Date;
        businessId: string | null;
        status: import(".prisma/client").$Enums.OutboxStatus;
        eventType: string;
        version: number;
        branchId: string | null;
        aggregateId: string;
        payload: Prisma.JsonValue;
        attempts: number;
        availableAt: Date;
        deliveredAt: Date | null;
        lastError: string | null;
        occurredAt: Date;
    }>;
    getGlSummary(businessId: string, branchId?: string): Promise<{
        date: string;
        orderCount: number;
        grossSales: string;
        taxableSales: string;
        totalTaxes: string;
        discounts: string;
        cgst: string;
        sgst: string;
        igst: string;
        cess: string;
        journalLines: {
            code: string;
            name: string;
            type: string;
            amount: string;
            glClass: string;
        }[];
        isBalanced: boolean;
    }>;
    createZReport(businessId: string, actorId: string, dto: CreateZReportDto): Promise<{
        zReportId: string;
        branchId: string;
        closedBy: string;
        openingFloat: string;
        countedCash: string;
        expectedCash: string;
        variance: string;
        orderCount: number;
        grossSales: string;
        taxableSales: string;
        totalTaxes: string;
        notes: string | null;
        journalVoucher: {
            code: string;
            name: string;
            type: string;
            amount: string;
            glClass: string;
        }[];
        timestamp: string;
    }>;
    generateUpiQr(businessId: string, branchId: string, amount: string, tableCode?: string, orderId?: string): {
        upiUri: string;
        amount: string;
        transactionRef: string;
        tableCode: string | null;
        payeeVpa: string;
        payeeName: string;
    };
    getDashboardAnalytics(businessId: string, branchId?: string): Promise<{
        business: {
            id: string;
            name: string;
            category: string;
        };
        branch: {
            id: string;
            name: string;
            city: string;
        } | null;
        kpis: {
            todaySales: number;
            yesterdaySales: number;
            thisWeekSales: number;
            allTimeSales: number;
            salesGrowthPct: number;
            sparkline7d: number[];
            todayOrders: number;
            yesterdayOrders: number;
            thisWeekOrders: number;
            allTimeOrders: number;
            ordersGrowthPct: number;
            totalCustomers: number;
            customersGrowthPct: number;
            todayAov: number;
            allTimeAov: number;
            aovGrowthPct: number;
            tableOccupancyPct: number;
            occupiedTables: number;
            availableTables: number;
            reservedTables: number;
            totalTables: number;
            activeMenuItems: number;
            availableMenuItems: number;
            allMenuAvailable: boolean;
            categoryCount: number;
        };
        dailySalesSeries: {
            today: {
                hour: string;
                shortHour: string;
                sales: number;
                orders: number;
            }[];
            yesterday: {
                hour: string;
                shortHour: string;
                sales: number;
                orders: number;
            }[];
            allTime: {
                hour: string;
                shortHour: string;
                sales: number;
                orders: number;
            }[];
        };
        categorySales: {
            today: {
                total: number;
                items: {
                    name: string;
                    amount: number;
                    pct: number;
                }[];
            };
            thisWeek: {
                total: number;
                items: {
                    name: string;
                    amount: number;
                    pct: number;
                }[];
            };
            allTime: {
                total: number;
                items: {
                    name: string;
                    amount: number;
                    pct: number;
                }[];
            };
            menuShare: {
                name: string;
                count: number;
                amount: number;
                pct: number;
            }[];
        };
        glance: {
            today: {
                grossSales: number;
                netRevenue: number;
                discountGiven: number;
                totalExpenses: number;
                grossProfit: number;
                profitMarginPct: number;
            };
            thisWeek: {
                grossSales: number;
                netRevenue: number;
                discountGiven: number;
                totalExpenses: number;
                grossProfit: number;
                profitMarginPct: number;
            };
            allTime: {
                grossSales: number;
                netRevenue: number;
                discountGiven: number;
                totalExpenses: number;
                grossProfit: number;
                profitMarginPct: number;
            };
        };
        topSellingItems: {
            today: {
                qty: number;
                revenue: number;
                id: string;
                name: string;
                category: string;
                isVeg: boolean;
                imageUrl: string;
                orders: number;
            }[];
            thisWeek: {
                qty: number;
                revenue: number;
                id: string;
                name: string;
                category: string;
                isVeg: boolean;
                imageUrl: string;
                orders: number;
            }[];
            allTime: {
                qty: number;
                revenue: number;
                id: string;
                name: string;
                category: string;
                isVeg: boolean;
                imageUrl: string;
                orders: number;
            }[];
            catalogueFallback: {
                id: string;
                name: string;
                category: string;
                isVeg: boolean;
                imageUrl: string;
                orders: number;
                qty: number;
                revenue: number;
            }[];
        };
        ordersByType: {
            today: {
                total: number;
                dineIn: {
                    count: number;
                    pct: number;
                };
                takeaway: {
                    count: number;
                    pct: number;
                };
                delivery: {
                    count: number;
                    pct: number;
                };
            };
            thisWeek: {
                total: number;
                dineIn: {
                    count: number;
                    pct: number;
                };
                takeaway: {
                    count: number;
                    pct: number;
                };
                delivery: {
                    count: number;
                    pct: number;
                };
            };
            allTime: {
                total: number;
                dineIn: {
                    count: number;
                    pct: number;
                };
                takeaway: {
                    count: number;
                    pct: number;
                };
                delivery: {
                    count: number;
                    pct: number;
                };
            };
        };
        peakHours: {
            today: {
                label: string;
                topLabel: string;
                botLabel: string;
                start: number;
                end: number;
                orders: number;
            }[];
            allTime: {
                label: string;
                topLabel: string;
                botLabel: string;
                start: number;
                end: number;
                orders: number;
            }[];
        };
        weeklySalesTrend: {
            thisWeek: {
                day: string;
                date: string;
                sales: number;
                orders: number;
            }[];
            lastWeek: {
                day: string;
                date: string;
                sales: number;
                orders: number;
            }[];
            last30Days: {
                day: string;
                date: string;
                sales: number;
                orders: number;
            }[];
        };
        inventoryAlerts: {
            id: string;
            name: string;
            category: string;
            onHand: number;
            unit: string;
            status: string;
        }[];
        recentOrders: {
            id: string;
            orderNo: string;
            fullDocNo: string;
            type: string;
            tableName: string | null;
            amount: number;
            status: string;
            createdAt: string;
            itemSummary: string;
            rank: number;
        }[];
    }>;
}
