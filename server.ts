import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  CLUB_INFO,
  DEFAULT_ASSIGNMENTS,
  DEFAULT_SESSIONS,
  OFFICIAL_STUDENTS,
  getBangkokNow,
  isTimeWithinWindow,
  timeToMinutes,
  type Assignment,
  type AttendanceRecord,
  type AttendanceSession,
  type Student,
  type Submission,
  type SupabaseStatusInfo,
} from './src/shared/clubData.ts';

const PORT = Number(process.env.PORT) || 3000;
const SUPABASE_URL = (process.env.SUPABASE_URL || CLUB_INFO.supabaseUrl).trim();
const SUPABASE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  ''
).trim();

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

// Server-side in-memory store (only used when SUPABASE_KEY is not configured yet or tables not yet created).
// Contains ONLY the official 20 students, 20 sessions, and 5 worksheets — zero fake submissions or browser storage.
let memStudents: Student[] = OFFICIAL_STUDENTS.map((s) => ({ ...s }));
let memSessions: AttendanceSession[] = DEFAULT_SESSIONS.map((s) => ({ ...s }));
let memAttendance: AttendanceRecord[] = [];
let memAssignments: Assignment[] = DEFAULT_ASSIGNMENTS.map((a) => ({
  ...a,
  steps: [...a.steps],
  fields: a.fields.map((f) => ({ ...f })),
}));
let memSubmissions: Submission[] = [];
let claimedAdminHash: string | null = null;

// Track live Supabase readiness
let supabaseStatus: SupabaseStatusInfo = {
  url: SUPABASE_URL,
  configured: Boolean(supabase),
  connected: false,
  mode: 'server-memory',
  lastError: supabase ? null : 'ยังไม่ได้ตั้งค่า SUPABASE_KEY ในหน้า Secrets ของระบบ',
  tablesReady: false,
  checkedAt: new Date().toISOString(),
};

// Active admin Bearer tokens held strictly in server memory
const adminSessions = new Map<string, number>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

// Real-time SSE clients
const sseClients = new Set<Response>();

