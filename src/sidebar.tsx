'use client';
import { useLocale } from './locale.js';
import { useEffect, useId, useState, type MouseEvent, type ReactNode } from 'react';
import { Button } from './button.js';
import { Drawer } from './dialog.js';
import { classes } from './theme.js';

export interface SidebarItem { href: string; label: string; icon?: ReactNode }
export interface SidebarGroup { label: string; items: readonly SidebarItem[] }
export interface SidebarProps {
  label: string;
  groups: readonly SidebarGroup[];
  activeHref?: string;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onNavigate?: (item: SidebarItem, event: MouseEvent<HTMLAnchorElement>) => void;
  labels?: { open?: string; close?: string; collapse?: string; expand?: string };
  className?: string;
}

const compactViewport = '(max-width: 640px)';
function SidebarLinks({label, groups, activeHref, onNavigate, onSelect}: Pick<SidebarProps, 'label'|'groups'|'activeHref'|'onNavigate'> & { onSelect?: () => void }) {
  return <nav aria-label={label} className="rw-sidebar-links">
    {groups.map(group => <div className="rw-sidebar-group" key={group.label}>
      <div className="rw-sidebar-group-caption" aria-hidden="true">{group.label}</div>
      <ul aria-label={group.label}>
        {group.items.map(item => <li key={item.href}>
          <a href={item.href} title={item.label} aria-label={item.label} aria-current={item.href === activeHref ? 'page' : undefined}
            onClick={event => {
              if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
              onNavigate?.(item, event);
              onSelect?.();
            }}>
            <span className="rw-sidebar-link-icon" aria-hidden="true">{item.icon ?? item.label.slice(0, 1)}</span>
            <span className="rw-sidebar-link-label">{item.label}</span>
          </a>
        </li>)}
      </ul>
    </div>)}
  </nav>;
}

export function Sidebar({label, groups, activeHref, collapsed, defaultCollapsed = false, onCollapsedChange, onNavigate, labels, className}: SidebarProps) {
  const en = useLocale() === 'en-US';
  const [localCollapsed, setLocalCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const compact = collapsed ?? localCollapsed;
  const navigationId = useId();
  useEffect(() => {
    const query = window.matchMedia(compactViewport);
    const closeOnDesktop = () => { if (!query.matches) setMobileOpen(false); };
    query.addEventListener('change', closeOnDesktop);
    return () => query.removeEventListener('change', closeOnDesktop);
  }, []);
  const toggleLabel = compact ? labels?.expand ?? (en ? "Expand sidebar" : '展开侧栏') : labels?.collapse ?? (en ? "Collapse sidebar" : '折叠侧栏');
  const links = { label, groups, activeHref, onNavigate };
  return <div className={classes('rw-sidebar', className)}>
    <div className="rw-sidebar-desktop" data-collapsed={compact || undefined}>
      <div className="rw-sidebar-header">
        <strong className="rw-sidebar-brand">{label}</strong>
        <Button size="sm" variant="secondary" aria-controls={navigationId} aria-expanded={!compact} aria-label={toggleLabel}
          title={toggleLabel} onClick={() => { if (collapsed === undefined) setLocalCollapsed(!compact); onCollapsedChange?.(!compact); }}>
          <span aria-hidden="true">{compact ? '»' : '«'}</span>
        </Button>
      </div>
      <div id={navigationId}><SidebarLinks {...links} /></div>
    </div>
    <div className="rw-sidebar-mobile">
      <Drawer.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Drawer.Trigger>{labels?.open ?? (en ? "Open navigation" : '打开导航')}</Drawer.Trigger>
        <Drawer.Content className="rw-sidebar-drawer">
          <div className="rw-sidebar-header">
            <Drawer.Title>{label}</Drawer.Title>
            <Drawer.Close aria-label={labels?.close ?? (en ? "Close navigation" : '关闭导航')}><span aria-hidden="true">×</span></Drawer.Close>
          </div>
          <SidebarLinks {...links} onSelect={() => setMobileOpen(false)} />
        </Drawer.Content>
      </Drawer.Root>
    </div>
  </div>;
}
