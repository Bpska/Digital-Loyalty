jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { CustomerService } from './customer.service';
import { fakeLaneStore } from './lane-store.fake';
import type { PrismaService } from '../../database/prisma.service';
import type { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';

describe('Customer messaging and notifications', () => {
  const user = { id: 'customer-a', name: 'Ananya', phone: null, createdAt: new Date('2026-01-01'), avatarKey: null, email: null };
  const thread = { id: 'thread-1', businessId: 'business-a', customerId: 'customer-a', businessName: 'Pine Cafe', messages: [] as any[] };
  const prisma = {
    user: { findFirst: jest.fn() },
    loyaltyWallet: { findMany: jest.fn() },
    membership: { findMany: jest.fn() },
    auditLog: { findMany: jest.fn(), create: jest.fn() },
    branch: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
    device: { findMany: jest.fn() },
  };
  let service: CustomerService;
  const build = (push?: unknown) => {
    const instance = new CustomerService(prisma as unknown as PrismaService, {} as RedisCacheService, push as any);
    (instance as unknown as { laneStore: unknown }).laneStore = fakeLaneStore([thread]);
    return instance;
  };

  beforeEach(() => {
    jest.resetAllMocks();
    thread.messages = [];
    delete (thread as { type?: string }).type;
    prisma.user.findFirst.mockResolvedValue(user);
    prisma.loyaltyWallet.findMany.mockResolvedValue([{ businessId: 'business-a' }]);
    prisma.membership.findMany.mockResolvedValue([]);
    prisma.branch.findMany.mockResolvedValue([{ businessId: 'business-a', metadata: {}, business: { id: 'business-a', name: 'Pine Cafe', category: 'CAFE' } }]);
    prisma.auditLog.findMany.mockResolvedValue([]);
    prisma.auditLog.create.mockResolvedValue({});
    service = build();
  });

  it('counts incoming customer unread messages, independently of the business inbox', async () => {
    thread.messages = [
      { id: 'a', sender: 'BUSINESS', seen: false },
      { id: 'b', sender: 'BUSINESS', seen: true },
      { id: 'c', sender: 'CUSTOMER', seen: false },
    ];
    const feed = await service.getCustomerChatFeed('customer-a');
    expect(feed.threads[0]!.unreadCount_user).toBe(1);
    await service.markChatThreadSeen('thread-1', { businessId: 'business-a', reader: 'CUSTOMER' });
    expect(thread.messages[0].seen).toBe(true);
    expect(thread.messages[2].seen).toBe(false);
  });

  it('persists image and booking metadata in the same chat store used by the feed', async () => {
    const sent = await service.sendChatMessage('thread-1', { businessId: 'business-a', sender: 'CUSTOMER', text: 'Our table', type: 'image', metadata: { imageUrl: '/uploads/chat/photo.jpg' } });
    expect(sent.message).toMatchObject({ type: 'image', metadata: { imageUrl: '/uploads/chat/photo.jpg' } });
    await service.sendChatMessage('thread-1', { businessId: 'business-a', sender: 'CUSTOMER', text: 'Booking request', type: 'booking_card', metadata: { bookingId: 'booking-1', date: '2026-12-01' } });
    const feed = await service.getCustomerChatFeed('customer-a');
    expect(feed.threads[0]!.type).toBe('booking');
    expect(thread.messages).toHaveLength(2);
    expect(prisma.branch.update).not.toHaveBeenCalled();
  });

  it('denies access to another customer conversation', async () => {
    await expect(service.authorizeChatThread('thread-1', { userId: 'customer-b', sessionId: 'session', platformRole: 'NONE' })).rejects.toThrow('Chat thread not found');
  });

  it('routes a business push notification to the receiving customer conversation', async () => {
    prisma.device.findMany.mockResolvedValue([{ fcmToken: 'device-token' }]);
    const push = { sendToMultipleDevices: jest.fn().mockResolvedValue({ successCount: 1, failureCount: 0 }) };
    service = build(push);
    await service.sendChatMessage('thread-1', { businessId: 'business-a', sender: 'BUSINESS', text: 'Your table is ready' });
    expect(prisma.device.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'customer-a', fcmToken: { not: null } } }));
    expect(push.sendToMultipleDevices).toHaveBeenCalledWith(['device-token'], expect.objectContaining({ data: { type: 'chat', threadId: 'thread-1', businessId: 'business-a', businessName: 'Pine Cafe' } }));
  });

  it('shows targeted image notifications and chats without leaking another user broadcast', async () => {
    thread.messages = [{ id: 'message-1', sender: 'BUSINESS', text: 'Your table is ready', createdAt: '2026-11-01T10:00:00Z', seen: false }];
    prisma.auditLog.findMany.mockImplementation(async ({ where }) => where.action === 'PLATFORM_NOTIFICATION' ? [
      { id: 'global', createdAt: new Date('2026-11-01'), after: { targetType: 'all', title: 'New places', body: 'Explore', imageUrl: '/uploads/notifications/image.png' } },
      { id: 'private', createdAt: new Date('2026-11-01'), after: { targetType: 'user', targetValue: 'customer-b', title: 'Private', body: 'Other account' } },
      { id: 'business', createdAt: new Date('2026-11-01'), after: { targetType: 'business', targetValue: 'business-a', title: 'Your cafe', body: 'Offer' } },
    ] : [{ action: 'customer.notification.read', createdAt: new Date(), after: { notificationId: 'global' } }]);
    const inbox = await service.getCustomerNotifications('customer-a');
    expect(inbox.items.map(n => n.id)).toEqual(expect.arrayContaining(['global', 'business', 'chat:thread-1:message-1']));
    expect(inbox.items.some(n => n.id === 'private')).toBe(false);
    expect(inbox.items.find(n => n.id === 'global')).toMatchObject({ isRead: true, imageUrl: '/uploads/notifications/image.png' });
    expect(inbox.items.find(n => n.type === 'chat')).toMatchObject({ threadId: 'thread-1', deepLink: '/chat/thread/thread-1' });
  });

  it('persists read and clear receipts only for the authenticated account', async () => {
    await service.updateNotificationState('customer-a', 'read', 'chat:thread-1:message-1');
    expect(prisma.auditLog.create).toHaveBeenCalledWith({ data: expect.objectContaining({ actorId: 'customer-a', action: 'customer.notification.read', after: { notificationId: 'chat:thread-1:message-1' } }) });
    await service.updateNotificationState('customer-a', 'clear');
    expect(prisma.auditLog.create).toHaveBeenLastCalledWith({ data: expect.objectContaining({ actorId: 'customer-a', action: 'customer.notification.clear' }) });
  });
});
