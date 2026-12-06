import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Menu,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Bot,
  UserCog,
} from "lucide-react";
import { useAuth } from "../../store/authStore";
import { useControl } from "../../store/controlStore";
import { navigation } from "./navigation";
export const TopBar = ({ pageTitle, onMenu, mobileOpen = false, navigationLayout = 'side', onNavigationLayoutChange }) => {
  const { user, logout, hasPermission } = useAuth();
  const { overview, error, refresh, loading } = useControl();
  const [search, setSearch] = useState("");
  const [focus, setFocus] = useState(false);
  const navigate = useNavigate();
  const matches = navigation.filter((item) =>
    hasPermission(item.permission) && item.name.toLowerCase().includes(search.toLowerCase()),
  );
  const healthy = !error && overview?.health?.status === "ok";
  return (
    <header className="master-topbar" aria-label="Master panel top bar">
      <div className="topbar-location">
        {navigationLayout === 'top' && (
          <Link to="/dashboard" className="topbar-brand" aria-label="HeyLane Master Panel home">
            <img src="/heylane-mark.svg" alt="" /><strong>HeyLane</strong>
          </Link>
        )}
        <button
          className="mobile-menu icon-action"
          onClick={onMenu}
          aria-label="Open navigation"
          aria-controls="master-sidebar"
          aria-expanded={mobileOpen}
        >
          <Menu size={21} />
        </button>
        <span>Workspace</span>
        <span className="breadcrumb-divider">/</span>
        <strong>{pageTitle}</strong>
      </div>
      <div className="topbar-actions">
        <label className="navigation-layout-control">
          <span>Navigation</span>
          <select aria-label="Navigation layout" value={navigationLayout}
            onChange={event => onNavigationLayoutChange?.(event.target.value)}>
            <option value="side">Side menu</option>
            <option value="top">Top menu</option>
          </select>
        </label>
        <div className="command-search">
          <Search size={17} />
          <input
            aria-label="Search panel pages"
            placeholder="Find a page..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setTimeout(() => setFocus(false), 150)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && matches[0]) {
                navigate(matches[0].path);
                setSearch("");
                setFocus(false);
              }
              if (event.key === "Escape") setFocus(false);
            }}
          />
          {focus && (
            <div className="command-results">
              {matches.length ? (
                matches.map((item) => (
                  <button
                    key={item.path}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      navigate(item.path);
                      setSearch("");
                      setFocus(false);
                    }}
                  >
                    <item.icon size={17} />
                    {item.name}
                  </button>
                ))
              ) : (
                <p>No matching pages</p>
              )}
            </div>
          )}
        </div>
        <button
          title={error || "Refresh backend status"}
          onClick={refresh}
          className={`connection-pill ${healthy ? "healthy" : "pending"}`}
        >
          <span className="connection-dot" />
          {loading
            ? "Checking API"
            : healthy
              ? "API connected"
              : "API unavailable"}
          <RefreshCw size={12} />
        </button>
        {hasPermission("staff:read") && (
          <Link
            to="/staff"
            className="icon-action"
            title="Staff management"
            aria-label="Staff management"
          >
            <UserCog size={19} />
          </Link>
        )}
        {hasPermission("agents:manage") && (
          <Link
            to="/agents"
            className="agent-shortcut"
            title="Manage AI agents"
            aria-label="Manage AI agents"
          >
            <Bot size={19} />
            <span>{overview?.mcp?.enabledAgents || 0}</span>
          </Link>
        )}
        {hasPermission("access:manage") ? (
          <Link
            to="/access-control"
            className="topbar-avatar"
            title={user?.email}
            aria-label="Manage platform access"
          >
            <ShieldCheck size={18} />
          </Link>
        ) : (
          <span className="topbar-avatar" title={`${user?.email || ""} (${user?.staffRole || "Staff"})`}>
            <ShieldCheck size={18} />
          </span>
        )}
        <button
          className="icon-action"
          onClick={logout}
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
};
