/** An in-memory stand-in for LaneStore, for the chat unit tests. */
export function fakeLaneStore(threads: any[] = [], statuses: any[] = []) {
  const find = (id: string) => threads.find((thread) => thread.id === id) ?? null;
  const store = {
    threads,
    statusList: statuses,
    threadsForBusiness: async (businessId: string) => threads.filter((thread) => thread.businessId === businessId),
    threadsForCustomer: async (customerId?: string) => threads.filter((thread) => thread.customerId === customerId),
    thread: async (id: string) => find(id),
    addMessage: async (threadId: string, _businessId: string, message: any) => {
      const thread = find(threadId);
      thread.messages.push(message);
      if (message.type === 'booking_card') thread.type = 'booking';
    },
    markSeen: async (threadId: string, reader: string) => {
      const other = reader === 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER';
      const unread = find(threadId).messages.filter((message: any) => message.sender === other && !message.seen);
      for (const message of unread) message.seen = true;
      return unread.length;
    },
    statuses: async (now: Date, businessId?: string) => store.statusList.filter((status) => new Date(status.expiresAt) > now && (!businessId || status.businessId === businessId)),
    removeExpiredStatuses: async (now: Date) => {
      const expired = store.statusList.filter((status) => new Date(status.expiresAt) <= now);
      store.statusList = store.statusList.filter((status) => new Date(status.expiresAt) > now);
      return expired.map((status) => status.mediaUrl ?? null);
    },
    liveStatusMedia: async () => store.statusList.map((status) => status.mediaUrl).filter(Boolean),
    campaigns: async () => [] as any[],
  };
  return store;
}
