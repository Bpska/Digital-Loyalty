import React, { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, X, ShieldCheck, ChevronDown, ChevronRight } from "lucide-react";
import { useAuth } from "../../store/authStore";
import { navigation } from "./navigation";
export const Sidebar = ({ isCollapsed, onToggle, mobileOpen, onClose }) => {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const panel = useRef(null);
  const [collapsedGroups, setCollapsedGroups] = useState(() => {
    try {
      const saved = localStorage.getItem("heylane_superadmin_collapsed_groups");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const groupedNavigation = useMemo(() => {
    const groups = [];
    for (const item of navigation) {
      if (item.permission && !hasPermission(item.permission)) continue;
      const last = groups[groups.length - 1];
      if (!last || last.group !== item.group) {
        groups.push({ group: item.group, items: [item] });
      } else {
        last.items.push(item);
      }
    }
    return groups;
  }, [user]);
  const toggleGroup = (group) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [group]: !prev[group] };
      try {
        localStorage.setItem("heylane_superadmin_collapsed_groups", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  useEffect(() => {
    const active = navigation.find((item) => item.path === location.pathname);
    if (active && collapsedGroups[active.group]) {
      setCollapsedGroups((prev) => ({ ...prev, [active.group]: false }));
    }
  }, [location.pathname]);
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 950px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width: 950px)");
    const update = () => {
      setMobile(media.matches);
      if (!media.matches) onClose();
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [onClose]);
  useEffect(() => {
    if (!mobile || !mobileOpen) return;
    const previous = document.activeElement;
    panel.current?.querySelector(".mobile-close")?.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [mobile, mobileOpen]);
  function trapFocus(event) {
    if (!mobile || !mobileOpen || event.key !== "Tab") return;
    const elements = Array.from(
      panel.current.querySelectorAll("a, button"),
    ).filter((el) => el.getClientRects().length && !el.disabled);
    const first = elements[0],
      last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    }
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  return (
    <>
      <button
        className={`sidebar-scrim ${mobileOpen ? "open" : ""}`}
        onClick={onClose}
        aria-label="Close navigation"
      />
      <aside
        ref={panel}
        inert={mobile && !mobileOpen ? "" : undefined}
        aria-hidden={mobile && !mobileOpen ? true : undefined}
        onKeyDown={trapFocus}
        id="master-sidebar"
        aria-label="Master panel sidebar"
        className={`master-sidebar ${isCollapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
      >
        <div className="master-brand">
          <NavLink to="/dashboard" className="brand-link" onClick={onClose}>
            <span className="brand-mark">
              <img src="/heylane-mark.svg" alt="" />
            </span>
            <span className="brand-word">
              <strong>
                HeyLane<span className="brand-period">.</span>
              </strong>
              <small>MASTER PANEL</small>
            </span>
          </NavLink>
          <button
            className="mobile-close"
            type="button"
            aria-label="Close navigation"
            onClick={(event) => {
              event.preventDefault();
              onClose();
            }}
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-label">
          <span className="workspace-monogram">H</span>
          <div>
            <strong>HeyLane platform</strong>
            <span>Super administrator</span>
          </div>
          <ShieldCheck size={17} />
        </div>
        <nav aria-label="Master panel navigation" className="master-nav">
          {groupedNavigation.map(({ group, items }) => {
            const isGroupCollapsed = !isCollapsed && Boolean(collapsedGroups[group]);
            const hasActiveChild = items.some((item) => item.path === location.pathname);
            return (
              <div key={group} className="nav-section">
                {!isCollapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    aria-expanded={!isGroupCollapsed}
                    className="nav-group"
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      margin: "18px 0 6px",
                      padding: "6px 13px",
                      borderRadius: "8px",
                      background: hasActiveChild ? "rgba(226, 237, 223, 0.08)" : "transparent",
                      border: 0,
                      color: hasActiveChild ? "#e2eddf" : "#9ec2ad",
                      fontSize: "11px",
                      fontWeight: 600,
                      letterSpacing: "1.3px",
                      textAlign: "left",
                    }}
                  >
                    <span>{group}</span>
                    {isGroupCollapsed ? (
                      <ChevronRight size={14} strokeWidth={2} />
                    ) : (
                      <ChevronDown size={14} strokeWidth={2} />
                    )}
                  </button>
                )}
                {!isGroupCollapsed && (
                  <div style={isCollapsed ? undefined : { paddingLeft: "8px" }}>
                    {items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={onClose}
                        title={isCollapsed ? item.name : undefined}
                        aria-label={item.name}
                        className={({ isActive }) =>
                          `master-nav-link ${isActive ? "active" : ""}`
                        }
                      >
                        <item.icon size={19} strokeWidth={1.7} />
                        <span>{item.name}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-account">
            <span className="account-avatar">{user?.name?.[0] || "H"}</span>
            <div>
              <strong>{user?.name || "Administrator"}</strong>
              <span>{user?.email || "Platform account"}</span>
            </div>
          </div>
          <button
            className="sidebar-toggle"
            onClick={onToggle}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <>
                <PanelLeftClose size={18} />
                <span>Collapse navigation</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
