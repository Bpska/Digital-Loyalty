import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import { isMinuteInShift, routeCategoryToTeam, SupportService } from './support.service';

describe('24/7 Customer Support Staffing, Routing & Handover (Integration)', () => {
  const prisma = new PrismaService();
  const support = new SupportService(prisma);

  const actorId = randomUUID();
  const agentA = randomUUID();
  const agentB = randomUUID();
  const customerId = randomUUID();
  const createdShiftIds: string[] = [];
  const createdTicketIds: string[] = [];
  const createdHandoverIds: string[] = [];

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    if (createdHandoverIds.length) {
      await prisma.supportShiftHandover.deleteMany({ where: { id: { in: createdHandoverIds } } }).catch(() => {});
    }
    if (createdTicketIds.length) {
      await prisma.supportTicket.deleteMany({ where: { id: { in: createdTicketIds } } }).catch(() => {});
    }
    if (createdShiftIds.length) {
      await prisma.supportShift.deleteMany({ where: { id: { in: createdShiftIds } } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('supports overnight shifts, detects coverage gaps, queues offline requests, routes payment issues, and preserves history across handovers', async () => {
    // 1. Overnight shift helper check (22:00 -> 06:00)
    expect(isMinuteInShift(23 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(isMinuteInShift(2 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(isMinuteInShift(12 * 60, 22 * 60, 6 * 60)).toBe(false);

    // 2. Create an overnight shift on PAYMENT (currently OFFLINE) -> coverage gaps still exist for other hours/days
    const offlineShift = await support.createShift(actorId, {
      team: 'PAYMENT',
      dayOfWeek: 1,
      startMinute: 22 * 60,
      endMinute: 6 * 60,
      assignedUserId: agentA,
      agentStatus: 'OFFLINE',
    });
    createdShiftIds.push(offlineShift.id);

    const roster = await support.listShifts('PAYMENT');
    expect(roster.coverageGaps.length).toBeGreaterThan(0);

    // 3. Customer submits a PAYMENT issue while all staff are offline -> QUEUED, replyPending: true
    expect(routeCategoryToTeam('PAYMENT')).toBe('PAYMENT');
    const offlineRes = await support.submitCustomerTicket(
      {
        category: 'PAYMENT',
        priority: 'URGENT',
        subject: 'Double charge on subscription',
        message: 'My UPI payment was debited twice.',
        customerName: 'Riya',
      },
      customerId,
    );
    createdTicketIds.push(offlineRes.id);
    expect(offlineRes.team).toBe('PAYMENT');
    expect(offlineRes.status).toBe('QUEUED');
    expect(offlineRes.liveAgentAvailable).toBe(false);
    expect(offlineRes.replyPending).toBe(true);

    // 4. Escalate/transfer ticket to TECHNICAL and verify customer still sees the same ticketNumber & preserved history
    await support.escalateTicket(actorId, offlineRes.id, {
      targetTeam: 'TECHNICAL',
      reason: 'Gateway webhook trace needed',
    });
    const tracked = await support.getCustomerTicketByNumber(offlineRes.ticketId, customerId);
    expect(tracked.team).toBe('TECHNICAL');
    expect(tracked.status).toBe('ESCALATED');
    expect(tracked.messages.length).toBe(2); // original customer message + system escalation entry

    // 5. Shift handover transfers open/urgent tickets to agentB
    const handover = await support.createHandover(agentA, {
      team: 'TECHNICAL',
      toUserId: agentB,
      handoverNote: 'Handing over urgent escalated payment webhook ticket to night shift.',
    });
    createdHandoverIds.push(handover.id);
    expect(handover.openTicketIds).toContain(offlineRes.id);

    const afterHandover = await prisma.supportTicket.findUniqueOrThrow({ where: { id: offlineRes.id } });
    expect(afterHandover.assignedUserId).toBe(agentB);
    expect(afterHandover.status).toBe('ASSIGNED');
  });

  it('delivers feedback and its photo to Common Support and shows only public replies to its owner', async () => {
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aO4cAAAAASUVORK5CYII=';
    const submission = {
      submissionId: randomUUID(),
      category: 'SUGGESTION' as const,
      message: 'Please remember my last nearby filter.',
      photos: [`data:image/png;base64,${png}`],
    };
    createdTicketIds.push(submission.submissionId);

    const receipt = await support.submitFeedback(customerId, submission);
    expect(await support.submitFeedback(customerId, submission)).toEqual(receipt);
    const queue = await support.getSupervisorOverview('COMMON', new Date(), true);
    const ticket = queue.tickets.find((item) => item.id === receipt.id)!;
    expect(ticket.category).toBe('SUGGESTION');
    expect(ticket.messages[0]?.body).toBe(submission.message);
    expect(ticket.photos).toHaveLength(1);
    expect(Object.keys(ticket.photos[0]!)).toEqual(['id']);
    const photo = await support.getFeedbackPhoto(ticket.id, ticket.photos[0]!.id);
    expect(photo.mimeType).toBe('image/png');
    expect(Buffer.from(photo.bytes).toString('base64')).toBe(png);
    await expect(support.getFeedbackPhoto(randomUUID(), ticket.photos[0]!.id)).rejects.toThrow('not found');
    await expect(support.getCustomerTicketByNumber(receipt.ticketId)).rejects.toThrow('not found');
    expect(await support.getCustomerFeedback(randomUUID())).toEqual([]);

    await support.replyTicket(agentA, 'Support agent', ticket.id, 'Internal review', true);
    await support.replyTicket(agentA, 'Support agent', ticket.id, 'Thanks for the suggestion!');
    const history = await support.getCustomerFeedback(customerId);
    const thread = history.find((item) => item.id === ticket.id)!;
    expect(thread._count.photos).toBe(1);
    expect(thread.messages.map((message) => message.body)).toEqual([
      submission.message,
      'Thanks for the suggestion!',
    ]);
  });
});
