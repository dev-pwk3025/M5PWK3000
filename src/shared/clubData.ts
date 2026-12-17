export interface Student {
  id: string;
  orderNo: number;
  studentCode: string;
  fullName: string;
  grade: string;
  room: string;
  seatNo: number;
  createdAt?: string;
}

export interface AttendanceSession {
  weekNo: number;
  sessionDate: string; // YYYY-MM-DD (Bangkok date)
  title: string;
  isFreePresent: boolean;
  isCustomDate: boolean;
  startTime: string; // HH:mm e.g. '14:55'
  endTime: string; // HH:mm e.g. '15:50'
  note?: string;
}

export type AttendanceStatus = 'present' | 'free' | 'absent';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  weekNo: number;
  sessionDate: string;
  status: AttendanceStatus;
  checkedInAt: string;
  source: 'student' | 'admin' | 'free';
}

export type WorksheetFieldType = 'text' | 'textarea' | 'select' | 'checkbox';

export interface WorksheetField {
  key: string;
  label: string;
  placeholder?: string;
  type: WorksheetFieldType;
  required?: boolean;
  options?: string[];
}

export interface Assignment {
  id: string;
  orderNo: number;
  code: string;
  title: string;
  mission: string;
  description: string;
  steps: string[];
  topicOptions?: string[];
  requiredElements?: string[];
  examplePrompt: string;
  maxScore: number;
  coverImage: string;
  fields: WorksheetField[];
  isActive: boolean;
  updatedAt?: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  promptText: string;
  answers: Record<string, string | boolean>;
  imageData: string; // validated image data URL or storage URL
  imageName: string;
  submittedAt: string;
  score: number | null;
  teacherFeedback: string;
  gradedAt: string | null;
}

export interface BangkokTimeInfo {
  iso: string;
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm:ss
  hhmm: string; // HH:mm
  dayOfWeek: number; // 0=Sun..4=Thu..6=Sat
  thaiDateLabel: string;
  thaiDayName: string;
}

export interface SupabaseStatusInfo {
  url: string;
  configured: boolean;
  connected: boolean;
  mode: 'supabase' | 'server-memory';
  lastError: string | null;
  tablesReady: boolean;
  checkedAt: string;
}

export const CLUB_INFO = {
  name: 'สื่อสร้างสรรค์ ม.5',
  subtitle: 'AI Creative Media Classroom',
  teacherName: 'ครูเอกอภิสิทธิ์ ดอกศรีจันทร์',
  teacherRole: 'ครูประจำชุมนุม',
  supabaseUrl: 'https://eckvnouwqgxkrfxhqwrn.supabase.co',
  heroImage: '/src/assets/images/hero_future_classroom_1797495871113.jpg',
  totalWeeks: 20,
  passPercentage: 80,
  minPassWeeks: 16,
  totalMaxScore: 100,
  defaultStartTime: '14:55',
  defaultEndTime: '15:50',
} as const;

