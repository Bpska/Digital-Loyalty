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
export const TopBar = ({ pageTitle, onMenu, mobileOpen = false }) => {
  const { user, logout } = useAuth();
  const { overview, error, refresh, loading } = useControl();
  const [search, setSearch] = useState("");
  const [focus, setFocus] = useState(false);
  const navigate = useNavigate();
  const matches = navigation.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );
  const healthy = !error && overview?.health?.status === "ok";
  return (
    <header className="master-topbar" aria-label="Master panel top bar">
      <div className="topbar-location">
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
        <Link
          to="/staff"
          className="icon-action"
          title="Staff management"
          aria-label="Staff management"
        >
          <UserCog size={19} />
        </Link>
        <Link
          to="/agents"
          className="agent-shortcut"
          title="Manage AI agents"
          aria-label="Manage AI agents"
        >
          <Bot size={19} />
          <span>{overview?.mcp?.enabledAgents || 0}</span>
        </Link>
        <Link
          to="/access-control"
          className="topbar-avatar"
          title={user?.email}
          aria-label="Manage platform access"
        >
          <ShieldCheck size={18} />
        </Link>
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
