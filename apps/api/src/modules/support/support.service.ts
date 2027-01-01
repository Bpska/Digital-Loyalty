import { randomUUID } from 'node:crypto';
import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { decodeMediaImage } from '../../common/media-image';
import { FEEDBACK_CATEGORIES, FeedbackDto, MAX_FEEDBACK_PHOTO_MB } from './feedback.dto';

export const SUPPORT_TEAMS = ['COMMON', 'TECHNICAL', 'PAYMENT'] as const;
export type SupportTeam = (typeof SUPPORT_TEAMS)[number];

export function routeCategoryToTeam(category?: string): SupportTeam {
  const norm = String(category || 'GENERAL').trim().toUpperCase();
  if (norm === 'PAYMENT' || norm === 'BILLING' || norm === 'REFUND') return 'PAYMENT';
  if (norm === 'TECHNICAL' || norm === 'TECH' || norm === 'BUG' || norm === 'API') return 'TECHNICAL';
  return 'COMMON';
}

export function isMinuteInShift(minuteOfDay: number, startMinute: number, endMinute: number): boolean {
  if (endMinute > startMinute) {
    return minuteOfDay >= startMinute && minuteOfDay < endMinute;
  }
  // Overnight shift (e.g. 22:00 -> 06:00 => startMinute 1320, endMinute 360)
  return minuteOfDay >= startMinute || minuteOfDay < endMinute;
}

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  private getCurrentSlotInTimezone(now = new Date(), timezone = 'Asia/Kolkata'): { dayOfWeek: number; minuteOfDay: number } {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(now);
      const wk = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
      const hr = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
      const mn = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
      const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { dayOfWeek: dayMap[wk] ?? now.getUTCDay(), minuteOfDay: hr * 60 + mn };
    } catch {
      return { dayOfWeek: now.getUTCDay(), minuteOfDay: now.getUTCHours() * 60 + now.getUTCMinutes() };
    }
  }

  private async audit(actorId: string, action: string, entityType: string, entityId: string, after: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        actorId,
        sourcePanel: 'MASTER_PANEL',
        action,
        entityType,
        entityId,
        after: after as any,
        requestId: randomUUID(),
      },
    }).catch(() => {});
  }

  async listShifts(team?: string, now = new Date()) {
    const shifts = await this.prisma.supportShift.findMany({
      where: { isActive: true, ...(team ? { team } : {}) },
      orderBy: [{ dayOfWeek: 'asc' }, { startMinute: 'asc' }],
    });

    const userIds = [...new Set(shifts.flatMap((s) => [s.assignedUserId, s.backupUserId].filter(Boolean) as string[]))];
    const users = userIds.length
      ? await this.prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const overlaps: Array<{ team: string; dayOfWeek: number; userId: string; shiftIds: [string, string] }> = [];
    const unfilled = shifts.filter((s) => !s.assignedUserId).map((s) => s.id);
    const coverageGaps: Array<{ team: string; dayOfWeek: number; missingMinutes: number }> = [];

    for (const t of team ? [team] : [...SUPPORT_TEAMS]) {
      for (let d = 0; d < 7; d++) {
        const dayShifts = shifts.filter((s) => s.team === t && s.dayOfWeek === d);
        // Check overlaps for same assignedUserId
        for (let i = 0; i < dayShifts.length; i++) {
          for (let j = i + 1; j < dayShifts.length; j++) {
            const a = dayShifts[i]!;
            const b = dayShifts[j]!;
            if (a.assignedUserId && a.assignedUserId === b.assignedUserId) {
              const overlap =
                isMinuteInShift(a.startMinute, b.startMinute, b.endMinute) ||
                isMinuteInShift(b.startMinute, a.startMinute, a.endMinute);
              if (overlap) {
                overlaps.push({ team: t, dayOfWeek: d, userId: a.assignedUserId, shiftIds: [a.id, b.id] });
              }
            }
          }
        }
        // Check 24h coverage gaps (sample 30-min slots)
        let uncoveredSlots = 0;
        for (let m = 0; m < 1440; m += 30) {
          const covered = shifts.some((s) => {
            if (s.team !== t || !s.assignedUserId) return false;
            if (s.dayOfWeek === d && s.endMinute > s.startMinute) {
              return m >= s.startMinute && m < s.endMinute;
            }
            if (s.dayOfWeek === d && s.endMinute <= s.startMinute) {
              return m >= s.startMinute;
            }
            const prevDay = (d + 6) % 7;
            if (s.dayOfWeek === prevDay && s.endMinute <= s.startMinute) {
              return m < s.endMinute;
            }
            return false;
          });
          if (!covered) uncoveredSlots += 1;
        }
        if (uncoveredSlots > 0) {
          coverageGaps.push({ team: t, dayOfWeek: d, missingMinutes: uncoveredSlots * 30 });
        }
      }
    }

    const slot = this.getCurrentSlotInTimezone(now);
    const enriched = shifts.map((s) => {
      const isOvernight = s.endMinute <= s.startMinute;
      const isScheduledNow =
        (s.dayOfWeek === slot.dayOfWeek && (isOvernight ? slot.minuteOfDay >= s.startMinute : slot.minuteOfDay >= s.startMinute && slot.minuteOfDay < s.endMinute)) ||
        (isOvernight && s.dayOfWeek === (slot.dayOfWeek + 6) % 7 && slot.minuteOfDay < s.endMinute);
      return {
        ...s,
        isOvernight,
        isScheduledNow,
        isLiveAvailable: Boolean(s.assignedUserId && isScheduledNow && s.agentStatus === 'ONLINE'),
        assignedUser: s.assignedUserId ? userMap.get(s.assignedUserId) ?? null : null,
        backupUser: s.backupUserId ? userMap.get(s.backupUserId) ?? null : null,
      };
    });

    return {
      shifts: enriched,
      overlaps,
      unfilledShiftIds: unfilled,
      coverageGaps,
      timezone: 'Asia/Kolkata',
    };
  }

  async createShift(
    actorId: string,
    dto: {
      team: SupportTeam;
      dayOfWeek: number;
      startMinute: number;
      endMinute: number;
      timezone?: string;
      assignedUserId?: string | null;
      backupUserId?: string | null;
      agentStatus?: 'ONLINE' | 'BREAK' | 'OFFLINE';
      notes?: string;
    },
  ) {
    if (!SUPPORT_TEAMS.includes(dto.team)) {
      throw new BadRequestException('Invalid support team');
    }
    const shift = await this.prisma.supportShift.create({
      data: {
        id: randomUUID(),
        team: dto.team,
        dayOfWeek: dto.dayOfWeek,
        startMinute: dto.startMinute,
        endMinute: dto.endMinute,
        timezone: dto.timezone || 'Asia/Kolkata',
        assignedUserId: dto.assignedUserId || null,
        backupUserId: dto.backupUserId || null,
        agentStatus: dto.agentStatus || 'OFFLINE',
        notes: dto.notes?.slice(0, 300) ?? null,
        createdById: actorId,
      },
    });
    await this.audit(actorId, 'SUPPORT_SHIFT_CREATED', 'SupportShift', shift.id, {
      team: shift.team,
      dayOfWeek: shift.dayOfWeek,
      startMinute: shift.startMinute,
      endMinute: shift.endMinute,
      assignedUserId: shift.assignedUserId,
    });
    return shift;
  }

  async updateShift(
    actorId: string,
    id: string,
    dto: {
      assignedUserId?: string | null;
      backupUserId?: string | null;
      agentStatus?: 'ONLINE' | 'BREAK' | 'OFFLINE';
      isActive?: boolean;
      notes?: string;
    },
  ) {
    const existing = await this.prisma.supportShift.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Support shift not found');
    const updated = await this.prisma.supportShift.update({
      where: { id },
      data: {
        ...(dto.assignedUserId !== undefined ? { assignedUserId: dto.assignedUserId || null } : {}),
        ...(dto.backupUserId !== undefined ? { backupUserId: dto.backupUserId || null } : {}),
        ...(dto.agentStatus !== undefined ? { agentStatus: dto.agentStatus } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });
    await this.audit(actorId, 'SUPPORT_SHIFT_UPDATED', 'SupportShift', id, dto as any);
    return updated;
  }

  async deleteShift(actorId: string, id: string) {
    await this.prisma.supportShift.update({ where: { id }, data: { isActive: false } });
    await this.audit(actorId, 'SUPPORT_SHIFT_DELETED', 'SupportShift', id, { isActive: false });
    return { deleted: true };
  }

  async submitCustomerTicket(
    dto: {
      message: string;
      subject?: string;
      category?: string;
      priority?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
    },
    customerUserId?: string,
    now = new Date(),
    submission?: {
      id: string;
      category: FeedbackDto['category'];
      photos: Prisma.SupportTicketPhotoCreateWithoutTicketInput[];
    },
  ) {
    const team = routeCategoryToTeam(dto.category);
    const roster = await this.listShifts(team, now);
    const liveShift = roster.shifts.find((s) => s.isLiveAvailable);
    const assignedUserId = liveShift?.assignedUserId ?? null;
    const status = assignedUserId ? 'ASSIGNED' : 'QUEUED';
    const priority = ['LOW', 'NORMAL', 'HIGH', 'URGENT'].includes(String(dto.priority || '').toUpperCase())
      ? String(dto.priority).toUpperCase()
      : 'NORMAL';
    const slaMinutes = priority === 'URGENT' ? 15 : priority === 'HIGH' ? 30 : 60;
    const ticketNumber = `HL-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const ticket = await this.prisma.supportTicket.create({
      data: {
        id: submission?.id ?? randomUUID(),
        ticketNumber,
        customerUserId: customerUserId || null,
        customerName: dto.customerName?.slice(0, 160) ?? null,
        customerEmail: dto.customerEmail?.slice(0, 320) ?? null,
        customerPhone: dto.customerPhone?.slice(0, 30) ?? null,
        category: submission?.category ?? this.generalSupportCategory(dto.category),
        team,
        priority,
        status,
        subject: (dto.subject || dto.message.slice(0, 80) || 'Customer Support Request').slice(0, 220),
        assignedUserId,
        responseDueAt: new Date(now.getTime() + slaMinutes * 60_000),
        messages: {
          create: {
            id: randomUUID(),
            senderType: 'CUSTOMER',
            senderId: customerUserId || null,
            senderName: dto.customerName || 'Customer',
            body: dto.message,
          },
        },
        ...(submission?.photos.length ? { photos: { create: submission.photos } } : {}),
      },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    return {
      accepted: true,
      ticketId: ticket.ticketNumber,
      id: ticket.id,
      team: ticket.team,
      status: ticket.status,
      liveAgentAvailable: Boolean(assignedUserId),
      replyPending: !assignedUserId,
      message: assignedUserId
        ? `Assigned to ${team} Support agent. Ticket ${ticket.ticketNumber}.`
        : `All ${team} Support agents are currently offline/on break. Your request is queued (${ticket.ticketNumber}) and a reply is pending.`,
      ticket,
    };
  }

  private generalSupportCategory(category?: string) {
    const normalized = String(category || 'GENERAL').trim().toUpperCase().slice(0, 24);
    return FEEDBACK_CATEGORIES.some((value) => value === normalized) ? 'GENERAL' : normalized;
  }

  async submitFeedback(customerUserId: string, dto: FeedbackDto) {
    const existing = () => this.prisma.supportTicket.findFirst({
      where: {
        id: dto.submissionId,
        customerUserId,
        category: { in: [...FEEDBACK_CATEGORIES] },
      },
      select: { id: true, ticketNumber: true },
    });
    const previous = await existing();
    if (previous) return { accepted: true, id: previous.id, ticketId: previous.ticketNumber };

    const photos = (dto.photos ?? []).map((photo) => {
      const { bytes, kind } = decodeMediaImage(photo, MAX_FEEDBACK_PHOTO_MB);
      return { id: randomUUID(), bytes, mimeType: `image/${kind}` };
    });
    const customer = await this.prisma.user.findUnique({
      where: { id: customerUserId },
      select: { name: true },
    });
    try {
      const result = await this.submitCustomerTicket(
        {
          category: dto.category,
          message: dto.message,
          ...(customer ? { customerName: customer.name } : {}),
        },
        customerUserId,
        new Date(),
        { id: dto.submissionId, category: dto.category, photos },
      );
      return { accepted: true, id: result.id, ticketId: result.ticketId };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const repeated = await existing();
        if (repeated) return { accepted: true, id: repeated.id, ticketId: repeated.ticketNumber };
      }
      throw error;
    }
  }

  getCustomerFeedback(customerUserId: string) {
    return this.prisma.supportTicket.findMany({
      where: { customerUserId, category: { in: [...FEEDBACK_CATEGORIES] } },
      select: {
        id: true,
        ticketNumber: true,
        category: true,
        subject: true,
        status: true,
        createdAt: true,
        _count: { select: { photos: true } },
        messages: {
          where: { isInternalNote: false, senderType: { in: ['CUSTOMER', 'STAFF'] } },
          orderBy: { createdAt: 'asc' },
          select: { id: true, senderType: true, body: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async getFeedbackPhoto(ticketId: string, photoId: string) {
    const photo = await this.prisma.supportTicketPhoto.findFirst({
      where: { id: photoId, ticketId, ticket: { category: { in: [...FEEDBACK_CATEGORIES] } } },
      select: { bytes: true, mimeType: true },
    });
    if (!photo) throw new NotFoundException('Feedback photo not found');
    return photo;
  }

  async getCustomerTickets(customerUserId: string) {
    return this.prisma.supportTicket.findMany({
      where: { customerUserId },
      include: {
        messages: {
          where: { isInternalNote: false },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async getCustomerTicketByNumber(ticketNumber: string, customerUserId?: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { ticketNumber },
      include: {
        messages: {
          where: { isInternalNote: false },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Support ticket not found', HttpStatus.NOT_FOUND);
    }
    const isFeedback = FEEDBACK_CATEGORIES.some((category) => category === ticket.category);
    if (ticket.customerUserId ? ticket.customerUserId !== customerUserId : isFeedback) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Support ticket not found', HttpStatus.NOT_FOUND);
    }
    if (ticket.customerUserId) return ticket;
    // A ticket sent without an account can be tracked by number, but shows no personal details.
    const { customerName: _name, customerEmail: _email, customerPhone: _phone, messages: _messages, ...safe } = ticket;
    return { ...safe, subject: 'Support request', messages: [] };
  }

  async getSupervisorOverview(team?: string, now = new Date(), feedbackOnly = false) {
    const [roster, tickets, handovers] = await Promise.all([
      this.listShifts(team, now),
      this.prisma.supportTicket.findMany({
        where: {
          ...(team ? { team } : {}),
          ...(feedbackOnly ? { category: { in: [...FEEDBACK_CATEGORIES] } } : {}),
        },
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
          photos: { select: { id: true } },
        },
        orderBy: [{ createdAt: 'desc' }],
        take: 100,
      }),
      this.prisma.supportShiftHandover.findMany({
        where: { ...(team ? { team } : {}) },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const openStatuses = new Set(['QUEUED', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED']);
    const waitingTickets = tickets.filter((t) => t.status === 'QUEUED' || !t.assignedUserId);
    const overdueTickets = tickets.filter(
      (t) => openStatuses.has(t.status) && !t.firstRespondedAt && t.responseDueAt && t.responseDueAt < now,
    );
    const escalatedTickets = tickets.filter((t) => t.status === 'ESCALATED');
    const onDutyByTeam = SUPPORT_TEAMS.reduce<Record<string, number>>((acc, t) => {
      acc[t] = roster.shifts.filter((s) => s.team === t && s.isLiveAvailable).length;
      return acc;
    }, {});

    return {
      onDutyByTeam,
      coverageGapsCount: roster.coverageGaps.length,
      unfilledShiftsCount: roster.unfilledShiftIds.length,
      overlapsCount: roster.overlaps.length,
      waitingCount: waitingTickets.length,
      overdueCount: overdueTickets.length,
      escalatedCount: escalatedTickets.length,
      roster,
      tickets,
      handovers,
    };
  }

  async assignTicket(actorId: string, id: string, assignedUserId: string | null) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Support ticket not found');
    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: {
        assignedUserId: assignedUserId || null,
        status: assignedUserId ? 'ASSIGNED' : 'QUEUED',
      },
    });
    await this.audit(actorId, 'SUPPORT_TICKET_ASSIGNED', 'SupportTicket', id, { assignedUserId });
    return updated;
  }

  async escalateTicket(
    actorId: string,
    id: string,
    dto: { targetTeam: SupportTeam; reason: string; assignedUserId?: string | null },
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Support ticket not found');
    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: {
        team: dto.targetTeam,
        status: 'ESCALATED',
        escalatedById: actorId,
        escalationReason: dto.reason.slice(0, 400),
        assignedUserId: dto.assignedUserId || null,
        messages: {
          create: {
            id: randomUUID(),
            senderType: 'SYSTEM',
            senderId: actorId,
            senderName: 'System',
            body: `Ticket escalated from ${ticket.team} to ${dto.targetTeam}: ${dto.reason}`,
            isInternalNote: false,
          },
        },
      },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    await this.audit(actorId, 'SUPPORT_TICKET_ESCALATED', 'SupportTicket', id, {
      fromTeam: ticket.team,
      targetTeam: dto.targetTeam,
      reason: dto.reason,
    });
    return updated;
  }

  async replyTicket(actorId: string, actorName: string, id: string, body: string, isInternalNote = false) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Support ticket not found');
    const now = new Date();
    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: {
        status: ticket.status === 'QUEUED' || ticket.status === 'ASSIGNED' ? 'IN_PROGRESS' : ticket.status,
        firstRespondedAt: ticket.firstRespondedAt ?? (isInternalNote ? null : now),
        messages: {
          create: {
            id: randomUUID(),
            senderType: 'STAFF',
            senderId: actorId,
            senderName: actorName || 'Support Agent',
            body,
            isInternalNote,
          },
        },
      },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    return updated;
  }

  async resolveTicket(actorId: string, id: string) {
    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });
    await this.audit(actorId, 'SUPPORT_TICKET_RESOLVED', 'SupportTicket', id, { status: 'RESOLVED' });
    return updated;
  }

  async createHandover(
    actorId: string,
    dto: { team: SupportTeam; toUserId?: string | null; handoverNote: string },
  ) {
    const openTickets = await this.prisma.supportTicket.findMany({
      where: { team: dto.team, status: { in: ['QUEUED', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] } },
      select: { id: true, priority: true, assignedUserId: true },
    });
    const openTicketIds = openTickets.map((t) => t.id);
    const urgentTicketIds = openTickets.filter((t) => t.priority === 'URGENT' || t.priority === 'HIGH').map((t) => t.id);

    if (openTicketIds.length > 0) {
      await this.prisma.supportTicket.updateMany({
        where: { id: { in: openTicketIds } },
        data: {
          assignedUserId: dto.toUserId || null,
          status: dto.toUserId ? 'ASSIGNED' : 'QUEUED',
        },
      });
    }

    const handover = await this.prisma.supportShiftHandover.create({
      data: {
        id: randomUUID(),
        team: dto.team,
        fromUserId: actorId,
        toUserId: dto.toUserId || null,
        handoverNote: dto.handoverNote,
        openTicketIds,
        urgentTicketIds,
      },
    });
    await this.audit(actorId, 'SUPPORT_SHIFT_HANDOVER', 'SupportShiftHandover', handover.id, {
      team: dto.team,
      toUserId: dto.toUserId || null,
      transferredCount: openTicketIds.length,
    });
    return handover;
  }
}