export const OFFICIAL_STUDENTS: Student[] = [
  { id: 'stu-29717', orderNo: 1, studentCode: '29717', fullName: 'นายภคพล ลุระจันทร์', grade: 'ม.5', room: '4', seatNo: 22 },
  { id: 'stu-29520', orderNo: 2, studentCode: '29520', fullName: 'นายอภิสิทธิ์ จันทร์เพ็ญ', grade: 'ม.5', room: '8', seatNo: 5 },
  { id: 'stu-29767', orderNo: 3, studentCode: '29767', fullName: 'นางสาวฐิติพร แซ่ฟุ้ง', grade: 'ม.5', room: '8', seatNo: 20 },
  { id: 'stu-29564', orderNo: 4, studentCode: '29564', fullName: 'นางสาวขวัญจิรา ประสารรส', grade: 'ม.5', room: '9', seatNo: 9 },
  { id: 'stu-29576', orderNo: 5, studentCode: '29576', fullName: 'นางสาวพิมพ์อัปสร ฉายแก้ว', grade: 'ม.5', room: '9', seatNo: 10 },
  { id: 'stu-29645', orderNo: 6, studentCode: '29645', fullName: 'นางสาวกัลยรัตน์ สมปอง', grade: 'ม.5', room: '9', seatNo: 15 },
  { id: 'stu-29659', orderNo: 7, studentCode: '29659', fullName: 'นางสาวรัตณาวดี อัคฮาด', grade: 'ม.5', room: '9', seatNo: 18 },
  { id: 'stu-29761', orderNo: 8, studentCode: '29761', fullName: 'นายอนุพนธ์ ประไว', grade: 'ม.5', room: '9', seatNo: 26 },
  { id: 'stu-29765', orderNo: 9, studentCode: '29765', fullName: 'นางสาวจิดาพา แก่นเดียว', grade: 'ม.5', room: '9', seatNo: 27 },
  { id: 'stu-29815', orderNo: 10, studentCode: '29815', fullName: 'นางสาวภัทราวดี สมนิยาม', grade: 'ม.5', room: '9', seatNo: 30 },
  { id: 'stu-29863', orderNo: 11, studentCode: '29863', fullName: 'นางสาวสุชญา เซี่ยงเห็น', grade: 'ม.5', room: '9', seatNo: 32 },
  { id: 'stu-29572', orderNo: 12, studentCode: '29572', fullName: 'นางสาวประภาวดี วงค์วัง', grade: 'ม.5', room: '10', seatNo: 4 },
  { id: 'stu-29673', orderNo: 13, studentCode: '29673', fullName: 'นายณัฐภัทร วงศ์เสนา', grade: 'ม.5', room: '13', seatNo: 8 },
  { id: 'stu-29532', orderNo: 14, studentCode: '29532', fullName: 'นางสาวปัณณิกา คำปา', grade: 'ม.5', room: '14', seatNo: 7 },
  { id: 'stu-29648', orderNo: 15, studentCode: '29648', fullName: 'นางสาวจุฬาลักษณ์ สังสมานันท์', grade: 'ม.5', room: '14', seatNo: 11 },
  { id: 'stu-29804', orderNo: 16, studentCode: '29804', fullName: 'นางสาวโจแอน ไมโค', grade: 'ม.5', room: '14', seatNo: 20 },
  { id: 'stu-29897', orderNo: 17, studentCode: '29897', fullName: 'นางสาวรุ่งนภา แปขุนทด', grade: 'ม.5', room: '14', seatNo: 24 },
  { id: 'stu-32267', orderNo: 18, studentCode: '32267', fullName: 'นางสาวณัฐณิชา เชื้อสายดวง', grade: 'ม.5', room: '14', seatNo: 30 },
  { id: 'stu-32268', orderNo: 19, studentCode: '32268', fullName: 'นางสาวธัญญรัตน์ ทองคำสุก', grade: 'ม.5', room: '14', seatNo: 31 },
  { id: 'stu-32269', orderNo: 20, studentCode: '32269', fullName: 'นางสาวรวิกานต์ เป็นตามวา', grade: 'ม.5', room: '14', seatNo: 32 },
];

