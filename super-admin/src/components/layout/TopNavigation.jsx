import React, { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { navigation } from './navigation';
import { useAuth } from '../../store/authStore';


export function TopNavigation() {
  const { hasPermission } = useAuth();
  const visible = navigation.filter(item => hasPermission(item.permission));
  const groups = [...new Set(visible.map(item => item.group))];
  const nav = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const close = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type !== 'keydown' && nav.current?.contains(event.target)) return;
      nav.current?.querySelectorAll('details[open]').forEach(menu => {
        menu.open = false;
        if (event.type === 'keydown' && menu.contains(document.activeElement)) menu.querySelector('summary')?.focus();
      });
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  useEffect(() => {
    nav.current?.querySelectorAll('details[open]').forEach(menu => { menu.open = false; });
  }, [location.pathname]);

  return (
    <nav ref={nav} className="master-horizontal-nav" aria-label="Master panel navigation">
      {groups.map(group => (
        <details key={group} className="top-nav-group" onToggle={event => {
          if (event.currentTarget.open) nav.current?.querySelectorAll('details[open]').forEach(menu => {
            if (menu !== event.currentTarget) menu.open = false;
          });
        }}>
          <summary className={visible.some(item => item.group === group && item.path === location.pathname) ? 'active' : ''}>
            {group}<ChevronDown size={15} aria-hidden="true" />
          </summary>
          <div className="top-nav-links">
            {visible.filter(item => item.group === group).map(item => (
              <NavLink key={item.path} to={item.path} className={({ isActive }) => isActive ? 'active' : ''}
                onClick={event => { event.currentTarget.closest('details').open = false; }}>
                <item.icon size={18} aria-hidden="true" /><span>{item.name}</span>
              </NavLink>
            ))}
          </div>
        </details>
      ))}
    </nav>
  );
}
