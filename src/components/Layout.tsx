import { useState } from 'react';
import {
  Home,
  CalendarDays,
  PlayCircle,
  Mail,
  Users,
  FileSignature,
  Table2,
  History,
  Menu,
  X,
  PlusCircle,
} from 'lucide-react';
import type { CareerState, ScreenId } from '../engine/types';
import { CLUB_BY_ID } from '../data/clubs';
import { COUNTRY_BY_CODE } from '../data/countries';
import { getSeasonWeekLabel } from '../engine/calendar';
import { calculateOverall } from '../engine/player';
import { KitBadge } from './KitBadge';

interface LayoutProps {
  state: CareerState;
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onNewCareer: () => void;
  children: React.ReactNode;
}

export function Layout({ state, activeScreen, onNavigate, onNewCareer, children }: LayoutProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const unreadInbox = state.inbox.filter((m) => !m.read || (m.kind === 'event' && !m.resolved)).length;
  const offerCount = state.offers.length;
  const club = state.player.clubId ? CLUB_BY_ID[state.player.clubId] : null;
  const country = COUNTRY_BY_CODE[state.player.committedCountry ?? state.player.primaryCountry];
  const ovr = calculateOverall(state.player.attributes, state.player.position);

  const navItems: Array<{ id: ScreenId; label: string; icon: typeof Home; badge?: number }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'week', label: 'Week', icon: CalendarDays },
    { id: 'match', label: 'Match', icon: PlayCircle },
    { id: 'inbox', label: 'Inbox', icon: Mail, badge: unreadInbox > 0 ? unreadInbox : undefined },
    { id: 'relationships', label: 'Circle', icon: Users },
    { id: 'contracts', label: 'Contracts', icon: FileSignature, badge: offerCount > 0 ? offerCount : undefined },
    { id: 'table', label: 'Tables', icon: Table2 },
    { id: 'history', label: 'Career', icon: History },
  ];

  const primaryBottom: ScreenId[] = ['home', 'week', 'match', 'inbox'];

  const handleGo = (id: ScreenId) => {
    setMoreOpen(false);
    onNavigate(id);
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Career navigation">
        <div className="sidebar-brand">
          <KitBadge
            colors={club?.colors ?? country?.colors ?? { primary: '#059669', secondary: '#FFFFFF', pattern: 'solid' }}
            size={32}
          />
          <span className="sidebar-brand-title">Touchline</span>
        </div>

        <div className="sidebar-player-card">
          <div className="row-between">
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', letterSpacing: '0.02em' }}>
              {state.player.firstName} {state.player.lastName}
            </strong>
            <span className="tag tag-emerald mono">{ovr}</span>
          </div>
          <div className="row-wrap" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <span>{state.player.position}</span>
            <span>·</span>
            <span>Age {state.player.age}</span>
            <span>·</span>
            <span>{club ? club.shortName : 'FA'}</span>
          </div>
          <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            S{state.season} · {getSeasonWeekLabel(state.week)}
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-desktop-${item.id}`}
                className={`sidebar-nav-btn ${activeScreen === item.id ? 'active' : ''}`}
                aria-current={activeScreen === item.id ? 'page' : undefined}
                onClick={() => handleGo(item.id)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge !== undefined && <span className="sidebar-nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <button
          id="btn-new-career-sidebar"
          className="btn btn-secondary btn-sm btn-block"
          onClick={onNewCareer}
        >
          <PlusCircle size={16} aria-hidden="true" />
          New Career
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        <header className="mobile-header">
          <div className="mobile-header-left">
            <KitBadge
              colors={club?.colors ?? country?.colors ?? { primary: '#059669', secondary: '#FFFFFF', pattern: 'solid' }}
              size={28}
            />
            <span className="mobile-header-title">Touchline</span>
          </div>
          <span className="mobile-header-meta">
            S{state.season} · {getSeasonWeekLabel(state.week)}
          </span>
        </header>

        <main className="main-content" id="main-content">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav (max 5 items) */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {primaryBottom.map((id) => {
          const item = navItems.find((x) => x.id === id)!;
          const Icon = item.icon;
          return (
            <button
              key={id}
              id={`nav-mobile-${id}`}
              className={`bottom-nav-btn ${activeScreen === id ? 'active' : ''}`}
              aria-current={activeScreen === id ? 'page' : undefined}
              onClick={() => handleGo(id)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge !== undefined && <span className="nav-badge">{item.badge}</span>}
            </button>
          );
        })}
        <button
          id="nav-mobile-more"
          className={`bottom-nav-btn ${!primaryBottom.includes(activeScreen) ? 'active' : ''}`}
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
        >
          <Menu size={20} aria-hidden="true" />
          <span>More</span>
          {offerCount > 0 && <span className="nav-badge">{offerCount}</span>}
        </button>
      </nav>

      {/* Mobile More Sheet */}
      {moreOpen && (
        <div
          className="more-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="More career screens"
          onClick={() => setMoreOpen(false)}
        >
          <div className="more-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ paddingBottom: 8 }}>
              <h3>More Screens</h3>
              <button
                id="btn-close-more"
                className="btn btn-ghost btn-sm"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            {navItems
              .filter((x) => !primaryBottom.includes(x.id))
              .map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    id={`nav-drawer-${item.id}`}
                    className={`btn btn-block ${activeScreen === item.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => handleGo(item.id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="tag tag-amber" style={{ marginLeft: 'auto' }}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            <hr className="divider" style={{ margin: '6px 0' }} />
            <button
              id="btn-new-career-drawer"
              className="btn btn-ghost btn-block"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                setMoreOpen(false);
                onNewCareer();
              }}
            >
              <PlusCircle size={18} aria-hidden="true" />
              Start New Career
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
