import React, { useEffect, useState } from 'react';
import {
  CalendarCog,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Edit3,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  CLUB_INFO,
  SUPABASE_SCHEMA_SQL,
  formatThaiDate,
  getThaiDayNameFromDateStr,
  type Assignment,
  type AttendanceRecord,
  type AttendanceSession,
  type Student,
  type Submission,
  type SupabaseStatusInfo,
} from '../shared/clubData';
import { classroomApi, type AdminAuthStatus } from '../lib/api';

interface AdminViewProps {
  adminToken: string | null;
  authStatus: AdminAuthStatus;
  onLoginSuccess: (token: string) => void;
  onLogout: () => void;
  students: Student[];
  sessions: AttendanceSession[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: Submission[];
  onRefresh: () => Promise<void>;
}

type AdminTab = 'students' | 'sessions' | 'grading' | 'database';

export function AdminView({
  adminToken,
  authStatus,
  onLoginSuccess,
  onLogout,
  students,
  sessions,
  attendance,
  assignments,
  submissions,
  onRefresh,
}: AdminViewProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('students');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Student CRUD state
  const [newStudent, setNewStudent] = useState({
    studentCode: '',
    fullName: '',
    grade: 'ม.5',
    room: '',
    seatNo: '',
  });
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Session customization state
  const [selectedWeekNo, setSelectedWeekNo] = useState<number>(5);
  const activeSession = sessions.find((s) => s.weekNo === selectedWeekNo) || sessions[0];
  const [sessionForm, setSessionForm] = useState({
    sessionDate: activeSession?.sessionDate || '2026-12-03',
    startTime: activeSession?.startTime || '14:55',
    endTime: activeSession?.endTime || '15:50',
    isFreePresent: activeSession?.isFreePresent || false,
    title: activeSession?.title || '',
    note: activeSession?.note || '',
  });

  useEffect(() => {
    if (activeSession) {
      setSessionForm({
        sessionDate: activeSession.sessionDate,
        startTime: activeSession.startTime,
        endTime: activeSession.endTime,
        isFreePresent: activeSession.isFreePresent,
        title: activeSession.title,
        note: activeSession.note || '',
      });
    }
  }, [activeSession?.weekNo, activeSession?.sessionDate]);

  // Grading & Real-Time Assignment state
  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { score: string; teacherFeedback: string }>
  >({});
  const [showNewAssignment, setShowNewAssignment] = useState(false);
  const [newWs, setNewWs] = useState({
    code: '',
    title: '',
    mission: '',
    description: '',
    examplePrompt: '',
    maxScore: '20',
    stepsText: '',
  });

  // Supabase DB Status (Admin-only!)
  const [dbStatus, setDbStatus] = useState<SupabaseStatusInfo | null>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const loadDbStatus = async () => {
    if (!adminToken) return;
    setDbLoading(true);
    try {
      const status = await classroomApi.adminGetSupabaseStatus(adminToken);
      setDbStatus(status);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถตรวจสอบสถานะฐานข้อมูลได้',
      });
    } finally {
      setDbLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken && activeTab === 'database') {
      void loadDbStatus();
    }
  }, [adminToken, activeTab]);

  // Auth submit
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (authStatus.needsSetup) {
      if (password.trim().length < 6) {
        setAuthError('กรุณาตั้งรหัสผ่านความยาวอย่างน้อย 6 ตัวอักษร');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
        return;
      }
      setAuthLoading(true);
      try {
        const res = await classroomApi.claimAdminPassword(password.trim());
        setPassword('');
        setConfirmPassword('');
        onLoginSuccess(res.token);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'ไม่สามารถตั้งรหัสผ่านได้');
      } finally {
        setAuthLoading(false);
      }
    } else {
      setAuthLoading(true);
      try {
        const res = await classroomApi.loginAdmin(password.trim());
        setPassword('');
        onLoginSuccess(res.token);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'รหัสผ่านไม่ถูกต้อง');
      } finally {
        setAuthLoading(false);
      }
    }
  };

  // --- LOGIN / FIRST-RUN SETUP SCREEN ---
  if (!adminToken) {
    return (
      <div className="max-w-lg mx-auto my-8">
        <div className="prism-frame rounded-3xl p-7 sm:p-9 shadow-sm space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white flex items-center justify-center shadow-md shrink-0">
              <KeyRound className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-semibold text-indigo-700">
                พื้นที่เฉพาะครูประจำชุมนุม · {CLUB_INFO.teacherName}
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {authStatus.needsSetup
                  ? 'ตั้งรหัสผ่านครูผู้ดูแลระบบครั้งแรก'
                  : 'เข้าสู่ระบบครูผู้ดูแลระบบ'}
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {authStatus.needsSetup
              ? 'กำหนดรหัสผ่านสำหรับครูผู้ดูแลระบบเพื่อเปิดใช้งานการเพิ่ม/แก้ไข/ลบนักเรียน กำหนดวันเช็คชื่อพิเศษ ตรวจให้คะแนน และตั้งค่าฐานข้อมูล Supabase จริง'
              : 'กรุณากรอกรหัสผ่านครูผู้ดูแลระบบ เพื่อจัดการรายชื่อนักเรียน กำหนดวันเช็คชื่อกรณีเรียนไม่ตรงวันพฤหัสบดี ตรวจให้คะแนน และตั้งค่าฐานข้อมูล'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-pw" className="block text-sm font-bold text-slate-800">
                รหัสผ่านครูผู้ดูแลระบบ
              </label>
              <input
                id="admin-pw"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={authStatus.needsSetup ? 'ตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษร' : 'กรอกรหัสผ่าน...'}
                className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {authStatus.needsSetup && (
              <div className="space-y-1.5">
                <label htmlFor="admin-pw-confirm" className="block text-sm font-bold text-slate-800">
                  ยืนยันรหัสผ่านอีกครั้ง
                </label>
                <input
                  id="admin-pw-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="พิมพ์รหัสผ่านให้ตรงกัน"
                  className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {authError && (
              <div className="rounded-xl px-4 py-3 bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-12 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 shadow-md hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
            >
              {authLoading
                ? 'กำลังตรวจสอบ...'
                : authStatus.needsSetup
                  ? 'บันทึกรหัสผ่านและเข้าสู่ระบบ'
                  : 'เข้าสู่ระบบผู้ดูแล'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED ADMIN HANDLERS ---
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await classroomApi.adminCreateStudent(adminToken, {
        studentCode: newStudent.studentCode.trim(),
        fullName: newStudent.fullName.trim(),
        grade: newStudent.grade.trim() || 'ม.5',
        room: newStudent.room.trim(),
        seatNo: Number(newStudent.seatNo),
      });
      setNewStudent({ studentCode: '', fullName: '', grade: 'ม.5', room: '', seatNo: '' });
      setNotice({ type: 'success', text: 'เพิ่มรายชื่อนักเรียนเรียบร้อยแล้ว' });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'เพิ่มรายชื่อนักเรียนไม่สำเร็จ',
      });
    }
  };

  const handleSaveEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setNotice(null);
    try {
      await classroomApi.adminUpdateStudent(adminToken, editingStudent.id, {
        orderNo: editingStudent.orderNo,
        studentCode: editingStudent.studentCode,
        fullName: editingStudent.fullName,
        grade: editingStudent.grade,
        room: editingStudent.room,
        seatNo: editingStudent.seatNo,
      });
      setEditingStudent(null);
      setNotice({ type: 'success', text: 'แก้ไขข้อมูลนักเรียนเรียบร้อยแล้ว' });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'แก้ไขข้อมูลนักเรียนไม่สำเร็จ',
      });
    }
  };

  const handleDeleteStudent = async (id: string) => {
    setNotice(null);
    try {
      await classroomApi.adminDeleteStudent(adminToken, id);
      setConfirmDeleteId(null);
      setNotice({ type: 'success', text: 'ลบรายชื่อนักเรียนออกจากระบบแล้ว' });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'ลบรายชื่อนักเรียนไม่สำเร็จ',
      });
    }
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    setNotice(null);
    try {
      await classroomApi.adminUpdateSession(adminToken, activeSession.weekNo, sessionForm);
      setNotice({
        type: 'success',
        text: `บันทึกตารางเช็คชื่อสัปดาห์ที่ ${activeSession.weekNo} (${formatThaiDate(
          sessionForm.sessionDate
        )}) เรียบร้อยแล้ว`,
      });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกวันที่เช็คชื่อไม่สำเร็จ',
      });
    }
  };

  const handleManualAttendance = async (
    studentId: string,
    status: 'present' | 'free' | 'absent'
  ) => {
    if (!activeSession) return;
    setNotice(null);
    try {
      await classroomApi.adminMarkAttendance(adminToken, {
        studentId,
        weekNo: activeSession.weekNo,
        status,
      });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปเดตการมาเรียนไม่สำเร็จ',
      });
    }
  };

  const handleSaveGrade = async (sub: Submission) => {
    const draft = gradeDrafts[sub.id] || {
      score: sub.score !== null ? String(sub.score) : '',
      teacherFeedback: sub.teacherFeedback || '',
    };
    const numericScore = Number(draft.score);
    if (draft.score === '' || Number.isNaN(numericScore)) {
      setNotice({ type: 'error', text: 'กรุณากรอกตัวเลขคะแนนก่อนกดบันทึก' });
      return;
    }
    setNotice(null);
    try {
      await classroomApi.adminGradeSubmission(adminToken, sub.id, {
        score: numericScore,
        teacherFeedback: draft.teacherFeedback,
      });
      setNotice({ type: 'success', text: 'บันทึกคะแนนและความเห็นครูเรียบร้อยแล้ว' });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกคะแนนไม่สำเร็จ',
      });
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const steps = newWs.stepsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await classroomApi.adminCreateAssignment(adminToken, {
        code: newWs.code.trim(),
        title: newWs.title.trim(),
        mission: newWs.mission.trim(),
        description: newWs.description.trim(),
        examplePrompt: newWs.examplePrompt.trim(),
        maxScore: Number(newWs.maxScore) || 20,
        steps,
      });
      setNewWs({
        code: '',
        title: '',
        mission: '',
        description: '',
        examplePrompt: '',
        maxScore: '20',
        stepsText: '',
      });
      setShowNewAssignment(false);
      setNotice({ type: 'success', text: 'มอบหมายใบงานใหม่แบบเรียลไทม์เรียบร้อยแล้ว' });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'สร้างใบงานไม่สำเร็จ',
      });
    }
  };

  const handleSyncSupabase = async () => {
    setDbLoading(true);
    setNotice(null);
    try {
      const res = await classroomApi.adminSyncSupabase(adminToken);
      setDbStatus(res.status);
      setNotice({ type: 'success', text: res.message });
      await onRefresh();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'ซิงค์ข้อมูลขึ้น Supabase ไม่สำเร็จ',
      });
    } finally {
      setDbLoading(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      setNotice({ type: 'error', text: 'ไม่สามารถคัดลอก SQL อัตโนมัติได้' });
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'students', label: `รายชื่อนักเรียน (${students.length})`, icon: Users },
      { id: 'sessions', label: 'วันเช็คชื่อพิเศษ & 20 สัปดาห์', icon: CalendarCog },
      { id: 'grading', label: `ตรวจให้คะแนน (${submissions.length})`, icon: ClipboardCheck },
      { id: 'database', label: 'ตั้งค่าฐานข้อมูล Supabase จริง', icon: Database },
    ];

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              เข้าสู่ระบบครูผู้ดูแลระบบแล้ว · {CLUB_INFO.teacherName}
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">
              ศูนย์จัดการห้องเรียนชุมนุมสื่อสร้างสรรค์ ม.5
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>ออกจากระบบครู</span>
        </button>
      </section>

      {/* Admin Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setNotice(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white border-transparent shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3 border ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            {notice.text}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: STUDENTS CRUD */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddStudent}
            className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-4"
          >
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-600" />
              <span>เพิ่มนักเรียนเข้าชุมนุม</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <input
                type="text"
                required
                placeholder="รหัสนักเรียน (เช่น 29999)"
                value={newStudent.studentCode}
                onChange={(e) => setNewStudent((p) => ({ ...p, studentCode: e.target.value }))}
                className="h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                required
                placeholder="ชื่อ-สกุล (เช่น นาย... / นางสาว...)"
                value={newStudent.fullName}
                onChange={(e) => setNewStudent((p) => ({ ...p, fullName: e.target.value }))}
                className="lg:col-span-2 h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                required
                placeholder="ห้อง (เช่น 9)"
                value={newStudent.room}
                onChange={(e) => setNewStudent((p) => ({ ...p, room: e.target.value }))}
                className="h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="เลขที่"
                value={newStudent.seatNo}
                onChange={(e) => setNewStudent((p) => ({ ...p, seatNo: e.target.value }))}
                className="h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="h-11 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-105 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มนักเรียน</span>
              </button>
            </div>
          </form>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-bold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4 w-16 text-center">ลำดับ</th>
                    <th className="py-3.5 px-4 w-28">รหัสนักเรียน</th>
                    <th className="py-3.5 px-4">ชื่อ-สกุล</th>
                    <th className="py-3.5 px-4 w-20">ชั้น</th>
                    <th className="py-3.5 px-4 w-20">ห้อง</th>
                    <th className="py-3.5 px-4 w-20">เลขที่</th>
                    <th className="py-3.5 px-4 w-44 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((stu) => {
                    const isEditing = editingStudent?.id === stu.id;
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              min={1}
                              value={editingStudent.orderNo}
                              onChange={(e) =>
                                setEditingStudent({
                                  ...editingStudent,
                                  orderNo: Number(e.target.value),
                                })
                              }
                              className="w-14 px-2 py-1 rounded-lg border border-indigo-300 text-center text-xs"
                            />
                          ) : (
                            stu.orderNo
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingStudent.studentCode}
                              onChange={(e) =>
                                setEditingStudent({
                                  ...editingStudent,
                                  studentCode: e.target.value,
                                })
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-indigo-300 text-xs"
                            />
                          ) : (
                            stu.studentCode
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingStudent.fullName}
                              onChange={(e) =>
                                setEditingStudent({
                                  ...editingStudent,
                                  fullName: e.target.value,
                                })
                              }
                              className="w-full px-2.5 py-1 rounded-lg border border-indigo-300 text-sm"
                            />
                          ) : (
                            stu.fullName
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingStudent.grade}
                              onChange={(e) =>
                                setEditingStudent({ ...editingStudent, grade: e.target.value })
                              }
                              className="w-16 px-2 py-1 rounded-lg border border-indigo-300 text-xs"
                            />
                          ) : (
                            stu.grade
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingStudent.room}
                              onChange={(e) =>
                                setEditingStudent({ ...editingStudent, room: e.target.value })
                              }
                              className="w-16 px-2 py-1 rounded-lg border border-indigo-300 text-xs"
                            />
                          ) : (
                            stu.room
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              min={1}
                              value={editingStudent.seatNo}
                              onChange={(e) =>
                                setEditingStudent({
                                  ...editingStudent,
                                  seatNo: Number(e.target.value),
                                })
                              }
                              className="w-16 px-2 py-1 rounded-lg border border-indigo-300 text-xs"
                            />
                          ) : (
                            stu.seatNo
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleSaveEditStudent}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                              >
                                บันทึก
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingStudent(null)}
                                className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : confirmDeleteId === stu.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(stu.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                              >
                                ยืนยันลบ
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingStudent({ ...stu })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(stu.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                ลบ
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM SESSION DATES & MANUAL ATTENDANCE */}
      {activeTab === 'sessions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Select Week & Set Custom Check-in Date */}
          <form
            onSubmit={handleSaveSession}
            className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-4"
          >
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                ตั้งวันที่เช็คชื่อ (กรณีเรียนไม่ตรงวันพฤหัสบดี)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                เลือกสัปดาห์ที่ต้องการปรับวันที่เรียนชดเชย ปรับช่วงเวลา หรือตั้งเป็นสัปดาห์ฟรีมาทุกคน
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-800">เลือกสัปดาห์เรียน</label>
              <select
                value={selectedWeekNo}
                onChange={(e) => setSelectedWeekNo(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
              >
                {sessions.map((s) => (
                  <option key={s.weekNo} value={s.weekNo}>
                    สัปดาห์ที่ {s.weekNo} — {formatThaiDate(s.sessionDate)} (
                    {getThaiDayNameFromDateStr(s.sessionDate)})
                    {s.isFreePresent ? ' [ฟรี]' : s.isCustomDate ? ' [กำหนดเอง]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-800">
                วันที่เปิดเช็คชื่อ (กำหนดวันใดก็ได้)
              </label>
              <input
                type="date"
                required
                value={sessionForm.sessionDate}
                onChange={(e) => setSessionForm((p) => ({ ...p, sessionDate: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <p className="text-xs text-indigo-700 font-medium">
                ตรงกับ: {getThaiDayNameFromDateStr(sessionForm.sessionDate)}ที่{' '}
                {formatThaiDate(sessionForm.sessionDate)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-slate-800">เวลาเริ่มเช็คชื่อ</label>
                <input
                  type="time"
                  required
                  value={sessionForm.startTime}
                  onChange={(e) => setSessionForm((p) => ({ ...p, startTime: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-slate-800">เวลาปิดเช็คชื่อ</label>
                <input
                  type="time"
                  required
                  value={sessionForm.endTime}
                  onChange={(e) => setSessionForm((p) => ({ ...p, endTime: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-800">หมายเหตุ (ถ้ามี)</label>
              <input
                type="text"
                placeholder="เช่น เรียนชดเชยวันหยุดราชการ"
                value={sessionForm.note}
                onChange={(e) => setSessionForm((p) => ({ ...p, note: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={sessionForm.isFreePresent}
                onChange={(e) => setSessionForm((p) => ({ ...p, isFreePresent: e.target.checked }))}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>ให้ฟรีมาเรียนทุกคนในสัปดาห์นี้</span>
            </label>

            <button
              type="submit"
              className="w-full h-11 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:brightness-110 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกการตั้งค่าสัปดาห์ที่ {selectedWeekNo}</span>
            </button>
          </form>

          {/* Right: Manual Attendance Override for Selected Week */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">
                ปรับสถานะการมาเรียนรายบุคคล — สัปดาห์ที่ {selectedWeekNo} (
                {activeSession ? formatThaiDate(activeSession.sessionDate) : ''})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ครูสามารถกดบันทึก มาเรียน / ฟรี / ขาด แทนนักเรียนได้ทันที
              </p>
            </div>
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {students.map((stu) => {
                const rec = attendance.find(
                  (a) => a.studentId === stu.id && a.weekNo === selectedWeekNo
                );
                const effectiveStatus = rec
                  ? rec.status
                  : activeSession?.isFreePresent
                    ? 'free'
                    : 'absent';

                return (
                  <div
                    key={stu.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {stu.orderNo}. {stu.fullName}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {stu.studentCode} · ม.5/{stu.room} เลขที่ {stu.seatNo}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { key: 'present', label: 'มาเรียน', activeCls: 'bg-emerald-600 text-white' },
                          { key: 'free', label: 'ฟรี', activeCls: 'bg-cyan-600 text-white' },
                          { key: 'absent', label: 'ขาด', activeCls: 'bg-rose-600 text-white' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleManualAttendance(stu.id, opt.key)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            effectiveStatus === opt.key
                              ? opt.activeCls
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GRADING & REAL-TIME ASSIGNMENT CREATION */}
      {activeTab === 'grading' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                ตรวจผลงานที่ส่งเข้ามาจริง ({submissions.length} รายการ)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                ให้คะแนนรายใบงานและส่งความเห็นกลับแบบเรียลไทม์ คะแนนจะรวมเข้าตารางสรุป 100 คะแนนทันที
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewAssignment((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-indigo-600 shadow-sm hover:brightness-110 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showNewAssignment ? 'ซ่อนฟอร์มสร้างใบงาน' : 'มอบหมายใบงานเพิ่มแบบเรียลไทม์'}</span>
            </button>
          </div>

          {showNewAssignment && (
            <form
              onSubmit={handleCreateAssignment}
              className="bg-white rounded-3xl p-6 border border-fuchsia-200 shadow-xs space-y-4"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                สร้างใบงานใหม่ (แสดงผลทันทีที่หน้านักเรียนแบบเรียลไทม์)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="รหัสใบงาน เช่น ใบงานที่ 6"
                  value={newWs.code}
                  onChange={(e) => setNewWs((p) => ({ ...p, code: e.target.value }))}
                  className="h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="ชื่อใบงาน"
                  value={newWs.title}
                  onChange={(e) => setNewWs((p) => ({ ...p, title: e.target.value }))}
                  className="h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  placeholder="คะแนนเต็ม"
                  value={newWs.maxScore}
                  onChange={(e) => setNewWs((p) => ({ ...p, maxScore: e.target.value }))}
                  className="h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <input
                type="text"
                required
                placeholder="ภารกิจหลักของใบงาน"
                value={newWs.mission}
                onChange={(e) => setNewWs((p) => ({ ...p, mission: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={2}
                placeholder="คำอธิบายเพิ่มเติม"
                value={newWs.description}
                onChange={(e) => setNewWs((p) => ({ ...p, description: e.target.value }))}
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={2}
                placeholder="ตัวอย่าง Prompt"
                value={newWs.examplePrompt}
                onChange={(e) => setNewWs((p) => ({ ...p, examplePrompt: e.target.value }))}
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={3}
                placeholder="ขั้นตอนการปฏิบัติ (แยกบรรทัดละ 1 ขั้นตอน)"
                value={newWs.stepsText}
                onChange={(e) => setNewWs((p) => ({ ...p, stepsText: e.target.value }))}
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 cursor-pointer"
              >
                ประกาศมอบหมายใบงานทันที
              </button>
            </form>
          )}

          {submissions.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 border border-dashed border-slate-300 text-center space-y-1.5">
              <ClipboardCheck className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-base font-bold text-slate-700">ยังไม่มีผลงานที่นักเรียนส่งเข้ามา</p>
              <p className="text-xs text-slate-500">
                เมื่อนักเรียนส่งใบงานพร้อมแนบไฟล์ภาพ รายการจะปรากฏที่นี่ทันทีเพื่อให้ครูตรวจให้คะแนน
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((sub) => {
                const stu = students.find((s) => s.id === sub.studentId);
                const ws = assignments.find((a) => a.id === sub.assignmentId);
                const draft = gradeDrafts[sub.id] || {
                  score: sub.score !== null ? String(sub.score) : '',
                  teacherFeedback: sub.teacherFeedback || '',
                };

                return (
                  <article
                    key={sub.id}
                    className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-5"
                  >
                    <div className="lg:col-span-4 rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3]">
                      <img
                        src={sub.imageData}
                        alt={`ผลงานของ ${stu?.fullName || ''}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="lg:col-span-8 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-fuchsia-700">
                              {ws?.code} · {ws?.title}
                            </p>
                            <h3 className="text-lg font-extrabold text-slate-900">
                              {stu ? `${stu.fullName} (${stu.studentCode} · ม.5/${stu.room})` : sub.studentId}
                            </h3>
                          </div>
                          <span className="font-mono tabular-nums text-sm font-extrabold text-indigo-700">
                            {sub.score !== null ? `${sub.score}/${ws?.maxScore ?? 20} คะแนน` : 'ยังไม่ให้คะแนน'}
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700 space-y-1">
                          <p className="font-bold text-slate-800">Prompt ฉบับสมบูรณ์:</p>
                          <p className="leading-relaxed">{sub.promptText}</p>
                        </div>

                        {Object.keys(sub.answers || {}).length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {Object.entries(sub.answers).map(([k, v]) => {
                              const fieldDef = ws?.fields.find((f) => f.key === k);
                              return (
                                <div key={k} className="bg-slate-50 rounded-xl px-3 py-2">
                                  <span className="font-bold text-slate-600">
                                    {fieldDef?.label || k}:{' '}
                                  </span>
                                  <span className="text-slate-900">
                                    {typeof v === 'boolean' ? (v ? 'ผ่านการตรวจสอบ' : 'ยังไม่ติ๊ก') : v}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-xs font-bold text-slate-700">
                            คะแนน (เต็ม {ws?.maxScore ?? 20})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={ws?.maxScore ?? 20}
                            value={draft.score}
                            onChange={(e) =>
                              setGradeDrafts((prev) => ({
                                ...prev,
                                [sub.id]: { ...draft, score: e.target.value },
                              }))
                            }
                            className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono text-sm"
                          />
                        </div>
                        <div className="sm:col-span-6 space-y-1">
                          <label className="block text-xs font-bold text-slate-700">
                            ความเห็นครูผู้สอน
                          </label>
                          <input
                            type="text"
                            placeholder="เช่น จัดองค์ประกอบและเขียน Prompt ได้ดีมาก"
                            value={draft.teacherFeedback}
                            onChange={(e) =>
                              setGradeDrafts((prev) => ({
                                ...prev,
                                [sub.id]: { ...draft, teacherFeedback: e.target.value },
                              }))
                            }
                            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <button
                            type="button"
                            onClick={() => handleSaveGrade(sub)}
                            className="w-full h-10 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-105 cursor-pointer"
                          >
                            บันทึกคะแนน
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SUPABASE REAL DATABASE SETTINGS (Strictly Admin-Only!) */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-violet-700">
                  ส่วนนี้ซ่อนจากหน้าแรกและเข้าถึงได้เฉพาะครูผู้ดูแลระบบเท่านั้น
                </p>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                  การเชื่อมต่อฐานข้อมูลจริง Supabase
                </h2>
                <p className="text-xs font-mono text-slate-600 mt-1 break-all">
                  {dbStatus?.url || CLUB_INFO.supabaseUrl}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={loadDbStatus}
                  disabled={dbLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${dbLoading ? 'animate-spin' : ''}`} />
                  <span>ทดสอบการเชื่อมต่อ</span>
                </button>
                <button
                  type="button"
                  onClick={handleSyncSupabase}
                  disabled={dbLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:brightness-110 cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  <span>ซิงค์ข้อมูลตั้งต้นขึ้น Supabase</span>
                </button>
              </div>
            </div>

            {dbStatus && (
              <div
                className={`rounded-2xl p-4 border text-sm ${
                  dbStatus.connected && dbStatus.tablesReady
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <p className="font-bold">
                  สถานะปัจจุบัน:{' '}
                  {dbStatus.connected && dbStatus.tablesReady
                    ? 'เชื่อมต่อฐานข้อมูลจริง Supabase พร้อมบันทึกข้อมูลทุกรายการแล้ว'
                    : 'รอตั้งค่า SUPABASE_KEY ในหน้า Secrets หรือสร้างตาราง SQL ใน Supabase'}
                </p>
                {dbStatus.lastError && (
                  <p className="text-xs mt-1 opacity-90">{dbStatus.lastError}</p>
                )}
              </div>
            )}

            <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <p className="font-bold text-slate-800">ขั้นตอนเปิดบันทึกข้อมูลลง Supabase จริง:</p>
              <p>
                1. เปิด Supabase SQL Editor ของโปรเจกต์{' '}
                <span className="font-mono text-indigo-700">{CLUB_INFO.supabaseUrl}</span> แล้วรันคำสั่ง SQL ด้านล่างเพื่อสร้างตารางทั้ง 6 ตาราง
              </p>
              <p>
                2. ตั้งค่า Environment Secret ชื่อ <span className="font-mono font-bold">SUPABASE_KEY</span>{' '}
                (ใช้ Service Role Key หรือ Anon Key) และ <span className="font-mono font-bold">ADMIN_PASSWORD</span>{' '}
                ในแผง Secrets ของระบบ (ไม่เก็บคีย์ไว้ในโค้ดหรือเบราว์เซอร์)
              </p>
              <p>
                3. กดปุ่ม <strong>"ซิงค์ข้อมูลตั้งต้นขึ้น Supabase"</strong> เพื่อบันทึกรายชื่อนักเรียน 20 คน ตาราง 20 สัปดาห์ และใบงาน 5 ใบงานลงฐานข้อมูลจริงทันที
              </p>
            </div>
          </section>

          <section className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-extrabold text-slate-900">
                คำสั่ง SQL สร้างตารางใน Supabase (PostgreSQL)
              </h3>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 cursor-pointer"
              >
                {copiedSql ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">คัดลอก SQL แล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>คัดลอกคำสั่ง SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 rounded-2xl bg-slate-950 text-cyan-100 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed">
              {SUPABASE_SCHEMA_SQL}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
