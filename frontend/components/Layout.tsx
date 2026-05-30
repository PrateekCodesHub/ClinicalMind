import { useState, ReactNode } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, FlaskConical, Network, BarChart3,
  Languages, Shield, LineChart, History, Users,
  Settings, HelpCircle, LogOut, Menu, Bell,
  ChevronRight, Plus, Brain
} from 'lucide-react';
import { useAuthStore, useUIStore } from '@/lib/store';
import { authAPI } from '@/lib/api';

interface NavItem {
  id: string; label: string; icon: ReactNode; href: string;
  section?: string; adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard',    label: 'Dashboard',       icon: <LayoutDashboard size={18} />, href: '/dashboard',    section: 'Main' },
  { id: 'analyze',      label: 'NLP Analyzer',     icon: <FlaskConical size={18} />,   href: '/analyze',      section: 'Main' },
  { id: 'rag',          label: 'RAG Pipeline',     icon: <Network size={18} />,         href: '/rag',          section: 'Main' },
  { id: 'explainability',label:'Explainability',   icon: <BarChart3 size={18} />,       href: '/explainability',section: 'Intelligence' },
  { id: 'multilingual', label: 'Multilingual',     icon: <Languages size={18} />,       href: '/multilingual', section: 'Intelligence' },
  { id: 'privacy',      label: 'Privacy & Compliance',icon:<Shield size={18} />,        href: '/privacy',      section: 'Intelligence' },
  { id: 'metrics',      label: 'Model Metrics',    icon: <LineChart size={18} />,       href: '/metrics',      section: 'Analytics' },
  { id: 'history',      label: 'Analysis History', icon: <History size={18} />,         href: '/history',      section: 'Analytics' },
  { id: 'admin',        label: 'User Management',  icon: <Users size={18} />,           href: '/admin',        section: 'Admin', adminOnly: true },
];

interface LayoutProps { children: ReactNode; title?: string; }

export default function Layout({ children, title }: LayoutProps) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { sidebarCollapsed, setSidebarCollapsed, activeLang, setActiveLang } = useUIStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const currentPage = router.pathname.split('/')[1] || 'dashboard';

  const handleLogout = () => {
    authAPI.logout();
    logout();
    router.push('/login');
    toast.success('Signed out successfully');
  };

  const sections = [...new Set(NAV_ITEMS.map(n => n.section))];
  const visibleNav = NAV_ITEMS.filter(n => !n.adminOnly || user?.role === 'admin');

  const roleColors: Record<string, string> = {
    doctor: 'tag-primary', patient: 'tag-success', admin: 'tag-purple'
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      {/* ── SIDEBAR ── */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 64 : 240 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="flex flex-col h-full bg-surface-low flex-shrink-0 overflow-hidden"
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-4 py-5 mb-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #003D9B, #0052CC)' }}>
            <Brain size={16} className="text-white" />
          </div>
          {!sidebarCollapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="font-headline font-black text-primary text-base leading-tight">ClinicalMind</div>
              <div className="text-[9px] font-bold uppercase tracking-widest text-on-surface-variant/50">
                AI Diagnostic Suite
              </div>
            </motion.div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 overflow-y-auto">
          {sections.map((section) => {
            const items = visibleNav.filter(n => n.section === section);
            return (
              <div key={section}>
                {!sidebarCollapsed && (
                  <div className="section-label">{section}</div>
                )}
                {items.map((item) => {
                  const isActive = currentPage === item.id;
                  return (
                    <Link key={item.id} href={item.href}>
                      <div className={`nav-item ${isActive ? 'active' : ''} ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                        title={sidebarCollapsed ? item.label : undefined}>
                        <span className={isActive ? 'text-primary' : 'text-on-surface-variant'}>
                          {item.icon}
                        </span>
                        {!sidebarCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-2 border-t border-outline-variant/10">
          {!sidebarCollapsed && (
            <Link href="/analyze">
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="btn-primary w-full justify-center mb-2 text-sm"
              >
                <Plus size={16} /> New Analysis
              </motion.button>
            </Link>
          )}
          <Link href="/settings">
            <div className={`nav-item ${sidebarCollapsed ? 'justify-center px-2' : ''}`}>
              <Settings size={18} className="text-on-surface-variant" />
              {!sidebarCollapsed && <span>Settings</span>}
            </div>
          </Link>
          <button onClick={handleLogout}
            className={`nav-item w-full text-left ${sidebarCollapsed ? 'justify-center px-2' : ''}`}>
            <LogOut size={18} className="text-on-surface-variant" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* ── MAIN AREA ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* TOPBAR */}
        <header className="h-[60px] bg-white border-b border-outline-variant/20 flex items-center justify-between px-6 flex-shrink-0 z-50">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-mid transition-colors">
              <Menu size={20} />
            </button>
            {title && (
              <h1 className="font-headline font-bold text-on-surface text-lg">{title}</h1>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Language toggle */}
            <div className="flex bg-surface-low rounded-full p-0.5 gap-0.5">
              {['EN','HI','TA'].map((lang) => (
                <button key={lang}
                  onClick={() => setActiveLang(lang)}
                  className="px-3 py-1 rounded-full text-xs font-bold transition-all duration-200"
                  style={{
                    background: activeLang === lang ? '#003D9B' : 'transparent',
                    color: activeLang === lang ? 'white' : '#424752',
                  }}>
                  {lang}
                </button>
              ))}
            </div>

            {/* Notifications */}
            <button onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2 rounded-full text-on-surface-variant hover:bg-surface-mid transition-colors">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error animate-pulse-dot" />
            </button>

            {/* User pill */}
            <Link href="/profile">
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid transition-colors cursor-pointer">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: 'linear-gradient(135deg, #003D9B, #006C47)' }}>
                  {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="hidden md:block">
                  <div className="text-xs font-bold text-on-surface leading-tight">{user?.name}</div>
                  <div className="text-[10px] text-on-surface-variant leading-tight">{user?.department || user?.role}</div>
                </div>
                <span className={`tag ${roleColors[user?.role || 'patient']} text-[10px]`}>
                  {user?.role}
                </span>
              </div>
            </Link>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-y-auto p-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>

        {/* Footer */}
        <footer className="h-10 bg-white border-t border-outline-variant/10 flex items-center justify-between px-8">
          <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/40">
            © 2026 ClinicalMind · HIPAA Compliant · Developed by Prateek Vasnik
          </span>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-secondary" />
            <span className="text-[10px] font-semibold text-secondary">System Operational</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