export const DEFAULT_SESSIONS: AttendanceSession[] = [
  { weekNo: 1, sessionDate: '2026-11-05', title: 'สัปดาห์ที่ 1 (ฟรีมาทุกคน)', isFreePresent: true, isCustomDate: false, startTime: '14:55', endTime: '15:50', note: 'ได้รับสิทธิ์ฟรีมาเรียนทุกคน' },
  { weekNo: 2, sessionDate: '2026-11-12', title: 'สัปดาห์ที่ 2 (ฟรีมาทุกคน)', isFreePresent: true, isCustomDate: false, startTime: '14:55', endTime: '15:50', note: 'ได้รับสิทธิ์ฟรีมาเรียนทุกคน' },
  { weekNo: 3, sessionDate: '2026-11-19', title: 'สัปดาห์ที่ 3 (ฟรีมาทุกคน)', isFreePresent: true, isCustomDate: false, startTime: '14:55', endTime: '15:50', note: 'ได้รับสิทธิ์ฟรีมาเรียนทุกคน' },
  { weekNo: 4, sessionDate: '2026-11-26', title: 'สัปดาห์ที่ 4 (ฟรีมาทุกคน)', isFreePresent: true, isCustomDate: false, startTime: '14:55', endTime: '15:50', note: 'ได้รับสิทธิ์ฟรีมาเรียนทุกคน' },
  { weekNo: 5, sessionDate: '2026-12-03', title: 'สัปดาห์ที่ 5 (เริ่มเช็คชื่อจริง)', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50', note: 'เริ่มเช็คชื่อ 14:55 - 15:50 น.' },
  { weekNo: 6, sessionDate: '2026-12-10', title: 'สัปดาห์ที่ 6', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 7, sessionDate: '2026-12-17', title: 'สัปดาห์ที่ 7', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 8, sessionDate: '2026-12-24', title: 'สัปดาห์ที่ 8', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 9, sessionDate: '2026-12-31', title: 'สัปดาห์ที่ 9', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 10, sessionDate: '2027-01-07', title: 'สัปดาห์ที่ 10', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 11, sessionDate: '2027-01-14', title: 'สัปดาห์ที่ 11', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 12, sessionDate: '2027-01-21', title: 'สัปดาห์ที่ 12', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 13, sessionDate: '2027-01-28', title: 'สัปดาห์ที่ 13', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 14, sessionDate: '2027-02-04', title: 'สัปดาห์ที่ 14', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 15, sessionDate: '2027-02-11', title: 'สัปดาห์ที่ 15', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 16, sessionDate: '2027-02-18', title: 'สัปดาห์ที่ 16', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 17, sessionDate: '2027-02-25', title: 'สัปดาห์ที่ 17', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 18, sessionDate: '2027-03-04', title: 'สัปดาห์ที่ 18', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 19, sessionDate: '2027-03-11', title: 'สัปดาห์ที่ 19', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
  { weekNo: 20, sessionDate: '2027-03-18', title: 'สัปดาห์ที่ 20', isFreePresent: false, isCustomDate: false, startTime: '14:55', endTime: '15:50' },
];

export const DEFAULT_ASSIGNMENTS: Assignment[] = [
  {
    id: 'ws-1',
    orderNo: 1,
    code: 'ใบงานที่ 1',
    title: 'รู้จัก AI สร้างภาพด้วย ChatGPT',
    mission: 'สร้างภาพหัวข้อ "โลกในจินตนาการของฉัน"',
    description:
      'ฝึกใช้คำสั่งภาษาไทยหรือภาษาอังกฤษสั่งงาน AI สร้างภาพเมืองแห่งอนาคตตามจินตนาการ พร้อมบันทึกภาพผลงานแนบส่งเข้าระบบแบบเรียลไทม์',
    steps: [
      'คิดจินตนาการองค์ประกอบของโลกแห่งอนาคตที่ต้องการสร้าง',
      'พิมพ์คำสั่ง Prompt ลงใน ChatGPT เพื่อสร้างภาพสไตล์ 3D สมจริง ความละเอียดสูง',
      'ตรวจสอบความสวยงามของภาพ แล้วดาวน์โหลดไฟล์ภาพแนบส่งพร้อมคำสั่งที่ใช้',
    ],
    examplePrompt:
      'สร้างภาพเมืองแห่งอนาคต มีตึกสูงล้ำสมัย รถยนต์บินได้ ต้นไม้สีเขียวจำนวนมาก มีแม่น้ำไหลผ่าน บรรยากาศสดใส สไตล์ภาพ 3D สมจริง ความละเอียดสูง',
    maxScore: 20,
    coverImage: '/src/assets/images/worksheet_future_city_1797495871015.jpg',
    fields: [
      {
        key: 'conceptTitle',
        label: 'ชื่อโลกในจินตนาการของฉัน',
        placeholder: 'เช่น นครสีเขียวลอยฟ้า 2099',
        type: 'text',
        required: true,
      },
    ],
    isActive: true,
  },
  {
    id: 'ws-2',
    orderNo: 2,
    code: 'ใบงานที่ 2',
    title: 'ศิลปะการเขียน Prompt สั่ง AI',
    mission: 'เขียน Prompt เพื่อสร้างภาพหัวข้อ "โรงเรียนในฝัน"',
    description:
      'ให้นักเรียนออกแบบโครงสร้างคำสั่ง Prompt อย่างเป็นระบบครบ 5 องค์ประกอบหลัก แล้วนำไปสร้างภาพโรงเรียนในฝันพร้อมแนบไฟล์ภาพส่งงาน',
    steps: [
      'กำหนดตัวแบบหลัก ฉากหรือสถานที่ รูปแบบภาพ โทนสี และบรรยากาศ',
      'นำทั้ง 5 องค์ประกอบมาเรียบเรียงเป็น Prompt ฉบับสมบูรณ์',
      'สร้างภาพด้วย ChatGPT และแนบไฟล์ภาพผลงานส่งเข้าระบบ',
    ],
    examplePrompt:
      'โรงเรียนมัธยมแห่งอนาคตในฝัน อาคารกระจกใสสไตล์โมเดิร์นรายล้อมด้วยสวนพฤกษศาสตร์และสระน้ำใส มีห้องสตูดิโอสร้างสรรค์กลางแจ้ง รูปแบบภาพ 3D Architectural Rendering โทนสีฟ้าเขียวสดใสและขาว บรรยากาศอบอุ่นสดชื่น แสงแดดยามเช้า ความละเอียดสูง',
    maxScore: 20,
    coverImage: '/src/assets/images/worksheet_dream_school_1797495871103.jpg',
    fields: [
      {
        key: 'mainSubject',
        label: 'ตัวแบบหลัก',
        placeholder: 'ระบุจุดเด่นหลักของภาพ เช่น อาคารเรียนอัจฉริยะและนักเรียนกำลังเรียนรู้',
        type: 'text',
        required: true,
      },
      {
        key: 'setting',
        label: 'ฉากหรือสถานที่',
        placeholder: 'ระบุสถานที่และสภาพแวดล้อม เช่น สวนลอยฟ้าและลานกิจกรรมกลางแจ้ง',
        type: 'text',
        required: true,
      },
      {
        key: 'imageStyle',
        label: 'รูปแบบภาพ',
        placeholder: 'เช่น 3D สมจริง, ภาพวาดดิจิทัล, สไตล์อนิเมะ, Architectural Concept Art',
        type: 'text',
        required: true,
      },
      {
        key: 'colorTone',
        label: 'โทนสี',
        placeholder: 'เช่น โทนสีฟ้า-เขียวธรรมชาติ ผสมสีขาวสว่างสดใส',
        type: 'text',
        required: true,
      },
      {
        key: 'atmosphere',
        label: 'บรรยากาศ',
        placeholder: 'เช่น สดใส ร่มรื่น เต็มไปด้วยพลังแห่งความคิดสร้างสรรค์ แสงแดดยามเช้า',
        type: 'text',
        required: true,
      },
    ],
    isActive: true,
  },
  {
    id: 'ws-3',
    orderNo: 3,
    code: 'ใบงานที่ 3',
    title: 'สร้างตัวละคร 3D ด้วย AI สร้างภาพ',
    mission: 'ให้นักเรียนสร้างตัวละครประจำตัว (My AI Character)',
    description:
      'ออกแบบคาแรกเตอร์ 3D ประจำตัวของนักเรียนตั้งแต่ชื่อ ลักษณะภายนอก เครื่องแต่งกาย ไปจนถึงบุคลิกท่าทาง แล้วสร้างภาพด้วย ChatGPT',
    steps: [
      'กำหนดชื่อตัวละครประจำตัว',
      'ออกแบบลักษณะภายนอก (ใบหน้า ทรงผม สีตา สัดส่วน)',
      'กำหนดเครื่องแต่งกายและอุปกรณ์ประจำตัว',
      'กำหนดบุคลิกและท่าทางที่สะท้อนความเป็นตัวเอง',
      'เขียน Prompt และสร้างภาพด้วย ChatGPT แล้วแนบไฟล์ภาพส่ง',
    ],
    examplePrompt:
      'สร้างตัวละครนักเรียนไทยในรูปแบบ 3D Cartoon น่ารัก สดใส สวมชุดนักเรียน มีรอยยิ้ม ร่าเริง ยืนเต็มตัว พื้นหลังสีขาว แสงสวยงาม รายละเอียดคมชัด สไตล์แอนิเมชันระดับมืออาชีพ',
    maxScore: 20,
    coverImage: '/src/assets/images/worksheet_ai_character_1797495873705.jpg',
    fields: [
      {
        key: 'characterName',
        label: '1. ชื่อตัวละคร (Character Name)',
        placeholder: 'ตั้งชื่อตัวละครประจำตัวของคุณ',
        type: 'text',
        required: true,
      },
      {
        key: 'appearance',
        label: '2. ลักษณะภายนอก',
        placeholder: 'เช่น ผมหางม้าสีดำ ตากลมโต ยิ้มสดใส สไตล์ 3D Cartoon',
        type: 'text',
        required: true,
      },
      {
        key: 'outfit',
        label: '3. เครื่องแต่งกาย',
        placeholder: 'เช่น ชุดนักเรียนไทยเรียบร้อย สะพายกระเป๋าและถือแท็บเล็ตวาดภาพ',
        type: 'text',
        required: true,
      },
      {
        key: 'personalityPose',
        label: '4. บุคลิกและท่าทาง',
        placeholder: 'เช่น ร่าเริง มั่นใจ ยืนเต็มตัวชูมือทักทายพร้อมรอยยิ้ม',
        type: 'text',
        required: true,
      },
    ],
    isActive: true,
  },
  {
    id: 'ws-4',
    orderNo: 4,
    code: 'ใบงานที่ 4',
    title: 'ออกแบบโปสเตอร์ประชาสัมพันธ์ด้วย AI',
    mission: 'สร้างโปสเตอร์ประชาสัมพันธ์ 1 ชิ้น โดยเลือกหัวข้อใดหัวข้อหนึ่ง',
    description:
      'ฝึกออกแบบสื่อประชาสัมพันธ์เชิงสร้างสรรค์ด้วย AI ให้ครบทั้งหัวข้อ ภาพประกอบ ข้อความประชาสัมพันธ์ การจัดวาง และโทนสีที่อ่านง่ายสวยงาม',
    steps: [
      'เลือกหัวข้อรณรงค์หรือประชาสัมพันธ์ 1 หัวข้อจากรายการที่กำหนด',
      'วางแผนข้อความประชาสัมพันธ์และองค์ประกอบหลักของโปสเตอร์',
      'เขียน Prompt สร้างภาพโปสเตอร์อัตราส่วน A4 แนวตั้งด้วย ChatGPT',
      'ตรวจสอบความครบถ้วนขององค์ประกอบ 5 ข้อ แล้วแนบไฟล์ภาพส่งงาน',
    ],
    topicOptions: [
      'รณรงค์รักษาสิ่งแวดล้อม',
      'ต่อต้านยาเสพติด',
      'ประชาสัมพันธ์กิจกรรมโรงเรียน',
      'ส่งเสริมการใช้เทคโนโลยีอย่างปลอดภัย',
      'โรงเรียนในฝัน',
    ],
    requiredElements: [
      'หัวข้อโปสเตอร์',
      'ภาพประกอบที่สร้างด้วย AI',
      'ข้อความประชาสัมพันธ์',
      'การจัดวางองค์ประกอบอย่างเหมาะสม',
      'สีสันสวยงามและอ่านง่าย',
    ],
    examplePrompt:
      'ออกแบบโปสเตอร์รณรงค์รักษาสิ่งแวดล้อมในโรงเรียน สไตล์ 3D Modern Design มีนักเรียนช่วยกันปลูกต้นไม้ มีโลกสีเขียวเป็นองค์ประกอบหลัก โทนสีเขียวและขาว จัดองค์ประกอบสวยงามแบบโปสเตอร์ประชาสัมพันธ์ อัตราส่วน A4 แนวตั้ง',
    maxScore: 20,
    coverImage: '/src/assets/images/worksheet_eco_poster_1797495872686.jpg',
    fields: [
      {
        key: 'posterTopic',
        label: 'เลือกหัวข้อโปสเตอร์',
        type: 'select',
        required: true,
        options: [
          'รณรงค์รักษาสิ่งแวดล้อม',
          'ต่อต้านยาเสพติด',
          'ประชาสัมพันธ์กิจกรรมโรงเรียน',
          'ส่งเสริมการใช้เทคโนโลยีอย่างปลอดภัย',
          'โรงเรียนในฝัน',
        ],
      },
      {
        key: 'posterHeadline',
        label: 'หัวข้อโปสเตอร์ (Headline)',
        placeholder: 'เช่น ร่วมใจปลูกต้นไม้ สร้างโรงเรียนสีเขียว',
        type: 'text',
        required: true,
      },
      {
        key: 'campaignMessage',
        label: 'ข้อความประชาสัมพันธ์',
        placeholder: 'ข้อความเชิญชวนหรือรายละเอียดสั้นกระชับบนโปสเตอร์',
        type: 'textarea',
        required: true,
      },
      {
        key: 'hasGoodLayout',
        label: 'ตรวจสอบแล้ว: จัดวางองค์ประกอบอย่างเหมาะสม อัตราส่วนสวยงาม',
        type: 'checkbox',
      },
      {
        key: 'hasReadableColors',
        label: 'ตรวจสอบแล้ว: ใช้สีสันสวยงาม คมชัด และอ่านง่าย',
        type: 'checkbox',
      },
    ],
    isActive: true,
  },
  {
    id: 'ws-5',
    orderNo: 5,
    code: 'ใบงานที่ 5',
    title: 'โครงงานสร้างสรรค์ภาพด้วย AI (AI Creative Project)',
    mission: 'ภารกิจใหญ่: สร้างผลงานสื่อสร้างสรรค์ด้วย ChatGPT จำนวน 1 ผลงาน โดยเลือกหัวข้อได้อย่างอิสระ',
    description:
      'บูรณาการความรู้การเขียน Prompt และการจัดองค์ประกอบศิลป์เพื่อสร้างผลงานชิ้นเอกประจำชุมนุมสื่อสร้างสรรค์ ม.5 พร้อมแนบไฟล์ภาพและอธิบายแนวคิด',
    steps: [
      'เลือกประเภทผลงานสื่อสร้างสรรค์ที่สนใจหรือคิดหัวข้ออิสระ',
      'วางแผนแนวคิด เรื่องราว และเทคนิคการเขียน Prompt ให้ได้ภาพที่มีเอกลักษณ์',
      'สร้างและปรับปรุงภาพด้วย ChatGPT จนได้ผลงานที่สมบูรณ์ที่สุด',
      'ส่งไฟล์ภาพผลงานพร้อมชื่อโครงงานและ Prompt ที่ใช้จริง',
    ],
    topicOptions: [
      'ภาพประกอบนิทาน',
      'ภาพประชาสัมพันธ์กิจกรรม',
      'ภาพตัวละครการ์ตูน',
      'ภาพโลกอนาคต',
      'ภาพสื่อการเรียนรู้',
      'ภาพรณรงค์เพื่อสังคม',
      'หัวข้ออิสระอื่นๆ',
    ],
    examplePrompt:
      'สร้างภาพประกอบนิทานแฟนตาซีไทยร่วมสมัย เด็กนักเรียนถือโคมไฟแห่งความรู้เดินข้ามสะพานสายรุ้งสู่ห้องสมุดกลางก้อนเมฆ สไตล์ภาพวาดดิจิทัลสีสันสดใส แสงฟุ้งละมุน รายละเอียดประณีต ระดับหนังสือภาพมืออาชีพ',
    maxScore: 20,
    coverImage: '/src/assets/images/worksheet_creative_project_1797495873938.jpg',
    fields: [
      {
        key: 'projectCategory',
        label: 'ประเภทผลงานที่เลือก',
        type: 'select',
        required: true,
        options: [
          'ภาพประกอบนิทาน',
          'ภาพประชาสัมพันธ์กิจกรรม',
          'ภาพตัวละครการ์ตูน',
          'ภาพโลกอนาคต',
          'ภาพสื่อการเรียนรู้',
          'ภาพรณรงค์เพื่อสังคม',
          'หัวข้ออิสระอื่นๆ',
        ],
      },
      {
        key: 'projectTitle',
        label: 'ชื่อโครงงาน / ชื่อผลงาน',
        placeholder: 'ตั้งชื่อผลงานชิ้นเอกของคุณ',
        type: 'text',
        required: true,
      },
      {
        key: 'creativeConcept',
        label: 'แนวคิดและแรงบันดาลใจของผลงาน',
        placeholder: 'อธิบายความหมาย สิ่งที่ต้องการสื่อสาร หรือการนำไปใช้งานจริง',
        type: 'textarea',
        required: true,
      },
    ],
    isActive: true,
  },
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

export function formatThaiDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const buddhistYear = year + 543;
  const monthLabel = THAI_MONTHS_SHORT[month - 1] || '';
  return `${day} ${monthLabel} ${buddhistYear}`;
}

export function getThaiDayNameFromDateStr(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
  return `วัน${THAI_DAYS[dt.getUTCDay()]}`;
}

export function getBangkokNow(referenceDate: Date = new Date()): BangkokTimeInfo {
  // Format reliably in Asia/Bangkok (UTC+7)
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  });
  const parts = formatter.formatToParts(referenceDate);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');
  const hour = getPart('hour');
  const minute = getPart('minute');
  const second = getPart('second');
  const weekdayShort = getPart('weekday');

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = weekdayMap[weekdayShort] ?? 0;
  const dateStr = `${year}-${month}-${day}`;
  const hhmm = `${hour}:${minute}`;
  const timeStr = `${hour}:${minute}:${second}`;

  return {
    iso: referenceDate.toISOString(),
    dateStr,
    timeStr,
    hhmm,
    dayOfWeek,
    thaiDateLabel: formatThaiDate(dateStr),
    thaiDayName: `วัน${THAI_DAYS[dayOfWeek]}`,
  };
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function isTimeWithinWindow(hhmm: string, startTime: string, endTime: string): boolean {
  const nowMin = timeToMinutes(hhmm);
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (nowMin < 0 || startMin < 0 || endMin < 0) return false;
  return nowMin >= startMin && nowMin <= endMin;
}

export const SUPABASE_SCHEMA_SQL = `-- รันคำสั่งนี้ใน Supabase SQL Editor ของโปรเจกต์ https://eckvnouwqgxkrfxhqwrn.supabase.co
CREATE TABLE IF NOT EXISTS public.club_students (
  id TEXT PRIMARY KEY,
  order_no INTEGER NOT NULL DEFAULT 1,
  student_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'ม.5',
  room TEXT NOT NULL,
  seat_no INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.club_sessions (
  week_no INTEGER PRIMARY KEY,
  session_date TEXT NOT NULL,
  title TEXT NOT NULL,
  is_free_present BOOLEAN NOT NULL DEFAULT FALSE,
  is_custom_date BOOLEAN NOT NULL DEFAULT FALSE,
  start_time TEXT NOT NULL DEFAULT '14:55',
  end_time TEXT NOT NULL DEFAULT '15:50',
  note TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.club_attendance (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES public.club_students(id) ON DELETE CASCADE,
  week_no INTEGER NOT NULL REFERENCES public.club_sessions(week_no) ON DELETE CASCADE,
  session_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present', 'free', 'absent')),
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL DEFAULT 'student',
  UNIQUE(student_id, week_no)
);

CREATE TABLE IF NOT EXISTS public.club_assignments (
  id TEXT PRIMARY KEY,
  order_no INTEGER NOT NULL DEFAULT 1,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  mission TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  topic_options JSONB,
  required_elements JSONB,
  example_prompt TEXT NOT NULL DEFAULT '',
  max_score INTEGER NOT NULL DEFAULT 20,
  cover_image TEXT NOT NULL DEFAULT '',
  fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.club_submissions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES public.club_assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.club_students(id) ON DELETE CASCADE,
  prompt_text TEXT NOT NULL DEFAULT '',
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_data TEXT NOT NULL DEFAULT '',
  image_name TEXT NOT NULL DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  score INTEGER,
  teacher_feedback TEXT NOT NULL DEFAULT '',
  graded_at TIMESTAMPTZ,
  UNIQUE(assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.club_admin_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_club_attendance_week ON public.club_attendance(week_no);
CREATE INDEX IF NOT EXISTS idx_club_submissions_assignment ON public.club_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_club_submissions_student ON public.club_submissions(student_id);
`;
