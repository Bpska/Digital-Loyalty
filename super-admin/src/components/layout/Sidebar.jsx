import React, { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, X, ShieldCheck } from "lucide-react";
import { useAuth } from "../../store/authStore";
import { navigation } from "./navigation";
export const Sidebar = ({ isCollapsed, onToggle, mobileOpen, onClose }) => {
  const { user } = useAuth();
  const panel = useRef(null);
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
          {navigation.map((item, index) => (
            <React.Fragment key={item.path}>
              {(index === 0 || navigation[index - 1].group !== item.group) && (
                <p className="nav-group">{item.group}</p>
              )}
              <NavLink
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
            </React.Fragment>
          ))}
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
