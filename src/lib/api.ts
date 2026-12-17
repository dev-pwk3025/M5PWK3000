import type {
  Assignment,
  AttendanceRecord,
  AttendanceSession,
  BangkokTimeInfo,
  Student,
  Submission,
  SupabaseStatusInfo,
} from '../shared/clubData';

export interface ClassroomPayload {
  serverTime: BangkokTimeInfo;
  students: Student[];
  sessions: AttendanceSession[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: Submission[];
}

export interface AdminAuthStatus {
  authenticated: boolean;
  needsSetup: boolean;
  usingEnvPassword: boolean;
}

async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
  adminToken?: string | null
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `เกิดข้อผิดพลาด (${res.status})`);
  }
  return data as T;
}

export const classroomApi = {
  getClassroom: () => apiFetch<ClassroomPayload>('/api/classroom'),

  getAdminStatus: (token?: string | null) =>
    apiFetch<AdminAuthStatus>('/api/admin/status', {}, token),

  claimAdminPassword: (password: string) =>
    apiFetch<{ token: string; message: string }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  loginAdmin: (password: string) =>
    apiFetch<{ token: string; message: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  logoutAdmin: (token: string) =>
    apiFetch<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }, token),

  studentCheckin: (studentId: string) =>
    apiFetch<{ ok: boolean; message: string; alreadyCheckedIn?: boolean }>('/api/attendance/checkin', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),

  adminMarkAttendance: (
    token: string,
    payload: { studentId: string; weekNo: number; status: 'present' | 'free' | 'absent' }
  ) =>
    apiFetch<{ ok: boolean; record: AttendanceRecord }>(
      '/api/attendance/admin',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  adminUpdateSession: (
    token: string,
    weekNo: number,
    payload: {
      sessionDate: string;
      startTime: string;
      endTime: string;
      isFreePresent: boolean;
      title?: string;
      note?: string;
    }
  ) =>
    apiFetch<{ ok: boolean; session: AttendanceSession }>(
      `/api/sessions/${weekNo}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  adminCreateStudent: (
    token: string,
    payload: { studentCode: string; fullName: string; grade: string; room: string; seatNo: number }
  ) =>
    apiFetch<{ ok: boolean; student: Student }>(
      '/api/students',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  adminUpdateStudent: (
    token: string,
    id: string,
    payload: {
      orderNo: number;
      studentCode: string;
      fullName: string;
      grade: string;
      room: string;
      seatNo: number;
    }
  ) =>
    apiFetch<{ ok: boolean; student: Student }>(
      `/api/students/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  adminDeleteStudent: (token: string, id: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/students/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  submitWorksheet: (payload: {
    assignmentId: string;
    studentId: string;
    promptText: string;
    answers: Record<string, string | boolean>;
    imageData: string;
    imageName: string;
  }) =>
    apiFetch<{ ok: boolean; message: string; submission: Submission }>('/api/submissions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminGradeSubmission: (
    token: string,
    id: string,
    payload: { score: number; teacherFeedback: string }
  ) =>
    apiFetch<{ ok: boolean; submission: Submission }>(
      `/api/submissions/${encodeURIComponent(id)}/grade`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  adminCreateAssignment: (
    token: string,
    payload: {
      code: string;
      title: string;
      mission: string;
      description: string;
      examplePrompt: string;
      maxScore: number;
      steps: string[];
      coverImage?: string;
    }
  ) =>
    apiFetch<{ ok: boolean; assignment: Assignment }>(
      '/api/assignments',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  adminGetSupabaseStatus: (token: string) =>
    apiFetch<SupabaseStatusInfo>('/api/admin/supabase-status', {}, token),

  adminSyncSupabase: (token: string) =>
    apiFetch<{ ok: boolean; message: string; status: SupabaseStatusInfo }>(
      '/api/admin/supabase-sync',
      { method: 'POST' },
      token
    ),
};
