import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Gift,
  Lock,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  formatThaiDate,
  getThaiDayNameFromDateStr,
  isTimeWithinWindow,
  type AttendanceRecord,
  type AttendanceSession,
  type BangkokTimeInfo,
  type Student,
} from '../shared/clubData';
import { classroomApi } from '../lib/api';

interface AttendanceViewProps {
  serverTime: BangkokTimeInfo;
  students: Student[];
  sessions: AttendanceSession[];
  attendance: AttendanceRecord[];
  onRefresh: () => Promise<void>;
}

export function AttendanceView({
  serverTime,
  students,
  sessions,
  attendance,
  onRefresh,
}: AttendanceViewProps) {
  const todaySession = useMemo(
    () => sessions.find((s) => s.sessionDate === serverTime.dateStr) || null,
    [sessions, serverTime.dateStr]
  );

  const defaultSelectedWeek = useMemo(() => {
    if (todaySession) return todaySession.weekNo;
    const upcoming = sessions.find((s) => s.sessionDate >= serverTime.dateStr);
    return upcoming ? upcoming.weekNo : sessions[sessions.length - 1]?.weekNo ?? 1;
  }, [todaySession, sessions, serverTime.dateStr]);

  const [selectedWeekNo, setSelectedWeekNo] = useState<number>(defaultSelectedWeek);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const activeWeekSession =
    sessions.find((s) => s.weekNo === selectedWeekNo) || sessions[0];

  const isCheckinWindowOpen =
    Boolean(todaySession) &&
    !todaySession!.isFreePresent &&
    isTimeWithinWindow(serverTime.hhmm, todaySession!.startTime, todaySession!.endTime);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.includes(q) ||
        `ม.5/${s.room}`.includes(q)
    );
  }, [students, searchQuery]);

  const getStudentStatusForWeek = (
    studentId: string,
    session: AttendanceSession
  ): { status: 'present' | 'free' | 'absent' | 'upcoming'; checkedInAt?: string } => {
    const record = attendance.find(
      (r) => r.studentId === studentId && r.weekNo === session.weekNo
    );
    if (record) {
      return { status: record.status, checkedInAt: record.checkedInAt };
    }
    if (session.isFreePresent) {
      return { status: 'free' };
    }
    if (session.sessionDate > serverTime.dateStr) {
      return { status: 'upcoming' };
    }
    if (session.sessionDate === serverTime.dateStr) {
      // If still before endTime, pending; after endTime -> absent
      if (serverTime.hhmm <= session.endTime) {
        return { status: 'upcoming' };
      }
      return { status: 'absent' };
    }
    return { status: 'absent' };
  };

  const handleSelfCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      setFeedback({ type: 'error', text: 'กรุณาเลือกรายชื่อนักเรียนก่อนกดเช็คชื่อ' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await classroomApi.studentCheckin(selectedStudentId);
      setFeedback({ type: 'success', text: res.message });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถเช็คชื่อได้',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatCheckedTime = (iso?: string) => {
    if (!iso) return '—';
    try {
      return (
        new Intl.DateTimeFormat('th-TH', {
          timeZone: 'Asia/Bangkok',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(new Date(iso)) + ' น.'
      );
    } catch {
      return '—';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Live Window Banner */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-emerald-700">
              ระบบเช็คชื่อด้วยตนเอง · ชุมนุมสื่อสร้างสรรค์ ม.5
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              เช็คชื่อเข้าชุมนุม (20 สัปดาห์ · เกณฑ์ผ่าน 80%)
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              เปิดเช็คชื่อเฉพาะทุกวันพฤหัสบดี (หรือวันที่ครูผู้ดูแลระบบกำหนดพิเศษ) ตั้งแต่เวลา{' '}
              <strong className="font-mono tabular-nums text-slate-900">14:55 – 15:50 น.</strong>{' '}
              นอกเวลาถือเป็นขาด/ไม่เข้าชุมนุม (สัปดาห์ที่ 1–4 วันที่ 5, 12, 19, 26 พ.ย. 2569 ฟรีมาทุกคน)
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200/80 min-w-[260px]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Clock className="w-4 h-4 text-cyan-600" />
              <span>เวลาปัจจุบัน (ประเทศไทย UTC+7)</span>
            </div>
            <p className="mt-1 text-3xl font-extrabold font-mono tabular-nums text-slate-900">
              {serverTime.timeStr}
              <span className="text-sm font-sans font-semibold text-slate-500 ml-1.5">น.</span>
            </p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {serverTime.thaiDayName}ที่ {serverTime.thaiDateLabel}
            </p>
          </div>
        </div>

        {/* Self Check-In Form */}
        <form
          onSubmit={handleSelfCheckin}
          className="pt-6 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
        >
          <div className="lg:col-span-8 space-y-2">
            <label
              htmlFor="student-checkin-select"
              className="block text-sm font-bold text-slate-800"
            >
              เลือกรายชื่อนักเรียนเพื่อเช็คชื่อเข้าชุมนุมวันนี้
            </label>
            <select
              id="student-checkin-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="">— กรุณาเลือกชื่อ-สกุล ของนักเรียน —</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.orderNo}. [{s.studentCode}] {s.fullName} ({s.grade}/{s.room} เลขที่ {s.seatNo})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <button
              type="submit"
              disabled={submitting || !selectedStudentId}
              className={`w-full h-12 px-6 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isCheckinWindowOpen || todaySession?.isFreePresent
                  ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 shadow-md hover:brightness-105'
                  : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-105'
              }`}
            >
              {isCheckinWindowOpen ? (
                <UserCheck className="w-5 h-5" />
              ) : todaySession?.isFreePresent ? (
                <Gift className="w-5 h-5" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>
                {submitting
                  ? 'กำลังบันทึก...'
                  : todaySession?.isFreePresent
                    ? 'ตรวจสอบสิทธิ์ฟรีมาเรียนวันนี้'
                    : isCheckinWindowOpen
                      ? 'ยืนยันเช็คชื่อเข้าชุมนุม'
                      : 'กดเช็คชื่อ (ตรวจสอบเวลา)'}
              </span>
            </button>
          </div>
        </form>

        {/* Explicit Status Note */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          {todaySession ? (
            todaySession.isFreePresent ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <Gift className="w-4 h-4" />
                วันนี้คือสัปดาห์ที่ {todaySession.weekNo} ({formatThaiDate(todaySession.sessionDate)}) — ได้รับสิทธิ์ฟรีมาทุกคน
              </span>
            ) : isCheckinWindowOpen ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                ระบบเปิดรับการเช็คชื่ออยู่ในขณะนี้ ({todaySession.startTime} – {todaySession.endTime} น.)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                <AlertCircle className="w-4 h-4" />
                วันนี้มีเรียนสัปดาห์ที่ {todaySession.weekNo} แต่ขณะนี้อยู่นอกเวลาเช็คชื่อ ({todaySession.startTime} – {todaySession.endTime} น.)
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Lock className="w-4 h-4 text-slate-500" />
              วันนี้ไม่ใช่วันเรียนชุมนุม (เปิดเช็คชื่อเฉพาะวันพฤหัสบดี หรือวันที่ครูผู้ดูแลระบบกำหนดพิเศษ)
            </span>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-2xl px-4 py-3.5 text-sm font-semibold flex items-start gap-2.5 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      {/* 20-Week Schedule Selector */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-indigo-600" />
              <span>ตารางเช็คชื่อตลอดภาคเรียน 20 สัปดาห์</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              คลิกเลือกสัปดาห์เพื่อตรวจสอบรายชื่อการมาเรียน · สัปดาห์ 1–4 ฟรีมาทุกคน · เริ่มเช็คชื่อจริง 3 ธ.ค. 2569 เป็นต้นไป
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {sessions.map((session) => {
            const isSelected = session.weekNo === selectedWeekNo;
            const isToday = session.sessionDate === serverTime.dateStr;
            const presentCount = session.isFreePresent
              ? students.length
              : attendance.filter(
                  (r) =>
                    r.weekNo === session.weekNo && (r.status === 'present' || r.status === 'free')
                ).length;

            return (
              <button
                key={session.weekNo}
                type="button"
                onClick={() => setSelectedWeekNo(session.weekNo)}
                className={`p-3 rounded-2xl border text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white border-transparent shadow-md'
                    : isToday
                      ? 'bg-emerald-50 border-emerald-400 text-slate-900 hover:bg-emerald-100'
                      : session.isFreePresent
                        ? 'bg-cyan-50/70 border-cyan-200 text-slate-900 hover:bg-cyan-100/70'
                        : session.isCustomDate
                          ? 'bg-amber-50/80 border-amber-300 text-slate-900 hover:bg-amber-100'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="font-mono tabular-nums">W{session.weekNo}</span>
                  {session.isFreePresent && (
                    <span className={isSelected ? 'text-cyan-100' : 'text-cyan-700'}>ฟรี</span>
                  )}
                  {!session.isFreePresent && session.isCustomDate && (
                    <span className={isSelected ? 'text-amber-100' : 'text-amber-700'}>พิเศษ</span>
                  )}
                </div>
                <p className="mt-1 text-xs font-bold leading-tight">
                  {formatThaiDate(session.sessionDate)}
                </p>
                <p
                  className={`mt-1 text-[11px] font-mono tabular-nums ${
                    isSelected ? 'text-white/90' : 'text-slate-500'
                  }`}
                >
                  {presentCount}/{students.length}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Week Attendance Table */}
      {activeWeekSession && (
        <section className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                รายชื่อการเข้าชุมนุม สัปดาห์ที่ {activeWeekSession.weekNo} —{' '}
                {getThaiDayNameFromDateStr(activeWeekSession.sessionDate)}ที่{' '}
                {formatThaiDate(activeWeekSession.sessionDate)}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                เวลาเช็คชื่อ{' '}
                <span className="font-mono tabular-nums">
                  {activeWeekSession.startTime}–{activeWeekSession.endTime} น.
                </span>
                {activeWeekSession.isFreePresent ? ' · สัปดาห์ฟรีมาเรียนทุกคน' : ''}
                {activeWeekSession.isCustomDate ? ' · วันที่ครูผู้ดูแลระบบกำหนดชดเชย' : ''}
                {activeWeekSession.note ? ` · ${activeWeekSession.note}` : ''}
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ หรือรหัส..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-bold text-slate-600 border-b border-slate-200/80">
                <tr>
                  <th className="py-3.5 px-4 w-14 text-center">ลำดับ</th>
                  <th className="py-3.5 px-4 w-28">รหัสนักเรียน</th>
                  <th className="py-3.5 px-4">ชื่อ-สกุล</th>
                  <th className="py-3.5 px-4 w-24">ห้อง/เลขที่</th>
                  <th className="py-3.5 px-4 w-44">สถานะ</th>
                  <th className="py-3.5 px-4 w-32 text-right">เวลาเช็คชื่อ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const info = getStudentStatusForWeek(student.id, activeWeekSession);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-500">
                        {student.orderNo}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-700">
                        {student.studentCode}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {student.fullName}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {student.grade}/{student.room} · {student.seatNo}
                      </td>
                      <td className="py-3 px-4">
                        {info.status === 'present' && (
                          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            มาเรียน
                          </span>
                        )}
                        {info.status === 'free' && (
                          <span className="inline-flex items-center gap-1.5 font-bold text-cyan-700">
                            <Gift className="w-4 h-4 shrink-0" />
                            ฟรีมาเรียน
                          </span>
                        )}
                        {info.status === 'absent' && (
                          <span className="inline-flex items-center gap-1.5 font-bold text-rose-600">
                            <XCircle className="w-4 h-4 shrink-0" />
                            ขาด / ไม่เข้าชุมนุม
                          </span>
                        )}
                        {info.status === 'upcoming' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                            <Clock className="w-4 h-4 shrink-0" />
                            รอเช็คชื่อ
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                        {info.status === 'free'
                          ? 'อัตโนมัติ'
                          : formatCheckedTime(info.checkedInAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
