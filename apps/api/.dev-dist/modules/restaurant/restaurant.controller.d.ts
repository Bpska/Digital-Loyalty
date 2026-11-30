import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateRestaurantOrderDto, CreateTableDto, OpenTableDto, ProvisionRestaurantDto, UpdateKitchenStatusDto, UpdateTableDto, UpdateTableStatusDto } from './dto/restaurant.dto';
import { RestaurantService } from './restaurant.service';
import { AttachModifierGroupDto, CreateModifierGroupDto, MergeSessionDto, TransferTableDto, UpsertRecipeDto } from './dto/restaurant-admin.dto';
import { CreateZReportDto } from './dto/restaurant-erp.dto';
export declare class RestaurantController {
    private readonly service;
    constructor(service: RestaurantService);
    provision(p: AuthPrincipal, dto: ProvisionRestaurantDto): Promise<{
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
            printerConfig: import("@prisma/client/runtime/library").JsonValue;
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
    setup(p: AuthPrincipal, branchId?: string): Promise<{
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
            printerConfig: import("@prisma/client/runtime/library").JsonValue;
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
    dashboard(p: AuthPrincipal, branchId?: string): Promise<{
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
    listTables(p: AuthPrincipal, branchId?: string): Promise<{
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
    createTable(p: AuthPrincipal, dto: CreateTableDto): Promise<{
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
    updateTableStatus(p: AuthPrincipal, tableId: string, dto: UpdateTableStatusDto): Promise<{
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
    updateTable(p: AuthPrincipal, tableId: string, dto: UpdateTableDto): Promise<{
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
    deleteTable(p: AuthPrincipal, tableId: string): Promise<{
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
    getTableQr(p: AuthPrincipal, tableId: string): Promise<{
        tableId: string;
        tableCode: string;
        tableName: string;
        capacity: number;
        area: string | null;
        status: import(".prisma/client").$Enums.DiningTableStatus;
        orderUrl: string;
        qrPayload: string;
    }>;
    open(p: AuthPrincipal, tableId: string, dto: OpenTableDto): Promise<{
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
    close(p: AuthPrincipal, sessionId: string): Promise<{
        closed: boolean;
    }>;
    settleBill(p: AuthPrincipal, dto: any): Promise<{
        success: boolean;
        invoiceNo: any;
    }>;
    listBills(p: AuthPrincipal, branchId?: string): Promise<{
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
    order(p: AuthPrincipal, key: string, dto: CreateRestaurantOrderDto): Promise<{
        lines: {
            taxRate: import("@prisma/client/runtime/library").Decimal;
            id: string;
            businessId: string;
            cgst: import("@prisma/client/runtime/library").Decimal;
            sgst: import("@prisma/client/runtime/library").Decimal;
            igst: import("@prisma/client/runtime/library").Decimal;
            cess: import("@prisma/client/runtime/library").Decimal;
            hsnSac: string | null;
            mrp: import("@prisma/client/runtime/library").Decimal | null;
            variantId: string;
            batchId: string | null;
            qty: import("@prisma/client/runtime/library").Decimal;
            unitId: string;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            baseQty: import("@prisma/client/runtime/library").Decimal;
            taxableValue: import("@prisma/client/runtime/library").Decimal;
            lineTotal: import("@prisma/client/runtime/library").Decimal;
            modifiers: import("@prisma/client/runtime/library").JsonValue;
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
        subtotal: import("@prisma/client/runtime/library").Decimal;
        discountTotal: import("@prisma/client/runtime/library").Decimal;
        taxableTotal: import("@prisma/client/runtime/library").Decimal;
        cgst: import("@prisma/client/runtime/library").Decimal;
        sgst: import("@prisma/client/runtime/library").Decimal;
        igst: import("@prisma/client/runtime/library").Decimal;
        cess: import("@prisma/client/runtime/library").Decimal;
        roundOff: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        balanceDue: import("@prisma/client/runtime/library").Decimal;
        calculationVersion: number;
        createdBy: string;
        finalizedAt: Date | null;
    }>;
    kot(p: AuthPrincipal, id: string): Promise<{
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
    kitchen(p: AuthPrincipal, branchId?: string, includeCompleted?: string): Promise<{
        tableId: string | null;
        tableCode: any;
        tableNumber: any;
        customerId: string | null;
        customerName: any;
        customerPhone: any;
        orderSource: string;
        total: import("@prisma/client/runtime/library").Decimal | undefined;
        orderNumber: string;
        lines: {
            quantity: import("@prisma/client/runtime/library").Decimal;
            id: string;
            businessId: string;
            status: import(".prisma/client").$Enums.KitchenLineStatus;
            qty: import("@prisma/client/runtime/library").Decimal;
            modifiers: import("@prisma/client/runtime/library").JsonValue;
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
    status(p: AuthPrincipal, id: string, dto: UpdateKitchenStatusDto): Promise<{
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
    modifierGroup(p: AuthPrincipal, dto: CreateModifierGroupDto): Promise<{
        modifiers: {
            id: string;
            name: string;
            isActive: boolean;
            businessId: string;
            ingredientVariantId: string | null;
            priceDelta: import("@prisma/client/runtime/library").Decimal;
            ingredientQty: import("@prisma/client/runtime/library").Decimal | null;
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
    attachGroup(p: AuthPrincipal, itemId: string, dto: AttachModifierGroupDto): Promise<{
        id: string;
        businessId: string;
        sortOrder: number;
        itemId: string;
        groupId: string;
    }>;
    recipes(p: AuthPrincipal): Promise<{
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
            mrp: import("@prisma/client/runtime/library").Decimal | null;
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
            switchCons: import("@prisma/client/runtime/library").JsonValue | null;
            switchPros: import("@prisma/client/runtime/library").JsonValue | null;
            switchApproved: boolean;
            switchRejectionReason: string | null;
            switchUpdatedBy: string | null;
            switchUpdatedAt: Date | null;
        } | null;
        lines: {
            id: string;
            businessId: string;
            qty: import("@prisma/client/runtime/library").Decimal;
            unitId: string;
            recipeId: string;
            ingredientVariantId: string;
            wastagePct: import("@prisma/client/runtime/library").Decimal;
        }[];
        id: string;
        isActive: boolean;
        businessId: string;
        version: number;
        itemId: string;
        yieldQty: import("@prisma/client/runtime/library").Decimal;
    }[]>;
    recipe(p: AuthPrincipal, dto: UpsertRecipeDto): Promise<{
        lines: {
            id: string;
            businessId: string;
            qty: import("@prisma/client/runtime/library").Decimal;
            unitId: string;
            recipeId: string;
            ingredientVariantId: string;
            wastagePct: import("@prisma/client/runtime/library").Decimal;
        }[];
        id: string;
        isActive: boolean;
        businessId: string;
        version: number;
        itemId: string;
        yieldQty: import("@prisma/client/runtime/library").Decimal;
    }>;
    transfer(p: AuthPrincipal, sessionId: string, dto: TransferTableDto): Promise<{
        sessionId: string;
        tableId: string;
    }>;
    merge(p: AuthPrincipal, sessionId: string, dto: MergeSessionDto): Promise<{
        targetSessionId: string;
        mergedSessionId: string;
    }>;
    moveTableOrder(p: AuthPrincipal, tableId: string, dto: TransferTableDto): Promise<{
        moved: boolean;
        sourceTableId: string;
        targetTableId: string;
    }>;
    mergeTableOrders(p: AuthPrincipal, tableId: string, dto: TransferTableDto): Promise<{
        merged: boolean;
        sourceTableId: string;
        targetTableId: string;
    }>;
    erpOutbox(p: AuthPrincipal, branchId?: string): Promise<{
        id: string;
        createdAt: Date;
        businessId: string | null;
        status: import(".prisma/client").$Enums.OutboxStatus;
        eventType: string;
        version: number;
        branchId: string | null;
        aggregateId: string;
        payload: import("@prisma/client/runtime/library").JsonValue;
        attempts: number;
        availableAt: Date;
        deliveredAt: Date | null;
        lastError: string | null;
        occurredAt: Date;
    }[]>;
    retryOutbox(p: AuthPrincipal, id: string): Promise<{
        id: string;
        createdAt: Date;
        businessId: string | null;
        status: import(".prisma/client").$Enums.OutboxStatus;
        eventType: string;
        version: number;
        branchId: string | null;
        aggregateId: string;
        payload: import("@prisma/client/runtime/library").JsonValue;
        attempts: number;
        availableAt: Date;
        deliveredAt: Date | null;
        lastError: string | null;
        occurredAt: Date;
    }>;
    glSummary(p: AuthPrincipal, branchId?: string): Promise<{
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
    zReport(p: AuthPrincipal, dto: CreateZReportDto): Promise<{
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
    upiQr(p: AuthPrincipal, amount: string, branchId?: string, tableCode?: string, orderId?: string): {
        upiUri: string;
        amount: string;
        transactionRef: string;
        tableCode: string | null;
        payeeVpa: string;
        payeeName: string;
    };
}
