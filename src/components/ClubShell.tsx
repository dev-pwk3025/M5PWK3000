import React, { useState } from 'react';
import { GraduationCap, Menu, ShieldCheck, X } from 'lucide-react';
import { CLUB_INFO } from '../shared/clubData';

export type NavTab = 'home' | 'attendance' | 'worksheets' | 'summary' | 'admin';

interface ClubShellProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  isAdmin: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: Exclude<NavTab, 'admin'>; label: string }[] = [
  { id: 'home', label: 'หน้าหลัก' },
  { id: 'attendance', label: 'เช็คชื่อ' },
  { id: 'worksheets', label: 'ใบงาน AI' },
  { id: 'summary', label: 'สรุปคะแนน' },
];

export function ClubShell({ activeTab, onNavigate, isAdmin, children }: ClubShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col future-mesh-bg text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="text-lg sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-cyan-600 bg-clip-text text-transparent whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
          >
            {CLUB_INFO.name}
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-[21px] h-0.5 rounded-full transition-opacity ${
                      active
                        ? 'opacity-100 bg-gradient-to-r from-cyan-500 via-indigo-600 to-fuchsia-500'
                        : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Teacher Login / Admin Console — no public Apps Script button) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('admin')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ${
                isAdmin
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm hover:brightness-105'
                  : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-sm hover:brightness-110'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{isAdmin ? 'จัดการระบบครู' : 'เข้าสู่ระบบครู'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="เปิดเมนูนำทาง"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Framed Teacher Attribution Footer */}
      <footer className="mt-10 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="prism-frame rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="flex items-center gap-4 text-center sm:text-left">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-fuchsia-600 to-amber-500 text-white flex items-center justify-center shadow-md shrink-0">
                  <GraduationCap className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-600 tracking-wide">
                    ชุมนุม{CLUB_INFO.name}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
                    {CLUB_INFO.teacherName}
                  </h2>
                  <p className="text-sm font-medium text-slate-600 mt-0.5">
                    {CLUB_INFO.teacherRole} · ระบบห้องเรียนดิจิทัลเพื่อการเรียนรู้แห่งอนาคต
                  </p>
                </div>
              </div>

              <div className="text-center sm:text-right text-xs text-slate-500 space-y-1">
                <p className="font-medium text-slate-700">
                  เช็คชื่อทุกวันพฤหัสบดี 14:55 – 15:50 น. · เกณฑ์เวลาเรียน 80% (20 สัปดาห์)
                </p>
                <p>บันทึกข้อมูลแบบเรียลไทม์ลงฐานข้อมูลกลางโดยไม่เก็บข้อมูลในเบราว์เซอร์</p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
