import type { AuthPrincipal } from '../../common/http/request-context';
import { AddFolioChargeDto, AddFolioPaymentDto, AssignHotelRoomsDto, CheckInHotelDto, CreateHousekeepingTaskDto, UpdateHousekeepingTaskDto } from './dto/hotel-operations.dto';
import { HotelOperationsService } from './hotel-operations.service';
export declare class HotelOperationsController {
    private readonly service;
    constructor(service: HotelOperationsService);
    private key;
    dashboard(p: AuthPrincipal, propertyId: string): Promise<{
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
                childAges: import("@prisma/client/runtime/library").JsonValue;
                nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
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
            discountTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
            taxTotal: import("@prisma/client/runtime/library").Decimal;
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
            policySnapshot: import("@prisma/client/runtime/library").JsonValue;
            priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
            roomTotal: import("@prisma/client/runtime/library").Decimal;
            feeTotal: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            balanceAmount: import("@prisma/client/runtime/library").Decimal;
            advanceAmount: import("@prisma/client/runtime/library").Decimal;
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
                childAges: import("@prisma/client/runtime/library").JsonValue;
                nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
                assignedRoomId: string | null;
            })[];
            folio: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelFolioStatus;
                balance: import("@prisma/client/runtime/library").Decimal;
                openedAt: Date;
                closedAt: Date | null;
                propertyId: string;
                bookingId: string;
                folioNumber: string;
                chargeTotal: import("@prisma/client/runtime/library").Decimal;
                paymentTotal: import("@prisma/client/runtime/library").Decimal;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
            taxTotal: import("@prisma/client/runtime/library").Decimal;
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
            policySnapshot: import("@prisma/client/runtime/library").JsonValue;
            priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
            roomTotal: import("@prisma/client/runtime/library").Decimal;
            feeTotal: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            balanceAmount: import("@prisma/client/runtime/library").Decimal;
            advanceAmount: import("@prisma/client/runtime/library").Decimal;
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
                childAges: import("@prisma/client/runtime/library").JsonValue;
                nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
                assignedRoomId: string | null;
            })[];
            folio: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                businessId: string;
                status: import(".prisma/client").$Enums.HotelFolioStatus;
                balance: import("@prisma/client/runtime/library").Decimal;
                openedAt: Date;
                closedAt: Date | null;
                propertyId: string;
                bookingId: string;
                folioNumber: string;
                chargeTotal: import("@prisma/client/runtime/library").Decimal;
                paymentTotal: import("@prisma/client/runtime/library").Decimal;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
            taxTotal: import("@prisma/client/runtime/library").Decimal;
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
            policySnapshot: import("@prisma/client/runtime/library").JsonValue;
            priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
            roomTotal: import("@prisma/client/runtime/library").Decimal;
            feeTotal: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            balanceAmount: import("@prisma/client/runtime/library").Decimal;
            advanceAmount: import("@prisma/client/runtime/library").Decimal;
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
                childAges: import("@prisma/client/runtime/library").JsonValue;
                nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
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
            discountTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
            taxTotal: import("@prisma/client/runtime/library").Decimal;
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
            policySnapshot: import("@prisma/client/runtime/library").JsonValue;
            priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
            roomTotal: import("@prisma/client/runtime/library").Decimal;
            feeTotal: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            balanceAmount: import("@prisma/client/runtime/library").Decimal;
            advanceAmount: import("@prisma/client/runtime/library").Decimal;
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
                    childAges: import("@prisma/client/runtime/library").JsonValue;
                    nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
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
    assign(p: AuthPrincipal, key: string, id: string, dto: AssignHotelRoomsDto): Promise<({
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
            childAges: import("@prisma/client/runtime/library").JsonValue;
            nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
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
        discountTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        taxTotal: import("@prisma/client/runtime/library").Decimal;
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
        policySnapshot: import("@prisma/client/runtime/library").JsonValue;
        priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
        roomTotal: import("@prisma/client/runtime/library").Decimal;
        feeTotal: import("@prisma/client/runtime/library").Decimal;
        paidAmount: import("@prisma/client/runtime/library").Decimal;
        balanceAmount: import("@prisma/client/runtime/library").Decimal;
        advanceAmount: import("@prisma/client/runtime/library").Decimal;
        paymentExpiresAt: Date | null;
        cancelledAt: Date | null;
    }) | null>;
    checkin(p: AuthPrincipal, key: string, id: string, dto: CheckInHotelDto): Promise<{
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
                amount: import("@prisma/client/runtime/library").Decimal;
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
                quantity: import("@prisma/client/runtime/library").Decimal;
                unitPrice: import("@prisma/client/runtime/library").Decimal;
                taxableValue: import("@prisma/client/runtime/library").Decimal;
                sourceType: string | null;
                sourceId: string | null;
                total: import("@prisma/client/runtime/library").Decimal;
                taxAmount: import("@prisma/client/runtime/library").Decimal;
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
            balance: import("@prisma/client/runtime/library").Decimal;
            openedAt: Date;
            closedAt: Date | null;
            propertyId: string;
            bookingId: string;
            folioNumber: string;
            chargeTotal: import("@prisma/client/runtime/library").Decimal;
            paymentTotal: import("@prisma/client/runtime/library").Decimal;
        }) | null;
    }>;
    listFolios(p: AuthPrincipal, propertyId: string): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client/runtime/library").Decimal;
            reference: string | null;
            receivedBy: string;
            folioId: string;
        }[];
        booking: {
            id: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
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
                childAges: import("@prisma/client/runtime/library").JsonValue;
                nightlyBreakdown: import("@prisma/client/runtime/library").JsonValue;
                assignedRoomId: string | null;
            })[];
            guestName: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            guestPhone: string;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            balanceAmount: import("@prisma/client/runtime/library").Decimal;
        };
        charges: {
            type: import(".prisma/client").$Enums.HotelFolioChargeType;
            id: string;
            createdAt: Date;
            businessId: string;
            description: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            taxableValue: import("@prisma/client/runtime/library").Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: import("@prisma/client/runtime/library").Decimal;
            taxAmount: import("@prisma/client/runtime/library").Decimal;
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
        balance: import("@prisma/client/runtime/library").Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: import("@prisma/client/runtime/library").Decimal;
        paymentTotal: import("@prisma/client/runtime/library").Decimal;
    })[]>;
    folio(p: AuthPrincipal, id: string): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client/runtime/library").Decimal;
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
            quantity: import("@prisma/client/runtime/library").Decimal;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            taxableValue: import("@prisma/client/runtime/library").Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: import("@prisma/client/runtime/library").Decimal;
            taxAmount: import("@prisma/client/runtime/library").Decimal;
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
        balance: import("@prisma/client/runtime/library").Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: import("@prisma/client/runtime/library").Decimal;
        paymentTotal: import("@prisma/client/runtime/library").Decimal;
    }) | null>;
    charge(p: AuthPrincipal, key: string, id: string, dto: AddFolioChargeDto): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client/runtime/library").Decimal;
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
            quantity: import("@prisma/client/runtime/library").Decimal;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            taxableValue: import("@prisma/client/runtime/library").Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: import("@prisma/client/runtime/library").Decimal;
            taxAmount: import("@prisma/client/runtime/library").Decimal;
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
        balance: import("@prisma/client/runtime/library").Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: import("@prisma/client/runtime/library").Decimal;
        paymentTotal: import("@prisma/client/runtime/library").Decimal;
    }) | null>;
    payment(p: AuthPrincipal, key: string, id: string, dto: AddFolioPaymentDto): Promise<({
        payments: {
            id: string;
            createdAt: Date;
            businessId: string;
            method: import(".prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client/runtime/library").Decimal;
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
            quantity: import("@prisma/client/runtime/library").Decimal;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            taxableValue: import("@prisma/client/runtime/library").Decimal;
            sourceType: string | null;
            sourceId: string | null;
            total: import("@prisma/client/runtime/library").Decimal;
            taxAmount: import("@prisma/client/runtime/library").Decimal;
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
        balance: import("@prisma/client/runtime/library").Decimal;
        openedAt: Date;
        closedAt: Date | null;
        propertyId: string;
        bookingId: string;
        folioNumber: string;
        chargeTotal: import("@prisma/client/runtime/library").Decimal;
        paymentTotal: import("@prisma/client/runtime/library").Decimal;
    }) | null>;
    checkout(p: AuthPrincipal, key: string, id: string): Promise<{
        checkedOut: boolean;
        housekeepingTasks: number;
    }>;
    tasks(p: AuthPrincipal, propertyId: string): Promise<({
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
    createTask(p: AuthPrincipal, dto: CreateHousekeepingTaskDto): Promise<{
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
    task(p: AuthPrincipal, key: string, id: string, dto: UpdateHousekeepingTaskDto): Promise<{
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
}
