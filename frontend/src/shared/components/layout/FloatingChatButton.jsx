import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { staffCanNavigate } from '@/shared/auth/staffAccess';
import { useLaneBadges } from '@/shared/notifications/useLaneBadges';
import LaneBadge from './LaneBadge';

/** Lane Chat one tap away on every page. Sits below fixed action bars so it never covers them. */
export default function FloatingChatButton({ className = '' }) {
  const { pathname } = useLocation();
  const panel = useAuthStore((state) => state.user?.staffPanel);
  const { chat } = useLaneBadges();
  if (pathname.endsWith('/lane-chat') || !staffCanNavigate(panel, '/lane-chat')) return null;
  return (
    <Link to="/lane-chat" aria-label="Lane Chat" title="Lane Chat" className={`fixed bottom-5 right-4 z-20 grid h-14 w-14 place-items-center rounded-full border border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.28)] ${className}`} style={{ backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, #ffffff)' }}>
      <MessageCircle className="h-6 w-6" />
      <LaneBadge count={chat} label="unread messages" />
    </Link>
  );
}
