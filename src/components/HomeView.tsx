import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck2,
  Clock,
  Database,
  ImagePlus,
  Palette,
  Users,
} from 'lucide-react';
import {
  CLUB_INFO,
  formatThaiDate,
  isTimeWithinWindow,
  type Assignment,
  type AttendanceRecord,
  type AttendanceSession,
  type BangkokTimeInfo,
  type Student,
  type Submission,
} from '../shared/clubData';
import type { NavTab } from './ClubShell';

interface HomeViewProps {
  serverTime: BangkokTimeInfo;
  students: Student[];
  sessions: AttendanceSession[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: Submission[];
  isAdmin: boolean;
  onNavigate: (tab: NavTab) => void;
  onOpenWorksheet: (assignmentId: string) => void;
}

export function HomeView({
  serverTime,
  students,
  sessions,
  attendance,
  assignments,
  submissions,
  isAdmin,
  onNavigate,
  onOpenWorksheet,
}: HomeViewProps) {
  const [heroError, setHeroError] = useState(false);

  const todaySession = sessions.find((s) => s.sessionDate === serverTime.dateStr) || null;
  const isCheckinOpen =
    Boolean(todaySession) &&
    !todaySession!.isFreePresent &&
    isTimeWithinWindow(serverTime.hhmm, todaySession!.startTime, todaySession!.endTime);

  const nextUpcomingSession =
    sessions.find((s) => s.sessionDate >= serverTime.dateStr) || sessions[sessions.length - 1];

  const todayPresentCount = todaySession
    ? todaySession.isFreePresent
      ? students.length
      : attendance.filter(
          (r) => r.weekNo === todaySession.weekNo && (r.status === 'present' || r.status === 'free')
        ).length
    : 0;

  const totalMaxScore = assignments.reduce((sum, a) => sum + a.maxScore, 0);

  // Vivid colorful futuristic icon menu buttons (Admin DB button strictly hidden unless logged in!)
  const menuButtons = [
    {
      id: 'attendance',
      title: 'เช็คชื่อเข้าชุมนุม',
      subtitle: 'เลือกชื่อตนเอง 14:55 – 15:50 น.',
      icon: CalendarCheck2,
      gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
      ring: 'hover:ring-emerald-300',
      onClick: () => onNavigate('attendance'),
    },
    {
      id: 'worksheets',
      title: 'ใบงานสร้างภาพ AI',
      subtitle: `ส่งงานและแนบไฟล์ภาพ (${assignments.length} ใบงาน)`,
      icon: Palette,
      gradient: 'from-fuchsia-500 via-pink-500 to-rose-500',
      ring: 'hover:ring-fuchsia-300',
      onClick: () => onNavigate('worksheets'),
    },
    {
      id: 'summary',
      title: 'สรุปเวลาเรียน & คะแนน',
      subtitle: `เกณฑ์ 80% (20 สัปดาห์) · ${totalMaxScore} คะแนน`,
      icon: BarChart3,
      gradient: 'from-blue-600 via-indigo-600 to-violet-600',
      ring: 'hover:ring-indigo-300',
      onClick: () => onNavigate('summary'),
    },
    {
      id: 'roster',
      title: 'รายชื่อนักเรียน ม.5',
      subtitle: `สมาชิกชุมนุมทั้งหมด ${students.length} คน`,
      icon: Users,
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
      ring: 'hover:ring-amber-300',
      onClick: () => onNavigate('summary'),
    },
    // Only visible AFTER admin logs in — hidden from public homepage!
    ...(isAdmin
      ? [
          {
            id: 'admin-db',
            title: 'ตั้งค่าฐานข้อมูล & วันเช็คชื่อ',
            subtitle: 'เฉพาะครูผู้ดูแลระบบ (Supabase จริง)',
            icon: Database,
            gradient: 'from-violet-600 via-purple-600 to-cyan-600',
            ring: 'hover:ring-violet-300',
            onClick: () => onNavigate('admin'),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      {/* Futuristic Hero Section */}
      <section className="prism-frame rounded-3xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Copy & Live Time */}
          <div className="lg:col-span-6 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-6 bg-white">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-700">
                <span>ห้องเรียนดิจิทัลแห่งอนาคต</span>
                <span aria-hidden="true">·</span>
                <span>AI Creative Media Classroom</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.15] bg-gradient-to-r from-slate-950 via-indigo-700 to-fuchsia-600 bg-clip-text text-transparent">
                {CLUB_INFO.name}
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                แพลตฟอร์มเช็คชื่อเข้าชุมนุมและส่งผลงานสื่อสร้างสรรค์ด้วย AI แบบเรียลไทม์
                ครบทั้ง 5 ใบงาน 100 คะแนน พร้อมคำนวณเวลาเรียน 20 สัปดาห์ (เกณฑ์ 80%) อัตโนมัติ
              </p>

              {/* Live Bangkok Clock & Session Status Line */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <Clock className="w-4 h-4 text-cyan-600" />
                    <span className="font-mono tabular-nums">{serverTime.timeStr} น.</span>
                  </span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span>
                    {serverTime.thaiDayName}ที่ {serverTime.thaiDateLabel}
                  </span>
                </div>

                <p className="text-sm font-semibold">
                  {todaySession ? (
                    todaySession.isFreePresent ? (
                      <span className="text-emerald-700">
                        วันนี้เป็น{todaySession.title} — ได้รับสิทธิ์มาเรียนทุกคน
                      </span>
                    ) : isCheckinOpen ? (
                      <span className="text-emerald-700">
                        กำลังเปิดเช็คชื่อสัปดาห์ที่ {todaySession.weekNo} ({todaySession.startTime} –{' '}
                        {todaySession.endTime} น.)
                      </span>
                    ) : (
                      <span className="text-amber-700">
                        วันนี้มีเรียนสัปดาห์ที่ {todaySession.weekNo} · เปิดเช็คชื่อเวลา{' '}
                        <span className="font-mono tabular-nums">
                          {todaySession.startTime}–{todaySession.endTime}
                        </span>{' '}
                        น.
                      </span>
                    )
                  ) : (
                    <span className="text-slate-600">
                      วันเช็คชื่อถัดไป: สัปดาห์ที่ {nextUpcomingSession?.weekNo} (
                      {nextUpcomingSession ? formatThaiDate(nextUpcomingSession.sessionDate) : '-'}) เวลา{' '}
                      <span className="font-mono tabular-nums">14:55–15:50</span> น.
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Single Dominant Primary CTA + Secondary Action */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 shadow-md hover:brightness-110 transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                <CalendarCheck2 className="w-5 h-5" />
                <span>เช็คชื่อเข้าชุมนุม</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('worksheets')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-fuchsia-700 bg-fuchsia-50 border border-fuchsia-200 hover:bg-fuchsia-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ImagePlus className="w-5 h-5" />
                <span>ส่งใบงานแนบภาพ AI</span>
              </button>
            </div>
          </div>

          {/* Right Futuristic Artwork */}
          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px] bg-gradient-to-br from-cyan-600 via-indigo-700 to-fuchsia-600">
            {!heroError ? (
              <img
                src={CLUB_INFO.heroImage}
                alt="ห้องเรียนสื่อสร้างสรรค์ ม.5 แห่งอนาคต"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white text-center">
                <Palette className="w-12 h-12 mb-3 opacity-90" />
                <p className="text-xl font-bold">{CLUB_INFO.name}</p>
                <p className="text-sm opacity-85">AI Creative Media Classroom</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-5 right-5 text-white flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-cyan-200">
                  ภาคเรียนชุมนุม · 20 สัปดาห์ ทุกวันพฤหัสบดี
                </p>
                <p className="text-lg font-bold">
                  สร้างสรรค์ภาพด้วย AI อย่างมืออาชีพ
                </p>
              </div>
              <p className="text-xs font-mono tabular-nums text-white/90">
                14:55 – 15:50 น.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Live KPI Row */}
      <section aria-label="ภาพรวมข้อมูลจริง" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">สมาชิกชุมนุม ม.5</p>
          <p className="mt-2 text-3xl font-extrabold font-mono tabular-nums text-indigo-700">
            {students.length}
            <span className="text-sm font-sans font-semibold text-slate-500 ml-1.5">คน</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">รายชื่อจริงจากฐานข้อมูล</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">เกณฑ์เวลาเรียนผ่าน</p>
          <p className="mt-2 text-3xl font-extrabold font-mono tabular-nums text-emerald-600">
            80%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            อย่างน้อย 16 / 20 สัปดาห์ (ฟรี 4 สัปดาห์แรก)
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">คะแนนใบงานทั้งหมด</p>
          <p className="mt-2 text-3xl font-extrabold font-mono tabular-nums text-fuchsia-600">
            {totalMaxScore}
            <span className="text-sm font-sans font-semibold text-slate-500 ml-1.5">คะแนน</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            จำนวน {assignments.length} ใบงานสร้างภาพ AI
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">ผลงานส่งจริงในระบบ</p>
          <p className="mt-2 text-3xl font-extrabold font-mono tabular-nums text-amber-600">
            {submissions.length}
            <span className="text-sm font-sans font-semibold text-slate-500 ml-1.5">ชิ้น</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {todaySession
              ? `เช็คชื่อวันนี้แล้ว ${todayPresentCount}/${students.length} คน`
              : 'อัปเดตแบบเรียลไทม์'}
          </p>
        </div>
      </section>

      {/* Vivid Colorful Futuristic Icon Menu Buttons */}
      <section aria-label="เมนูหลักแบบไอคอนสีสันสดใส" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">เมนูหลักห้องเรียนแห่งอนาคต</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              เลือกเข้าใช้งานระบบเช็คชื่อ ส่งใบงานสร้างภาพ AI หรือตรวจสอบสรุปคะแนนได้ทันที
            </p>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            isAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-4`}
        >
          {menuButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={btn.onClick}
                className={`group text-left bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs ring-2 ring-transparent ${btn.ring} hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${btn.gradient} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-150`}
                >
                  <Icon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {btn.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{btn.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5 AI Worksheets Quick Preview */}
      <section aria-label="ใบงานสร้างสรรค์ภาพด้วย AI ทั้ง 5 ใบงาน" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              ภารกิจใบงานสร้างภาพด้วย AI ({totalMaxScore} คะแนน)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              คลิกที่ใบงานเพื่ออ่านขั้นตอนการปฏิบัติ ดูตัวอย่าง Prompt และแนบไฟล์ภาพส่งงานแบบเรียลไทม์
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('worksheets')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-700 hover:text-fuchsia-600 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>ดูใบงานทั้งหมด</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assignments.map((ws) => {
            const subCount = submissions.filter((s) => s.assignmentId === ws.id).length;
            return (
              <article
                key={ws.id}
                onClick={() => onOpenWorksheet(ws.id)}
                className="group bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full bg-gradient-to-br from-indigo-100 via-fuchsia-100 to-cyan-100 overflow-hidden relative">
                  <img
                    src={ws.coverImage}
                    alt={`${ws.code} ${ws.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs font-semibold">
                    <span>{ws.code}</span>
                    <span className="font-mono tabular-nums">{ws.maxScore} คะแนน</span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {ws.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                      {ws.mission}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      ส่งแล้ว <strong className="font-mono tabular-nums text-slate-800">{subCount}</strong>/{students.length} คน
                    </span>
                    <span className="font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                      เปิดใบงาน →
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
