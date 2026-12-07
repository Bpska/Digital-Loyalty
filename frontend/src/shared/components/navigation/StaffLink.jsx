import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { staffCanNavigate } from '@/shared/auth/staffAccess';

function GrantedLink({ component: Component, to, ...props }) {
  const panel = useAuthStore(state => state.user?.staffPanel);
  const path = typeof to === 'string' ? to : to?.pathname;
  if (panel && path?.startsWith('/') && !staffCanNavigate(panel, path)) return null;
  return <Component to={to} {...props} />;
}
export function StaffLink(props) { return <GrantedLink component={Link} {...props} />; }
export function StaffNavLink(props) { return <GrantedLink component={NavLink} {...props} />; }