function broadcastRealtime(channel: string, detail?: Record<string, unknown>): void {
  const payload = JSON.stringify({
    channel,
    timestamp: new Date().toISOString(),
    ...(detail || {}),
  });
  for (const res of sseClients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

// Security helpers for password hashing & constant-time checks
function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Validate uploaded image data URL (strict MIME + binary magic bytes + 5MB cap)
function validateImageDataUrl(dataUrl: string): { valid: boolean; reason?: string } {
  if (!dataUrl) return { valid: true };
  if (typeof dataUrl !== 'string') return { valid: false, reason: 'รูปแบบไฟล์ภาพไม่ถูกต้อง' };
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { valid: false, reason: 'รองรับเฉพาะไฟล์ภาพ PNG, JPG หรือ WEBP เท่านั้น' };
  }
  const mime = match[1];
  const base64Body = match[2];
  const approxBytes = Math.floor((base64Body.length * 3) / 4);
  if (approxBytes > 5 * 1024 * 1024) {
    return { valid: false, reason: 'ขนาดไฟล์ภาพต้องไม่เกิน 5 MB' };
  }
  const headerBuf = Buffer.from(base64Body.slice(0, 32), 'base64');
  if (mime === 'image/png') {
    const isPng =
      headerBuf.length >= 8 &&
      headerBuf[0] === 0x89 &&
      headerBuf[1] === 0x50 &&
      headerBuf[2] === 0x4e &&
      headerBuf[3] === 0x47;
    if (!isPng) return { valid: false, reason: 'ไฟล์ PNG ไม่ถูกต้อง' };
  } else if (mime === 'image/jpeg') {
    const isJpg = headerBuf.length >= 3 && headerBuf[0] === 0xff && headerBuf[1] === 0xd8 && headerBuf[2] === 0xff;
    if (!isJpg) return { valid: false, reason: 'ไฟล์ JPG ไม่ถูกต้อง' };
  } else if (mime === 'image/webp') {
    const isWebp =
      headerBuf.length >= 12 &&
      headerBuf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      headerBuf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (!isWebp) return { valid: false, reason: 'ไฟล์ WEBP ไม่ถูกต้อง' };
  }
  return { valid: true };
}

function validateSafeImageUrlOrData(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/src/assets/images/')) return true;
  if (value.startsWith('data:image/')) return validateImageDataUrl(value).valid;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Supabase row mappers
function mapStudentFromDb(row: Record<string, unknown>): Student {
  return {
    id: String(row.id),
    orderNo: Number(row.order_no ?? 1),
    studentCode: String(row.student_code ?? ''),
    fullName: String(row.full_name ?? ''),
    grade: String(row.grade ?? 'ม.5'),
    room: String(row.room ?? ''),
    seatNo: Number(row.seat_no ?? 1),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapStudentToDb(s: Student) {
  return {
    id: s.id,
    order_no: s.orderNo,
    student_code: s.studentCode,
    full_name: s.fullName,
    grade: s.grade,
    room: s.room,
    seat_no: s.seatNo,
  };
}

function mapSessionFromDb(row: Record<string, unknown>): AttendanceSession {
  return {
    weekNo: Number(row.week_no),
    sessionDate: String(row.session_date),
    title: String(row.title),
    isFreePresent: Boolean(row.is_free_present),
    isCustomDate: Boolean(row.is_custom_date),
    startTime: String(row.start_time || '14:55'),
    endTime: String(row.end_time || '15:50'),
    note: row.note ? String(row.note) : '',
  };
}

function mapSessionToDb(s: AttendanceSession) {
  return {
    week_no: s.weekNo,
    session_date: s.sessionDate,
    title: s.title,
    is_free_present: s.isFreePresent,
    is_custom_date: s.isCustomDate,
    start_time: s.startTime,
    end_time: s.endTime,
    note: s.note || '',
  };
}

function mapAttendanceFromDb(row: Record<string, unknown>): AttendanceRecord {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    weekNo: Number(row.week_no),
    sessionDate: String(row.session_date),
    status: (row.status as AttendanceRecord['status']) || 'present',
    checkedInAt: String(row.checked_in_at || new Date().toISOString()),
    source: (row.source as AttendanceRecord['source']) || 'student',
  };
}

function mapAssignmentFromDb(row: Record<string, unknown>): Assignment {
  return {
    id: String(row.id),
    orderNo: Number(row.order_no ?? 1),
    code: String(row.code ?? ''),
    title: String(row.title ?? ''),
    mission: String(row.mission ?? ''),
    description: String(row.description ?? ''),
    steps: Array.isArray(row.steps) ? (row.steps as string[]) : [],
    topicOptions: Array.isArray(row.topic_options) ? (row.topic_options as string[]) : undefined,
    requiredElements: Array.isArray(row.required_elements) ? (row.required_elements as string[]) : undefined,
    examplePrompt: String(row.example_prompt ?? ''),
    maxScore: Number(row.max_score ?? 20),
    coverImage: String(row.cover_image ?? ''),
    fields: Array.isArray(row.fields) ? (row.fields as Assignment['fields']) : [],
    isActive: row.is_active !== false,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapAssignmentToDb(a: Assignment) {
  return {
    id: a.id,
    order_no: a.orderNo,
    code: a.code,
    title: a.title,
    mission: a.mission,
    description: a.description,
    steps: a.steps,
    topic_options: a.topicOptions ?? null,
    required_elements: a.requiredElements ?? null,
    example_prompt: a.examplePrompt,
    max_score: a.maxScore,
    cover_image: a.coverImage,
    fields: a.fields,
    is_active: a.isActive,
    updated_at: new Date().toISOString(),
  };
}

function mapSubmissionFromDb(row: Record<string, unknown>): Submission {
  return {
    id: String(row.id),
    assignmentId: String(row.assignment_id),
    studentId: String(row.student_id),
    promptText: String(row.prompt_text ?? ''),
    answers:
      row.answers && typeof row.answers === 'object'
        ? (row.answers as Record<string, string | boolean>)
        : {},
    imageData: String(row.image_data ?? ''),
    imageName: String(row.image_name ?? ''),
    submittedAt: String(row.submitted_at || new Date().toISOString()),
    score: row.score === null || row.score === undefined ? null : Number(row.score),
    teacherFeedback: String(row.teacher_feedback ?? ''),
    gradedAt: row.graded_at ? String(row.graded_at) : null,
  };
}

async function checkSupabaseConnection(autoSeedIfEmpty = false): Promise<SupabaseStatusInfo> {
  if (!supabase) {
    supabaseStatus = {
      url: SUPABASE_URL,
      configured: false,
      connected: false,
      mode: 'server-memory',
      lastError: 'ยังไม่ได้ตั้งค่า SUPABASE_KEY ในหน้า Secrets ของระบบ',
      tablesReady: false,
      checkedAt: new Date().toISOString(),
    };
    return supabaseStatus;
  }

  try {
    const { data: studentRows, error: studentErr } = await supabase
      .from('club_students')
      .select('id')
      .limit(1);

    if (studentErr) {
      supabaseStatus = {
        url: SUPABASE_URL,
        configured: true,
        connected: false,
        mode: 'server-memory',
        lastError: `เชื่อมต่อ Supabase ได้แต่ยังต้องสร้างตาราง (${studentErr.message})`,
        tablesReady: false,
        checkedAt: new Date().toISOString(),
      };
      return supabaseStatus;
    }

    if (autoSeedIfEmpty && (!studentRows || studentRows.length === 0)) {
      await seedInitialDataToSupabase();
    }

    // Also load claimed admin hash from Supabase if stored
    const { data: adminMeta } = await supabase
      .from('club_admin_meta')
      .select('value')
      .eq('key', 'admin_password_hash')
      .maybeSingle();
    if (adminMeta?.value && !claimedAdminHash) {
      claimedAdminHash = String(adminMeta.value);
    }

    supabaseStatus = {
      url: SUPABASE_URL,
      configured: true,
      connected: true,
      mode: 'supabase',
      lastError: null,
      tablesReady: true,
      checkedAt: new Date().toISOString(),
    };
    return supabaseStatus;
  } catch (err) {
    supabaseStatus = {
      url: SUPABASE_URL,
      configured: true,
      connected: false,
      mode: 'server-memory',
      lastError: err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Supabase ได้',
      tablesReady: false,
      checkedAt: new Date().toISOString(),
    };
    return supabaseStatus;
  }
}

async function seedInitialDataToSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.from('club_students').upsert(OFFICIAL_STUDENTS.map(mapStudentToDb), {
    onConflict: 'id',
  });
  await supabase.from('club_sessions').upsert(DEFAULT_SESSIONS.map(mapSessionToDb), {
    onConflict: 'week_no',
  });
  await supabase.from('club_assignments').upsert(DEFAULT_ASSIGNMENTS.map(mapAssignmentToDb), {
    onConflict: 'id',
  });
}

// Unified Data Layer (Real Supabase when ready, clean server memory fallback when unconfigured)
async function getStudents(): Promise<Student[]> {
  if (supabase && supabaseStatus.tablesReady) {
    const { data, error } = await supabase
      .from('club_students')
      .select('*')
      .order('order_no', { ascending: true });
    if (!error && data) return data.map((r) => mapStudentFromDb(r as Record<string, unknown>));
  }
  return [...memStudents].sort((a, b) => a.orderNo - b.orderNo);
}

async function getSessions(): Promise<AttendanceSession[]> {
  if (supabase && supabaseStatus.tablesReady) {
    const { data, error } = await supabase
      .from('club_sessions')
      .select('*')
      .order('week_no', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((r) => mapSessionFromDb(r as Record<string, unknown>));
    }
  }
  return [...memSessions].sort((a, b) => a.weekNo - b.weekNo);
}

async function getAttendance(): Promise<AttendanceRecord[]> {
  if (supabase && supabaseStatus.tablesReady) {
    const { data, error } = await supabase
      .from('club_attendance')
      .select('*')
      .order('week_no', { ascending: true });
    if (!error && data) return data.map((r) => mapAttendanceFromDb(r as Record<string, unknown>));
  }
  return [...memAttendance];
}

async function getAssignments(): Promise<Assignment[]> {
  if (supabase && supabaseStatus.tablesReady) {
    const { data, error } = await supabase
      .from('club_assignments')
      .select('*')
      .order('order_no', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((r) => mapAssignmentFromDb(r as Record<string, unknown>));
    }
  }
  return [...memAssignments].sort((a, b) => a.orderNo - b.orderNo);
}

async function getSubmissions(): Promise<Submission[]> {
  if (supabase && supabaseStatus.tablesReady) {
    const { data, error } = await supabase
      .from('club_submissions')
      .select('*')
      .order('submitted_at', { ascending: false });
    if (!error && data) return data.map((r) => mapSubmissionFromDb(r as Record<string, unknown>));
  }
  return [...memSubmissions].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

// Admin Auth Middleware
function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const expiresAt = adminSessions.get(token);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบครูผู้ดูแลระบบก่อนดำเนินการ' });
    return;
  }
  next();
}

async function createApp() {
  await checkSupabaseConnection(true);

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Enforce no-cache on every API response (no browser cache for classroom data)
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // --- REAL-TIME SSE STREAM ---
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ channel: 'connected', timestamp: new Date().toISOString() })}\n\n`);

    sseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // --- BOOTSTRAP DATA (Single fast read for entire classroom state) ---
  app.get('/api/classroom', async (_req, res) => {
    try {
      const [students, sessions, attendance, assignments, submissions] = await Promise.all([
        getStudents(),
        getSessions(),
        getAttendance(),
        getAssignments(),
        getSubmissions(),
      ]);
      res.json({
        club: CLUB_INFO,
        serverTime: getBangkokNow(),
        students,
        sessions,
        attendance,
        assignments,
        submissions,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลห้องเรียนได้',
      });
    }
  });

  // --- ADMIN AUTH ROUTES ---
  app.get('/api/admin/status', (req, res) => {
    const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
    const needsSetup = !envPassword && !claimedAdminHash;
    const token = getBearerToken(req);
    res.json({
      authenticated: isTokenValid(token),
      needsSetup,
      usingEnvPassword: Boolean(envPassword),
    });
  });

  app.post('/api/admin/claim', async (req, res) => {
    const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
    if (envPassword || claimedAdminHash) {
      res.status(403).json({ error: 'รหัสผ่านผู้ดูแลระบบถูกตั้งค่าไว้แล้ว กรุณาเข้าสู่ระบบตามปกติ' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'กรุณาตั้งรหัสผ่านความยาว 6 ตัวอักษรขึ้นไป' });
      return;
    }
    const hashed = hashPasswordScrypt(password);
    claimedAdminHash = hashed;

    if (supabase && supabaseStatus.tablesReady) {
      await supabase.from('club_admin_meta').upsert(
        {
          key: 'admin_password_hash',
          value: hashed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.json({ token, message: 'ตั้งรหัสผ่านครูผู้ดูแลระบบและเข้าสู่ระบบสำเร็จ' });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const envPassword = (process.env.ADMIN_PASSWORD || '').trim();

    if (!envPassword && !claimedAdminHash) {
      res.status(400).json({ error: 'ยังไม่ได้ตั้งรหัสผ่านครั้งแรก กรุณากำหนดรหัสผ่านครูผู้ดูแลระบบ' });
      return;
    }

    let valid = false;
    if (envPassword) {
      valid = safeEqualStrings(password, envPassword);
    } else if (claimedAdminHash) {
      valid = verifyPasswordScrypt(password, claimedAdminHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'รหัสผ่านครูผู้ดูแลระบบไม่ถูกต้อง' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.json({ token, message: 'เข้าสู่ระบบครูผู้ดูแลระบบสำเร็จ' });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) adminSessions.delete(token);
    res.json({ ok: true });
  });

  // --- ADMIN-ONLY SUPABASE STATUS & SYNC (Hidden from public UI!) ---
  app.get('/api/admin/supabase-status', requireAdmin, async (_req, res) => {
    const status = await checkSupabaseConnection(false);
    res.json(status);
  });

  app.post('/api/admin/supabase-sync', requireAdmin, async (_req, res) => {
    const status = await checkSupabaseConnection(false);
    if (!supabase || !status.tablesReady) {
      res.status(400).json({
        error:
          status.lastError ||
          'ยังไม่ได้เชื่อมต่อ Supabase หรือยังไม่ได้สร้างตาราง กรุณาตั้งค่า SUPABASE_KEY และรันคำสั่ง SQL',
        status,
      });
      return;
    }
    try {
      await seedInitialDataToSupabase();
      const updated = await checkSupabaseConnection(false);
      broadcastRealtime('sync');
      res.json({
        ok: true,
        message: 'ซิงค์รายชื่อนักเรียน 20 คน ตารางเรียน 20 สัปดาห์ และใบงาน 5 ใบงาน ขึ้น Supabase เรียบร้อยแล้ว',
        status: updated,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ซิงค์ข้อมูลขึ้น Supabase ไม่สำเร็จ',
      });
    }
  });

  // --- STUDENT SELF CHECK-IN (14:55 - 15:50 Bangkok Time on active session dates) ---
  app.post('/api/attendance/checkin', async (req, res) => {
    try {
      const studentId = typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
      if (!studentId) {
        res.status(400).json({ error: 'กรุณาเลือกรายชื่อนักเรียนก่อนกดเช็คชื่อ' });
        return;
      }

      const [students, sessions, attendance] = await Promise.all([
        getStudents(),
        getSessions(),
        getAttendance(),
      ]);

      const student = students.find((s) => s.id === studentId);
      if (!student) {
        res.status(404).json({ error: 'ไม่พบข้อมูลนักเรียนในรายชื่อชุมนุม' });
        return;
      }

      const now = getBangkokNow();
      const todaySession = sessions.find((s) => s.sessionDate === now.dateStr);

      if (!todaySession) {
        res.status(403).json({
          error: `วันนี้ (${now.thaiDayName}ที่ ${now.thaiDateLabel}) ไม่ใช่วันเรียนชุมนุม ระบบเปิดเช็คชื่อเฉพาะวันพฤหัสบดีหรือวันที่ครูผู้ดูแลระบบกำหนด`,
        });
        return;
      }

      if (todaySession.isFreePresent) {
        res.json({
          ok: true,
          message: `${student.fullName} ได้รับสิทธิ์ฟรีมาเรียนในสัปดาห์ที่ ${todaySession.weekNo} แล้ว`,
          session: todaySession,
        });
        return;
      }

      const nowMinutes = timeToMinutes(now.hhmm);
      const startMinutes = timeToMinutes(todaySession.startTime);
      const endMinutes = timeToMinutes(todaySession.endTime);

      if (nowMinutes < startMinutes) {
        res.status(403).json({
          error: `ยังไม่ถึงเวลาเช็คชื่อ (เวลาปัจจุบัน ${now.hhmm} น. — เปิดเช็คชื่อเวลา ${todaySession.startTime} - ${todaySession.endTime} น.)`,
        });
        return;
      }

      if (nowMinutes > endMinutes) {
        res.status(403).json({
          error: `หมดเวลาเช็คชื่อแล้ว (ปิดรับเวลา ${todaySession.endTime} น. — นอกเวลาถือเป็นขาด/ไม่เข้าชุมนุม)`,
        });
        return;
      }

      const existing = attendance.find(
        (a) => a.studentId === student.id && a.weekNo === todaySession.weekNo
      );
      if (existing && (existing.status === 'present' || existing.status === 'free')) {
        res.json({
          ok: true,
          alreadyCheckedIn: true,
          message: `${student.fullName} เช็คชื่อสัปดาห์ที่ ${todaySession.weekNo} เรียบร้อยแล้ว`,
          record: existing,
        });
        return;
      }

      const record: AttendanceRecord = {
        id: `att-${todaySession.weekNo}-${student.id}`,
        studentId: student.id,
        weekNo: todaySession.weekNo,
        sessionDate: todaySession.sessionDate,
        status: 'present',
        checkedInAt: now.iso,
        source: 'student',
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase.from('club_attendance').upsert(
          {
            id: record.id,
            student_id: record.studentId,
            week_no: record.weekNo,
            session_date: record.sessionDate,
            status: record.status,
            checked_in_at: record.checkedInAt,
            source: record.source,
          },
          { onConflict: 'student_id,week_no' }
        );
        if (error) throw new Error(error.message);
      } else {
        memAttendance = [
          ...memAttendance.filter(
            (a) => !(a.studentId === record.studentId && a.weekNo === record.weekNo)
          ),
          record,
        ];
      }

      broadcastRealtime('attendance', { weekNo: todaySession.weekNo, studentId: student.id });
      res.json({
        ok: true,
        message: `เช็คชื่อสำเร็จ! ${student.fullName} มาเรียนสัปดาห์ที่ ${todaySession.weekNo} เวลา ${now.hhmm} น.`,
        record,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกการเช็คชื่อ',
      });
    }
  });

  // --- ADMIN: MANUAL ATTENDANCE MARK ---
  app.post('/api/attendance/admin', requireAdmin, async (req, res) => {
    try {
      const studentId = typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
      const weekNo = Number(req.body?.weekNo);
      const status = req.body?.status as AttendanceRecord['status'];
      if (!studentId || !Number.isInteger(weekNo) || !['present', 'free', 'absent'].includes(status)) {
        res.status(400).json({ error: 'ข้อมูลการแก้ไขการเช็คชื่อไม่ครบถ้วน' });
        return;
      }

      const sessions = await getSessions();
      const session = sessions.find((s) => s.weekNo === weekNo);
      if (!session) {
        res.status(404).json({ error: 'ไม่พบสัปดาห์เรียนที่เลือก' });
        return;
      }

      const record: AttendanceRecord = {
        id: `att-${weekNo}-${studentId}`,
        studentId,
        weekNo,
        sessionDate: session.sessionDate,
        status,
        checkedInAt: new Date().toISOString(),
        source: 'admin',
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase.from('club_attendance').upsert(
          {
            id: record.id,
            student_id: record.studentId,
            week_no: record.weekNo,
            session_date: record.sessionDate,
            status: record.status,
            checked_in_at: record.checkedInAt,
            source: record.source,
          },
          { onConflict: 'student_id,week_no' }
        );
        if (error) throw new Error(error.message);
      } else {
        memAttendance = [
          ...memAttendance.filter((a) => !(a.studentId === studentId && a.weekNo === weekNo)),
          record,
        ];
      }

      broadcastRealtime('attendance', { weekNo, studentId });
      res.json({ ok: true, record });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถอัปเดตสถานะการมาเรียนได้',
      });
    }
  });

  // --- ADMIN: UPDATE SESSION DATE / CUSTOM CHECK-IN DAY ---
  app.put('/api/sessions/:weekNo', requireAdmin, async (req, res) => {
    try {
      const weekNo = Number(req.params.weekNo);
      const sessionDate = typeof req.body?.sessionDate === 'string' ? req.body.sessionDate.trim() : '';
      const startTime = typeof req.body?.startTime === 'string' ? req.body.startTime.trim() : '14:55';
      const endTime = typeof req.body?.endTime === 'string' ? req.body.endTime.trim() : '15:50';
      const isFreePresent = Boolean(req.body?.isFreePresent);
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';
      const titleInput = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';

      if (!Number.isInteger(weekNo) || weekNo < 1 || weekNo > 20) {
        res.status(400).json({ error: 'หมายเลขสัปดาห์ต้องอยู่ระหว่าง 1 ถึง 20' });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
        res.status(400).json({ error: 'รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)' });
        return;
      }
      if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
        res.status(400).json({ error: 'รูปแบบเวลาไม่ถูกต้อง (ต้องเป็น HH:mm)' });
        return;
      }
      if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
        res.status(400).json({ error: 'เวลาปิดเช็คชื่อต้องมากกว่าเวลาเปิดเช็คชื่อ' });
        return;
      }

      const defaultWeek = DEFAULT_SESSIONS.find((s) => s.weekNo === weekNo);
      const isCustomDate = defaultWeek ? defaultWeek.sessionDate !== sessionDate : true;
      const updatedSession: AttendanceSession = {
        weekNo,
        sessionDate,
        title: titleInput || `สัปดาห์ที่ ${weekNo}${isCustomDate ? ' (วันเรียนชดเชย/กำหนดเอง)' : ''}`,
        isFreePresent,
        isCustomDate,
        startTime,
        endTime,
        note,
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase
          .from('club_sessions')
          .upsert(mapSessionToDb(updatedSession), { onConflict: 'week_no' });
        if (error) throw new Error(error.message);
      } else {
        memSessions = memSessions.map((s) => (s.weekNo === weekNo ? updatedSession : s));
      }

      broadcastRealtime('sessions', { weekNo });
      res.json({ ok: true, session: updatedSession });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถบันทึกวันที่เช็คชื่อได้',
      });
    }
  });

  // --- ADMIN: STUDENTS CRUD (ADD / EDIT / DELETE) ---
  app.post('/api/students', requireAdmin, async (req, res) => {
    try {
      const studentCode = typeof req.body?.studentCode === 'string' ? req.body.studentCode.trim() : '';
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
      const grade = typeof req.body?.grade === 'string' && req.body.grade.trim() ? req.body.grade.trim() : 'ม.5';
      const room = typeof req.body?.room === 'string' ? req.body.room.trim() : '';
      const seatNo = Number(req.body?.seatNo);

      if (!studentCode || !fullName || !room || !Number.isInteger(seatNo) || seatNo < 1) {
        res.status(400).json({ error: 'กรุณากรอกรหัสนักเรียน ชื่อ-สกุล ห้อง และเลขที่ให้ครบถ้วน' });
        return;
      }

      const existing = await getStudents();
      if (existing.some((s) => s.studentCode === studentCode)) {
        res.status(409).json({ error: `รหัสนักเรียน ${studentCode} มีอยู่ในระบบแล้ว` });
        return;
      }

      const nextOrder = existing.reduce((max, s) => Math.max(max, s.orderNo), 0) + 1;
      const newStudent: Student = {
        id: `stu-${studentCode}-${Date.now().toString(36)}`,
        orderNo: nextOrder,
        studentCode,
        fullName,
        grade,
        room,
        seatNo,
        createdAt: new Date().toISOString(),
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase.from('club_students').insert(mapStudentToDb(newStudent));
        if (error) throw new Error(error.message);
      } else {
        memStudents = [...memStudents, newStudent];
      }

      broadcastRealtime('students', { action: 'create', id: newStudent.id });
      res.status(201).json({ ok: true, student: newStudent });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถเพิ่มนักเรียนได้',
      });
    }
  });

  app.put('/api/students/:id', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const studentCode = typeof req.body?.studentCode === 'string' ? req.body.studentCode.trim() : '';
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
      const grade = typeof req.body?.grade === 'string' && req.body.grade.trim() ? req.body.grade.trim() : 'ม.5';
      const room = typeof req.body?.room === 'string' ? req.body.room.trim() : '';
      const seatNo = Number(req.body?.seatNo);
      const orderNo = Number(req.body?.orderNo);

      if (!studentCode || !fullName || !room || !Number.isInteger(seatNo) || seatNo < 1) {
        res.status(400).json({ error: 'กรุณากรอกข้อมูลนักเรียนให้ครบถ้วน' });
        return;
      }

      const students = await getStudents();
      const current = students.find((s) => s.id === id);
      if (!current) {
        res.status(404).json({ error: 'ไม่พบข้อมูลนักเรียนที่ต้องการแก้ไข' });
        return;
      }
      if (students.some((s) => s.id !== id && s.studentCode === studentCode)) {
        res.status(409).json({ error: `รหัสนักเรียน ${studentCode} ซ้ำกับนักเรียนคนอื่น` });
        return;
      }

      const updated: Student = {
        ...current,
        orderNo: Number.isInteger(orderNo) && orderNo > 0 ? orderNo : current.orderNo,
        studentCode,
        fullName,
        grade,
        room,
        seatNo,
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase
          .from('club_students')
          .update(mapStudentToDb(updated))
          .eq('id', id);
        if (error) throw new Error(error.message);
      } else {
        memStudents = memStudents.map((s) => (s.id === id ? updated : s));
      }

      broadcastRealtime('students', { action: 'update', id });
      res.json({ ok: true, student: updated });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถแก้ไขข้อมูลนักเรียนได้',
      });
    }
  });

  app.delete('/api/students/:id', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase.from('club_students').delete().eq('id', id);
        if (error) throw new Error(error.message);
      } else {
        memStudents = memStudents.filter((s) => s.id !== id);
        memAttendance = memAttendance.filter((a) => a.studentId !== id);
        memSubmissions = memSubmissions.filter((sub) => sub.studentId !== id);
      }

      broadcastRealtime('students', { action: 'delete', id });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถลบข้อมูลนักเรียนได้',
      });
    }
  });

  // --- ADMIN: CREATE / UPDATE REAL-TIME ASSIGNMENTS ---
  app.post('/api/assignments', requireAdmin, async (req, res) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const mission = typeof req.body?.mission === 'string' ? req.body.mission.trim() : '';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const examplePrompt = typeof req.body?.examplePrompt === 'string' ? req.body.examplePrompt.trim() : '';
      const maxScore = Number(req.body?.maxScore ?? 20);
      const coverImage = typeof req.body?.coverImage === 'string' ? req.body.coverImage.trim() : '';
      const steps = Array.isArray(req.body?.steps)
        ? req.body.steps.filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];

      if (!code || !title || !mission || Number.isNaN(maxScore) || maxScore < 1 || maxScore > 100) {
        res.status(400).json({ error: 'กรุณากรอกรหัสใบงาน ชื่อใบงาน ภารกิจ และคะแนนเต็มให้ถูกต้อง' });
        return;
      }
      if (coverImage && !validateSafeImageUrlOrData(coverImage)) {
        res.status(400).json({ error: 'ไฟล์ภาพประกอบใบงานไม่ถูกต้อง' });
        return;
      }

      const existing = await getAssignments();
      const nextOrder = existing.reduce((m, a) => Math.max(m, a.orderNo), 0) + 1;
      const newAssignment: Assignment = {
        id: `ws-${Date.now().toString(36)}`,
        orderNo: nextOrder,
        code,
        title,
        mission,
        description,
        steps,
        examplePrompt,
        maxScore,
        coverImage: coverImage || '/src/assets/images/worksheet_creative_project_1797495873938.jpg',
        fields: [
          {
            key: 'workTitle',
            label: 'ชื่อผลงาน',
            placeholder: 'ระบุชื่อผลงานที่สร้าง',
            type: 'text',
            required: true,
          },
        ],
        isActive: true,
        updatedAt: new Date().toISOString(),
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase.from('club_assignments').insert(mapAssignmentToDb(newAssignment));
        if (error) throw new Error(error.message);
      } else {
        memAssignments = [...memAssignments, newAssignment];
      }

      broadcastRealtime('assignments', { action: 'create', id: newAssignment.id });
      res.status(201).json({ ok: true, assignment: newAssignment });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถสร้างใบงานใหม่ได้',
      });
    }
  });

  // --- STUDENT WORKSHEET SUBMISSION WITH REAL-TIME IMAGE ATTACHMENT ---
  app.post('/api/submissions', async (req, res) => {
    try {
      const assignmentId = typeof req.body?.assignmentId === 'string' ? req.body.assignmentId.trim() : '';
      const studentId = typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
      const promptText = typeof req.body?.promptText === 'string' ? req.body.promptText.trim() : '';
      const imageData = typeof req.body?.imageData === 'string' ? req.body.imageData.trim() : '';
      const imageName = typeof req.body?.imageName === 'string' ? req.body.imageName.trim().slice(0, 120) : '';
      const rawAnswers = req.body?.answers;

      if (!assignmentId || !studentId) {
        res.status(400).json({ error: 'กรุณาเลือกรายชื่อนักเรียนและใบงานให้ครบถ้วน' });
        return;
      }
      if (!promptText) {
        res.status(400).json({ error: 'กรุณากรอกคำสั่ง Prompt ฉบับสมบูรณ์ที่ใช้สร้างภาพ' });
        return;
      }
      if (!imageData) {
        res.status(400).json({ error: 'กรุณาแนบไฟล์ภาพผลงานที่สร้างด้วย AI' });
        return;
      }

      const imgCheck = validateImageDataUrl(imageData);
      if (!imgCheck.valid) {
        res.status(400).json({ error: imgCheck.reason || 'ไฟล์ภาพไม่ถูกต้อง' });
        return;
      }

      const [students, assignments, submissions] = await Promise.all([
        getStudents(),
        getAssignments(),
        getSubmissions(),
      ]);

      const student = students.find((s) => s.id === studentId);
      const assignment = assignments.find((a) => a.id === assignmentId);
      if (!student || !assignment) {
        res.status(404).json({ error: 'ไม่พบข้อมูลนักเรียนหรือใบงานที่เลือก' });
        return;
      }

      const sanitizedAnswers: Record<string, string | boolean> = {};
      if (rawAnswers && typeof rawAnswers === 'object') {
        for (const [k, v] of Object.entries(rawAnswers as Record<string, unknown>)) {
          if (typeof v === 'string') sanitizedAnswers[k.slice(0, 60)] = v.trim().slice(0, 1500);
          else if (typeof v === 'boolean') sanitizedAnswers[k.slice(0, 60)] = v;
        }
      }

      const existing = submissions.find(
        (sub) => sub.assignmentId === assignmentId && sub.studentId === studentId
      );

      const submission: Submission = {
        id: existing ? existing.id : `sub-${assignmentId}-${studentId}`,
        assignmentId,
        studentId,
        promptText: promptText.slice(0, 3000),
        answers: sanitizedAnswers,
        imageData,
        imageName: imageName || 'ai-artwork.png',
        submittedAt: new Date().toISOString(),
        score: existing ? existing.score : null,
        teacherFeedback: existing ? existing.teacherFeedback : '',
        gradedAt: existing ? existing.gradedAt : null,
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase.from('club_submissions').upsert(
          {
            id: submission.id,
            assignment_id: submission.assignmentId,
            student_id: submission.studentId,
            prompt_text: submission.promptText,
            answers: submission.answers,
            image_data: submission.imageData,
            image_name: submission.imageName,
            submitted_at: submission.submittedAt,
            score: submission.score,
            teacher_feedback: submission.teacherFeedback,
            graded_at: submission.gradedAt,
          },
          { onConflict: 'assignment_id,student_id' }
        );
        if (error) throw new Error(error.message);
      } else {
        memSubmissions = [
          ...memSubmissions.filter(
            (s) => !(s.assignmentId === assignmentId && s.studentId === studentId)
          ),
          submission,
        ];
      }

      broadcastRealtime('submissions', { assignmentId, studentId });
      res.status(201).json({
        ok: true,
        message: `ส่งงาน${assignment.code} ของ${student.fullName} เรียบร้อยแล้ว`,
        submission,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถบันทึกการส่งงานได้',
      });
    }
  });

  // --- ADMIN: GRADE SUBMISSION ---
  app.put('/api/submissions/:id/grade', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const score = Number(req.body?.score);
      const teacherFeedback =
        typeof req.body?.teacherFeedback === 'string'
          ? req.body.teacherFeedback.trim().slice(0, 500)
          : '';

      const [submissions, assignments] = await Promise.all([getSubmissions(), getAssignments()]);
      const current = submissions.find((s) => s.id === id);
      if (!current) {
        res.status(404).json({ error: 'ไม่พบรายการส่งงานที่ต้องการให้คะแนน' });
        return;
      }

      const assignment = assignments.find((a) => a.id === current.assignmentId);
      const maxScore = assignment?.maxScore ?? 20;
      if (Number.isNaN(score) || score < 0 || score > maxScore) {
        res.status(400).json({ error: `คะแนนต้องอยู่ระหว่าง 0 ถึง ${maxScore} คะแนน` });
        return;
      }

      const gradedAt = new Date().toISOString();
      const updated: Submission = {
        ...current,
        score,
        teacherFeedback,
        gradedAt,
      };

      if (supabase && supabaseStatus.tablesReady) {
        const { error } = await supabase
          .from('club_submissions')
          .update({
            score: updated.score,
            teacher_feedback: updated.teacherFeedback,
            graded_at: updated.gradedAt,
          })
          .eq('id', id);
        if (error) throw new Error(error.message);
      } else {
        memSubmissions = memSubmissions.map((s) => (s.id === id ? updated : s));
      }

      broadcastRealtime('submissions', { gradedId: id });
      res.json({ ok: true, submission: updated });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'ไม่สามารถบันทึกคะแนนได้',
      });
    }
  });

  // Helper endpoint to check current Bangkok check-in availability
  app.get('/api/time', async (_req, res) => {
    const now = getBangkokNow();
    const sessions = await getSessions();
    const todaySession = sessions.find((s) => s.sessionDate === now.dateStr) || null;
    const isOpen =
      Boolean(todaySession) &&
      !todaySession!.isFreePresent &&
      isTimeWithinWindow(now.hhmm, todaySession!.startTime, todaySession!.endTime);
    res.json({ serverTime: now, todaySession, isOpen });
  });

  // Mount Vite middleware in dev or serve built static files in prod
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Classroom server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
