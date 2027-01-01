import { useEffect } from 'react';
import { create } from 'zustand';
import { apiClient } from '@/shared/api/client';

const POLL_MS = 10000;
const store = create(() => ({ chat: 0, vibe: 0 }));
let users = 0;
let timer;

async function refresh() {
  if (document.visibilityState !== 'visible') return;
  try {
    const response = await apiClient.get('/customer/chat/badges');
    const data = response?.data ?? response;
    store.setState({ chat: Number(data?.chat) || 0, vibe: Number(data?.vibe) || 0 });
  } catch { /* A login without chat access simply shows no counts. */ }
}

/** Unread chats and unanswered reviews. One shared poll, however many places show the counts. */
export function useLaneBadges() {
  useEffect(() => {
    users += 1;
    if (users === 1) { void refresh(); timer = setInterval(refresh, POLL_MS); }
    return () => { users -= 1; if (!users) { clearInterval(timer); store.setState({ chat: 0, vibe: 0 }); } };
  }, []);
  return store();
}
