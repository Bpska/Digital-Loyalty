import { Prisma } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { AddFolioChargeDto, AddFolioPaymentDto, AssignHotelRoomsDto, CheckInHotelDto, CreateHousekeepingTaskDto, UpdateHousekeepingTaskDto } from './dto/hotel-operations.dto';
export declare class HotelOperationsService {
    private readonly tenants;
    constructor(tenants: TenantPrismaService);
    dashboard(businessId: string, propertyId: string): Promise<{
        property: {
            id: string;
            name: string;
            businessId: string;
            city: string;
            state: string;
        };
        arrivals: ({
            rooms: ({
                assignment: ({
                    room: {
                        number: string;
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        status: import(".prisma/client").$Enums.HotelRoomStatus;
                        propertyId: string;
                        roomTypeId: string;
                        floor: string | null;
                        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                    };
                } & {
                    id: string;
                    businessId: string;
                    status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                    propertyId: string;
                    checkIn: Date;
                    checkOut: Date;
                    bookingId: string;
                    bookingRoomId: string;
                    roomId: string;
                    assignedBy: string;
                    assignedAt: Date;
                    releasedAt: Date | null;
                }) | null;
            } & {
                id: string;
                businessId: string;
                roomTypeId: string;
                bookingId: string;
                ratePlanId: string;
                adults: number;
                childAges: Prisma.JsonValue;
                nightlyBreakdown: Prisma.JsonValue;
                assignedRoomId: string | null;
            })[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: Prisma.Decimal;
            grandTotal: Prisma.Decimal;
            taxTotal: Prisma.Decimal;
            paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
            guestName: string;
            propertyId: string;
            customerUserId: string;
            holdId: string | null;
            quoteId: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            nightsCount: number;
            guestEmail: string | null;
            guestPhone: string;
            arrivalTime: string | null;
            specialRequests: string | null;
            policySnapshot: Prisma.JsonValue;
            priceSnapshot: Prisma.JsonValue;
            roomTotal: Prisma.Decimal;
            feeTotal: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            balanceAmount: Prisma.Decimal;
            advanceAmount: Prisma.Decimal;
            paymentExpiresAt: Date | null;
            cancelledAt: Date | null;
        })[];
        inHouse: ({
            rooms: ({
                assignment: ({
                    room: {
                        number: string;
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        status: import(".prisma/client").$Enums.HotelRoomStatus;
                        propertyId: string;
                        roomTypeId: string;
                        floor: string | null;
                        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                    };
                } & {
                    id: string;
                    businessId: string;
                    status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                    propertyId: string;
                    checkIn: Date;
                    checkOut: Date;
                    bookingId: string;
                    bookingRoomId: string;
                    roomId: string;
                    assignedBy: string;
                    assignedAt: Date;
                    releasedAt: Date | null;
                }) | null;
            } & {
                id: string;
                businessId: string;
                roomTypeId: string;
                bookingId: string;
                ratePlanId: string;
                adults: number;
                childAges: Prisma.JsonValue;
                nightlyBreakdown: Prisma.JsonValue;
                assignedRoomId: string | null;
            })[];
            folio: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelFolioStatus;
                balance: Prisma.Decimal;
                openedAt: Date;
                closedAt: Date | null;
                propertyId: string;
                bookingId: string;
                folioNumber: string;
                chargeTotal: Prisma.Decimal;
                paymentTotal: Prisma.Decimal;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: Prisma.Decimal;
            grandTotal: Prisma.Decimal;
            taxTotal: Prisma.Decimal;
            paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
            guestName: string;
            propertyId: string;
            customerUserId: string;
            holdId: string | null;
            quoteId: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            nightsCount: number;
            guestEmail: string | null;
            guestPhone: string;
            arrivalTime: string | null;
            specialRequests: string | null;
            policySnapshot: Prisma.JsonValue;
            priceSnapshot: Prisma.JsonValue;
            roomTotal: Prisma.Decimal;
            feeTotal: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            balanceAmount: Prisma.Decimal;
            advanceAmount: Prisma.Decimal;
            paymentExpiresAt: Date | null;
            cancelledAt: Date | null;
        })[];
        departures: ({
            rooms: ({
                assignment: ({
                    room: {
                        number: string;
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        status: import(".prisma/client").$Enums.HotelRoomStatus;
                        propertyId: string;
                        roomTypeId: string;
                        floor: string | null;
                        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                    };
                } & {
                    id: string;
                    businessId: string;
                    status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                    propertyId: string;
                    checkIn: Date;
                    checkOut: Date;
                    bookingId: string;
                    bookingRoomId: string;
                    roomId: string;
                    assignedBy: string;
                    assignedAt: Date;
                    releasedAt: Date | null;
                }) | null;
            } & {
                id: string;
                businessId: string;
                roomTypeId: string;
                bookingId: string;
                ratePlanId: string;
                adults: number;
                childAges: Prisma.JsonValue;
                nightlyBreakdown: Prisma.JsonValue;
                assignedRoomId: string | null;
            })[];
            folio: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelFolioStatus;
                balance: Prisma.Decimal;
                openedAt: Date;
                closedAt: Date | null;
                propertyId: string;
                bookingId: string;
                folioNumber: string;
                chargeTotal: Prisma.Decimal;
                paymentTotal: Prisma.Decimal;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: Prisma.Decimal;
            grandTotal: Prisma.Decimal;
            taxTotal: Prisma.Decimal;
            paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
            guestName: string;
            propertyId: string;
            customerUserId: string;
            holdId: string | null;
            quoteId: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            nightsCount: number;
            guestEmail: string | null;
            guestPhone: string;
            arrivalTime: string | null;
            specialRequests: string | null;
            policySnapshot: Prisma.JsonValue;
            priceSnapshot: Prisma.JsonValue;
            roomTotal: Prisma.Decimal;
            feeTotal: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            balanceAmount: Prisma.Decimal;
            advanceAmount: Prisma.Decimal;
            paymentExpiresAt: Date | null;
            cancelledAt: Date | null;
        })[];
        rooms: ({
            roomType: {
                name: string;
            };
            assignments: {
                id: string;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                propertyId: string;
                checkIn: Date;
                checkOut: Date;
                bookingId: string;
                bookingRoomId: string;
                roomId: string;
                assignedBy: string;
                assignedAt: Date;
                releasedAt: Date | null;
            }[];
        } & {
            number: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.HotelRoomStatus;
            propertyId: string;
            roomTypeId: string;
            floor: string | null;
            housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
        })[];
        tasks: ({
            room: {
                number: string;
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.HotelRoomStatus;
                propertyId: string;
                roomTypeId: string;
                floor: string | null;
                housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelHousekeepingTaskStatus;
            notes: string | null;
            propertyId: string;
            bookingId: string | null;
            roomId: string;
            priority: import(".prisma/client").$Enums.HotelHousekeepingPriority;
            taskType: string;
            assignedTo: string | null;
            startedAt: Date | null;
            completedAt: Date | null;
        })[];
        maintenanceTickets: {
            id: string;
            createdAt: Date;
            status: string;
            propertyId: string;
            roomNumber: string;
            issueDescription: string;
            severity: string;
            isOutOfOrder: boolean;
            oooStartDate: Date | null;
            oooEndDate: Date | null;
            reportedBy: string | null;
            resolvedAt: Date | null;
        }[];
        roomChangeTickets: {
            id: string;
            createdAt: Date;
            status: string;
            propertyId: string;
            roomNumber: string;
            issueDescription: string;
            severity: string;
            isOutOfOrder: boolean;
            oooStartDate: Date | null;
            oooEndDate: Date | null;
            reportedBy: string | null;
            resolvedAt: Date | null;
        }[];
        stats: {
            totalRooms: number;
            occupiedRooms: number;
            availableRooms: number;
            vacantRooms: number;
            cleaningRooms: number;
            maintenanceRooms: number;
            todayCheckIns: number;
            todayCheckOuts: number;
            inHouseGuests: number;
            todayBookings: number;
            pendingCheckIns: number;
            pendingCheckOuts: number;
            walkInGuests: number;
            pendingPayments: number;
            pendingPaymentsAmount: number;
            roomChangeRequests: number;
            guestRequests: number;
            receptionNotificationsCount: number;
            todayRevenue: number;
            occupancyPct: number;
            revPar: number;
            adr: number;
            vipGuestsCount: number;
            activeBookingsCount: number;
        };
        notifications: {
            id: string;
            type: string;
            severity: "high" | "medium" | "low";
            title: string;
            message: string;
            time: string;
            actionTab: string;
            actionLabel: string;
        }[];
        revenueDays: {
            day: string;
            revenue: number;
            label: string;
            heightPct: number;
            isPeak: boolean;
        }[];
        recentActivities: {
            id: string;
            title: string;
            desc: string;
            time: string;
            type: string;
        }[];
        recentBookings: ({
            rooms: ({
                assignment: ({
                    room: {
                        roomType: {
                            id: string;
                            createdAt: Date;
                            updatedAt: Date;
                            name: string;
                            isActive: boolean;
                            sort: number;
                            description: string | null;
                            propertyId: string;
                            maxAdults: number;
                            maxChildren: number;
                            maxOccupancy: number;
                            baseOccupancy: number;
                            bedType: string;
                            sizeSqft: number | null;
                            view: string | null;
                            smoking: boolean;
                            totalRooms: number;
                        };
                    } & {
                        number: string;
                        id: string;
                        createdAt: Date;
                        updatedAt: Date;
                        status: import(".prisma/client").$Enums.HotelRoomStatus;
                        propertyId: string;
                        roomTypeId: string;
                        floor: string | null;
                        housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                    };
                } & {
                    id: string;
                    businessId: string;
                    status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                    propertyId: string;
                    checkIn: Date;
                    checkOut: Date;
                    bookingId: string;
                    bookingRoomId: string;
                    roomId: string;
                    assignedBy: string;
                    assignedAt: Date;
                    releasedAt: Date | null;
                }) | null;
            } & {
                id: string;
                businessId: string;
                roomTypeId: string;
                bookingId: string;
                ratePlanId: string;
                adults: number;
                childAges: Prisma.JsonValue;
                nightlyBreakdown: Prisma.JsonValue;
                assignedRoomId: string | null;
            })[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: Prisma.Decimal;
            grandTotal: Prisma.Decimal;
            taxTotal: Prisma.Decimal;
            paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
            guestName: string;
            propertyId: string;
            customerUserId: string;
            holdId: string | null;
            quoteId: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            nightsCount: number;
            guestEmail: string | null;
            guestPhone: string;
            arrivalTime: string | null;
            specialRequests: string | null;
            policySnapshot: Prisma.JsonValue;
            priceSnapshot: Prisma.JsonValue;
            roomTotal: Prisma.Decimal;
            feeTotal: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            balanceAmount: Prisma.Decimal;
            advanceAmount: Prisma.Decimal;
            paymentExpiresAt: Date | null;
            cancelledAt: Date | null;
        })[];
        bookingHistories: ({
            booking: {
                rooms: ({
                    assignment: ({
                        room: {
                            number: string;
                            id: string;
                            createdAt: Date;
                            updatedAt: Date;
                            status: import(".prisma/client").$Enums.HotelRoomStatus;
                            propertyId: string;
                            roomTypeId: string;
                            floor: string | null;
                            housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                        };
                    } & {
                        id: string;
                        businessId: string;
                        status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                        propertyId: string;
                        checkIn: Date;
                        checkOut: Date;
                        bookingId: string;
                        bookingRoomId: string;
                        roomId: string;
                        assignedBy: string;
                        assignedAt: Date;
                        releasedAt: Date | null;
                    }) | null;
                } & {
                    id: string;
                    businessId: string;
                    roomTypeId: string;
                    bookingId: string;
                    ratePlanId: string;
                    adults: number;
                    childAges: Prisma.JsonValue;
                    nightlyBreakdown: Prisma.JsonValue;
                    assignedRoomId: string | null;
                })[];
                guestName: string;
                bookingNumber: string;
            };
        } & {
            id: string;
            createdAt: Date;
            businessId: string;
            reason: string | null;
            actorId: string | null;
            bookingId: string;
            fromStatus: import(".prisma/client").$Enums.HotelBookingStatus | null;
            toStatus: import(".prisma/client").$Enums.HotelBookingStatus;
        })[];
    }>;
    assignRooms(businessId: string, actorId: string, key: string, bookingId: string, dto: AssignHotelRoomsDto): Promise<({
        rooms: ({
            assignment: ({
                room: {
                    number: string;
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    status: import(".prisma/client").$Enums.HotelRoomStatus;
                    propertyId: string;
                    roomTypeId: string;
                    floor: string | null;
                    housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
                };
            } & {
                id: string;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                propertyId: string;
                checkIn: Date;
                checkOut: Date;
                bookingId: string;
                bookingRoomId: string;
                roomId: string;
                assignedBy: string;
                assignedAt: Date;
                releasedAt: Date | null;
            }) | null;
        } & {
            id: string;
            businessId: string;
            roomTypeId: string;
            bookingId: string;
            ratePlanId: string;
            adults: number;
            childAges: Prisma.JsonValue;
            nightlyBreakdown: Prisma.JsonValue;
            assignedRoomId: string | null;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelBookingStatus;
        version: number;
        channel: import(".prisma/client").$Enums.HotelBookingChannel;
        discountTotal: Prisma.Decimal;
        grandTotal: Prisma.Decimal;
        taxTotal: Prisma.Decimal;
        paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
        guestName: string;
        propertyId: string;
        customerUserId: string;
        holdId: string | null;
        quoteId: string;
        bookingNumber: string;
        checkIn: Date;
        checkOut: Date;
        nightsCount: number;
        guestEmail: string | null;
        guestPhone: string;
        arrivalTime: string | null;
        specialRequests: string | null;
        policySnapshot: Prisma.JsonValue;
        priceSnapshot: Prisma.JsonValue;
        roomTotal: Prisma.Decimal;
        feeTotal: Prisma.Decimal;
        paidAmount: Prisma.Decimal;
        balanceAmount: Prisma.Decimal;
        advanceAmount: Prisma.Decimal;
        paymentExpiresAt: Date | null;
        cancelledAt: Date | null;
    }) | null>;
    checkIn(businessId: string, actorId: string, key: string, bookingId: string, dto: CheckInHotelDto): Promise<{
        stay: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            propertyId: string;
            bookingId: string;
            checkedInBy: string;
            checkedInAt: Date;
            checkedOutBy: string | null;
            checkedOutAt: Date | null;
            identityVerified: boolean;
            guestNotes: string | null;
        };
        folio: ({
            payments: {
                id: string;
                createdAt: Date;
                businessId: string;
                method: import(".prisma/client").$Enums.PaymentMethod;
                amount: Prisma.Decimal;
                reference: string | null;
                receivedBy: string;
                folioId: string;
            }[];
            property: {
                name: string;
                gstin: string | null;
            };
            booking: {
                status: import(".prisma/client").$Enums.HotelBookingStatus;
                guestName: string;
                bookingNumber: string;
            };
            charges: {
                type: import(".prisma/client").$Enums.HotelFolioChargeType;
                id: string;
                createdAt: Date;
                businessId: string;
                description: string;
                quantity: Prisma.Decimal;
                unitPrice: Prisma.Decimal;
                taxableValue: Prisma.Decimal;
                sourceType: string | null;
                sourceId: string | null;
                total: Prisma.Decimal;
                taxAmount: Prisma.Decimal;
                postedBy: string;
                voidedAt: Date | null;
                voidedBy: string | null;
                voidReason: string | null;
                folioId: string;
            }[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelFolioStatus;
            balance: Prisma.Decimal;
            openedAt: Date;
            closedAt: Date | null;
            propertyId: string;
            bookingId: string;
            folioNumber: string;
            chargeTotal: Prisma.Decimal;
            paymentTotal: Prisma.Decimal;
        }) | null;
    }>;
    folio(businessId: string, bookingId: string): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            reference: string | null;
            receivedBy: string;
            folioId: string;
        }[];
        property: {
            name: string;
            gstin: string | null;
        };
        booking: {
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            guestName: string;
            bookingNumber: string;
        };
        charges: {
            type: import(".prisma/client").$Enums.HotelFolioChargeType;
            id: string;
            createdAt: Date;
            businessId: string;
            description: string;
            quantity: Prisma.Decimal;
            unitPrice: Prisma.Decimal;
            taxableValue: Prisma.Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            postedBy: string;
            voidedAt: Date | null;
            voidedBy: string | null;
            voidReason: string | null;
            folioId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelFolioStatus;
        balance: Prisma.Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: Prisma.Decimal;
        paymentTotal: Prisma.Decimal;
    }) | null>;
    addCharge(businessId: string, actorId: string, key: string, bookingId: string, dto: AddFolioChargeDto): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            reference: string | null;
            receivedBy: string;
            folioId: string;
        }[];
        property: {
            name: string;
            gstin: string | null;
        };
        booking: {
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            guestName: string;
            bookingNumber: string;
        };
        charges: {
            type: import(".prisma/client").$Enums.HotelFolioChargeType;
            id: string;
            createdAt: Date;
            businessId: string;
            description: string;
            quantity: Prisma.Decimal;
            unitPrice: Prisma.Decimal;
            taxableValue: Prisma.Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            postedBy: string;
            voidedAt: Date | null;
            voidedBy: string | null;
            voidReason: string | null;
            folioId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelFolioStatus;
        balance: Prisma.Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: Prisma.Decimal;
        paymentTotal: Prisma.Decimal;
    }) | null>;
    addPayment(businessId: string, actorId: string, key: string, bookingId: string, dto: AddFolioPaymentDto): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            reference: string | null;
            receivedBy: string;
            folioId: string;
        }[];
        property: {
            name: string;
            gstin: string | null;
        };
        booking: {
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            guestName: string;
            bookingNumber: string;
        };
        charges: {
            type: import(".prisma/client").$Enums.HotelFolioChargeType;
            id: string;
            createdAt: Date;
            businessId: string;
            description: string;
            quantity: Prisma.Decimal;
            unitPrice: Prisma.Decimal;
            taxableValue: Prisma.Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            postedBy: string;
            voidedAt: Date | null;
            voidedBy: string | null;
            voidReason: string | null;
            folioId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelFolioStatus;
        balance: Prisma.Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: Prisma.Decimal;
        paymentTotal: Prisma.Decimal;
    }) | null>;
    checkOut(businessId: string, actorId: string, key: string, bookingId: string): Promise<{
        checkedOut: boolean;
        housekeepingTasks: number;
    }>;
    listFolios(businessId: string, propertyId: string): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            reference: string | null;
            receivedBy: string;
            folioId: string;
        }[];
        booking: {
            id: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            grandTotal: Prisma.Decimal;
            rooms: ({
                assignment: ({
                    room: {
                        number: string;
                        roomType: {
                            name: string;
                        };
                        floor: string | null;
                    };
                } & {
                    id: string;
                    businessId: string;
                    status: import(".prisma/client").$Enums.HotelRoomAssignmentStatus;
                    propertyId: string;
                    checkIn: Date;
                    checkOut: Date;
                    bookingId: string;
                    bookingRoomId: string;
                    roomId: string;
                    assignedBy: string;
                    assignedAt: Date;
                    releasedAt: Date | null;
                }) | null;
            } & {
                id: string;
                businessId: string;
                roomTypeId: string;
                bookingId: string;
                ratePlanId: string;
                adults: number;
                childAges: Prisma.JsonValue;
                nightlyBreakdown: Prisma.JsonValue;
                assignedRoomId: string | null;
            })[];
            guestName: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            guestPhone: string;
            paidAmount: Prisma.Decimal;
            balanceAmount: Prisma.Decimal;
        };
        charges: {
            type: import(".prisma/client").$Enums.HotelFolioChargeType;
            id: string;
            createdAt: Date;
            businessId: string;
            description: string;
            quantity: Prisma.Decimal;
            unitPrice: Prisma.Decimal;
            taxableValue: Prisma.Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            postedBy: string;
            voidedAt: Date | null;
            voidedBy: string | null;
            voidReason: string | null;
            folioId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelFolioStatus;
        balance: Prisma.Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: Prisma.Decimal;
        paymentTotal: Prisma.Decimal;
    })[]>;
    tasks(businessId: string, propertyId: string): Promise<({
        room: {
            roomType: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                isActive: boolean;
                sort: number;
                description: string | null;
                propertyId: string;
                maxAdults: number;
                maxChildren: number;
                maxOccupancy: number;
                baseOccupancy: number;
                bedType: string;
                sizeSqft: number | null;
                view: string | null;
                smoking: boolean;
                totalRooms: number;
            };
        } & {
            number: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.HotelRoomStatus;
            propertyId: string;
            roomTypeId: string;
            floor: string | null;
            housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelHousekeepingTaskStatus;
        notes: string | null;
        propertyId: string;
        bookingId: string | null;
        roomId: string;
        priority: import(".prisma/client").$Enums.HotelHousekeepingPriority;
        taskType: string;
        assignedTo: string | null;
        startedAt: Date | null;
        completedAt: Date | null;
    })[]>;
    createTask(businessId: string, actorId: string, dto: CreateHousekeepingTaskDto): Promise<{
        room: {
            roomType: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                isActive: boolean;
                sort: number;
                description: string | null;
                propertyId: string;
                maxAdults: number;
                maxChildren: number;
                maxOccupancy: number;
                baseOccupancy: number;
                bedType: string;
                sizeSqft: number | null;
                view: string | null;
                smoking: boolean;
                totalRooms: number;
            };
        } & {
            number: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.HotelRoomStatus;
            propertyId: string;
            roomTypeId: string;
            floor: string | null;
            housekeepingStatus: import(".prisma/client").$Enums.HousekeepingStatus;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelHousekeepingTaskStatus;
        notes: string | null;
        propertyId: string;
        bookingId: string | null;
        roomId: string;
        priority: import(".prisma/client").$Enums.HotelHousekeepingPriority;
        taskType: string;
        assignedTo: string | null;
        startedAt: Date | null;
        completedAt: Date | null;
    }>;
    updateTask(businessId: string, actorId: string, key: string, id: string, dto: UpdateHousekeepingTaskDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        status: import(".prisma/client").$Enums.HotelHousekeepingTaskStatus;
        notes: string | null;
        propertyId: string;
        bookingId: string | null;
        roomId: string;
        priority: import(".prisma/client").$Enums.HotelHousekeepingPriority;
        taskType: string;
        assignedTo: string | null;
        startedAt: Date | null;
        completedAt: Date | null;
    }>;
    private folioTx;
    private openFolio;
    private mutate;
    private invalid;
    private notFound;
}
