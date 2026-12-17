import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  getBangkokNow,
  type Assignment,
  type AttendanceRecord,
  type AttendanceSession,
  type BangkokTimeInfo,
  type Student,
  type Submission,
} from './shared/clubData';
import { classroomApi, type AdminAuthStatus } from './lib/api';
import { ClubShell, type NavTab } from './components/ClubShell';
import { HomeView } from './components/HomeView';
import { AttendanceView } from './components/AttendanceView';
import { WorksheetsView } from './components/WorksheetsView';
import { SummaryView } from './components/SummaryView';
import { AdminView } from './components/AdminView';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedWorksheetId, setSelectedWorksheetId] = useState<string | null>(null);

  // Classroom live data from server/Supabase (zero localStorage/sessionStorage!)
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [clockInfo, setClockInfo] = useState<BangkokTimeInfo>(() => getBangkokNow());

  // Admin auth token stored strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus>({
    authenticated: false,
    needsSetup: false,
    usingEnvPassword: false,
  });

  const refreshClassroom = useCallback(async () => {
    try {
      const data = await classroomApi.getClassroom();
      setStudents(data.students);
      setSessions(data.sessions);
      setAttendance(data.attendance);
      setAssignments(data.assignments);
      setSubmissions(data.submissions);
      setClockInfo(data.serverTime);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ห้องเรียนได้'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdminStatus = useCallback(async (token: string | null) => {
    try {
      const status = await classroomApi.getAdminStatus(token);
      setAuthStatus(status);
      if (token && !status.authenticated) {
        setAdminToken(null);
      }
    } catch {
      // ignore transient network check
    }
  }, []);

  // Initial load
  useEffect(() => {
    void refreshClassroom();
    void refreshAdminStatus(null);
  }, [refreshClassroom, refreshAdminStatus]);

  // Real-time SSE updates from server whenever any student/teacher mutates data
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events');
      es.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.channel && parsed.channel !== 'connected') {
            void refreshClassroom();
          }
        } catch {
          // ignore keepalive frames
        }
      };
    } catch {
      // ignore if SSE unavailable
    }
    return () => {
      es?.close();
    };
  }, [refreshClassroom]);

  // Live 1-second Thailand clock tick
  useEffect(() => {
    const timer = setInterval(() => {
      setClockInfo(getBangkokNow());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleOpenWorksheet = (assignmentId: string) => {
    setSelectedWorksheetId(assignmentId);
    setActiveTab('worksheets');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (token: string) => {
    setAdminToken(token);
    void refreshAdminStatus(token);
  };

  const handleLogout = async () => {
    if (adminToken) {
      try {
        await classroomApi.logoutAdmin(adminToken);
      } catch {
        // ignore
      }
    }
    setAdminToken(null);
    void refreshAdminStatus(null);
    setActiveTab('home');
  };

  return (
    <ClubShell
      activeTab={activeTab}
      onNavigate={(tab) => {
        setActiveTab(tab);
        if (tab === 'admin') {
          void refreshAdminStatus(adminToken);
        }
      }}
      isAdmin={Boolean(adminToken)}
    >
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-600">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm font-semibold">กำลังโหลดข้อมูลจริงจากห้องเรียนสื่อสร้างสรรค์ ม.5...</p>
        </div>
      ) : loadError ? (
        <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl p-8 border border-rose-200 text-center space-y-4">
          <p className="text-base font-extrabold text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void refreshClassroom();
            }}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
          >
            ลองโหลดข้อมูลใหม่อีกครั้ง
          </button>
        </div>
      ) : (
        <>
          {activeTab === 'home' && (
            <HomeView
              serverTime={clockInfo}
              students={students}
              sessions={sessions}
              attendance={attendance}
              assignments={assignments}
              submissions={submissions}
              isAdmin={Boolean(adminToken)}
              onNavigate={setActiveTab}
              onOpenWorksheet={handleOpenWorksheet}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceView
              serverTime={clockInfo}
              students={students}
              sessions={sessions}
              attendance={attendance}
              onRefresh={refreshClassroom}
            />
          )}

          {activeTab === 'worksheets' && (
            <WorksheetsView
              assignments={assignments}
              students={students}
              submissions={submissions}
              initialAssignmentId={selectedWorksheetId}
              onRefresh={refreshClassroom}
            />
          )}

          {activeTab === 'summary' && (
            <SummaryView
              students={students}
              sessions={sessions}
              attendance={attendance}
              assignments={assignments}
              submissions={submissions}
            />
          )}

          {activeTab === 'admin' && (
            <AdminView
              adminToken={adminToken}
              authStatus={authStatus}
              onLoginSuccess={handleLoginSuccess}
              onLogout={handleLogout}
              students={students}
              sessions={sessions}
              attendance={attendance}
              assignments={assignments}
              submissions={submissions}
              onRefresh={refreshClassroom}
            />
          )}
        </>
      )}
    </ClubShell>
  );
}
