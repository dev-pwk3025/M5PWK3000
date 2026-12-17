import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Send,
  Sparkles,
  Upload,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import type { Assignment, Student, Submission } from '../shared/clubData';
import { classroomApi } from '../lib/api';

interface WorksheetsViewProps {
  assignments: Assignment[];
  students: Student[];
  submissions: Submission[];
  initialAssignmentId?: string | null;
  onRefresh: () => Promise<void>;
}

export function WorksheetsView({
  assignments,
  students,
  submissions,
  initialAssignmentId,
  onRefresh,
}: WorksheetsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialAssignmentId || assignments[0]?.id || 'ws-1'
  );
  const [studentId, setStudentId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [promptText, setPromptText] = useState<string>('');
  const [imageData, setImageData] = useState<string>('');
  const [imageName, setImageName] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    title: string;
    prompt: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialAssignmentId && assignments.some((a) => a.id === initialAssignmentId)) {
      setSelectedId(initialAssignmentId);
    }
  }, [initialAssignmentId, assignments]);

  const activeAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedId) || assignments[0],
    [assignments, selectedId]
  );

  // Reset form when switching worksheet or load existing student's submission if selected
  useEffect(() => {
    setFeedback(null);
    if (!activeAssignment) return;
    if (studentId) {
      const existing = submissions.find(
        (s) => s.assignmentId === activeAssignment.id && s.studentId === studentId
      );
      if (existing) {
        setPromptText(existing.promptText);
        setAnswers({ ...existing.answers });
        setImageData(existing.imageData);
        setImageName(existing.imageName);
        return;
      }
    }
    const defaults: Record<string, string | boolean> = {};
    for (const f of activeAssignment.fields) {
      if (f.type === 'checkbox') defaults[f.key] = false;
      else if (f.type === 'select' && f.options?.length) defaults[f.key] = f.options[0];
      else defaults[f.key] = '';
    }
    setAnswers(defaults);
    setPromptText('');
    setImageData('');
    setImageName('');
  }, [activeAssignment?.id, studentId, submissions]);

  const assignmentSubmissions = useMemo(
    () => submissions.filter((s) => s.assignmentId === activeAssignment?.id),
    [submissions, activeAssignment?.id]
  );

  const handleCopyExample = async () => {
    if (!activeAssignment?.examplePrompt) return;
    try {
      await navigator.clipboard.writeText(activeAssignment.examplePrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setFeedback({ type: 'error', text: 'ไม่สามารถคัดลอกข้อความอัตโนมัติได้ กรุณาเลือกคัดลอกเอง' });
    }
  };

  // Auto-build full prompt from structured fields (especially useful for Worksheet 2 & 3)
  const handleAutoAssemblePrompt = () => {
    if (!activeAssignment) return;
    const parts: string[] = [];
    for (const field of activeAssignment.fields) {
      const val = answers[field.key];
      if (typeof val === 'string' && val.trim()) {
        parts.push(`${field.label}: ${val.trim()}`);
      }
    }
    if (parts.length === 0) {
      setFeedback({ type: 'error', text: 'กรุณากรอกรายละเอียดในช่องด้านบนก่อนกดรวมเป็น Prompt' });
      return;
    }
    setPromptText(parts.join(', '));
    setFeedback(null);
  };

  const handleImageFile = (file: File | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFeedback({ type: 'error', text: 'รองรับเฉพาะไฟล์ภาพ PNG, JPG หรือ WEBP เท่านั้น' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'ขนาดไฟล์ภาพต้องไม่เกิน 5 MB' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageData(reader.result);
        setImageName(file.name);
        setFeedback(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;
    if (!studentId) {
      setFeedback({ type: 'error', text: 'กรุณาเลือกรายชื่อนักเรียนก่อนส่งงาน' });
      return;
    }
    for (const f of activeAssignment.fields) {
      if (f.required) {
        const val = answers[f.key];
        if (typeof val !== 'string' || !val.trim()) {
          setFeedback({ type: 'error', text: `กรุณากรอกช่อง "${f.label}" ให้ครบถ้วน` });
          return;
        }
      }
    }
    if (!promptText.trim()) {
      setFeedback({ type: 'error', text: 'กรุณากรอก Prompt ฉบับสมบูรณ์ที่ใช้สร้างภาพ' });
      return;
    }
    if (!imageData) {
      setFeedback({ type: 'error', text: 'กรุณาแนบไฟล์ภาพผลงานที่สร้างจาก AI ก่อนส่งงาน' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await classroomApi.submitWorksheet({
        assignmentId: activeAssignment.id,
        studentId,
        promptText: promptText.trim(),
        answers,
        imageData,
        imageName: imageName || 'ai-artwork.png',
      });
      setFeedback({ type: 'success', text: res.message });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถส่งใบงานได้',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeAssignment) return null;

  return (
    <div className="space-y-8">
      {/* Worksheet Selector Tabs */}
      <section className="space-y-3">
        <div>
          <p className="text-xs font-semibold text-fuchsia-700">
            มอบหมายและส่งผลงานแบบเรียลไทม์พร้อมแนบไฟล์ภาพ · รวม 100 คะแนน
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            ใบงานสร้างสรรค์ภาพด้วย AI ({assignments.length} ใบงาน)
          </h1>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {assignments.map((ws) => {
            const active = ws.id === activeAssignment.id;
            const count = submissions.filter((s) => s.assignmentId === ws.id).length;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => setSelectedId(ws.id)}
                className={`px-4 py-2.5 rounded-2xl text-sm font-bold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-indigo-600 text-white border-transparent shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-fuchsia-300 hover:text-fuchsia-700'
                }`}
              >
                {ws.code} · {ws.maxScore} คะแนน ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Left Brief & Reference + Right Real-Time Submission Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Worksheet Mission, Steps, Required Elements & Example Prompt */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden">
            <img
              src={activeAssignment.coverImage}
              alt={`${activeAssignment.code} ${activeAssignment.title}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs font-semibold text-cyan-200">
                {activeAssignment.code} · คะแนนเต็ม {activeAssignment.maxScore} คะแนน
              </p>
              <h2 className="text-xl font-extrabold leading-snug mt-0.5">
                {activeAssignment.title}
              </h2>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <h3 className="text-xs font-bold text-indigo-700">ภารกิจใบงาน</h3>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {activeAssignment.mission}
              </p>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {activeAssignment.description}
              </p>
            </div>

            {activeAssignment.steps.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-700 mb-2.5">ขั้นตอนการปฏิบัติ</h3>
                <ol className="space-y-2 text-sm text-slate-700">
                  {activeAssignment.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {activeAssignment.topicOptions && activeAssignment.topicOptions.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-700 mb-2">
                  หัวข้อ / ประเภทผลงานที่เลือกได้
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                  {activeAssignment.topicOptions.map((topic) => (
                    <li key={topic} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeAssignment.requiredElements && activeAssignment.requiredElements.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-700 mb-2">องค์ประกอบที่ต้องมี</h3>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {activeAssignment.requiredElements.map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-fuchsia-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeAssignment.examplePrompt && (
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-700">ตัวอย่าง Prompt</h3>
                  <button
                    type="button"
                    onClick={handleCopyExample}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-fuchsia-600 cursor-pointer"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกตัวอย่าง</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                  {activeAssignment.examplePrompt}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Student Real-Time Submission Form with Image Upload */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                ส่งงาน{activeAssignment.code} แบบเรียลไทม์
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                กรอกข้อมูลให้ครบและแนบไฟล์ภาพผลงานที่สร้างจาก ChatGPT (บันทึกตรงฐานข้อมูลจริง)
              </p>
            </div>
            <span className="font-mono tabular-nums text-sm font-extrabold text-fuchsia-700 shrink-0">
              {activeAssignment.maxScore} คะแนน
            </span>
          </div>

          {/* Student Selector */}
          <div className="space-y-1.5">
            <label htmlFor="ws-student-select" className="block text-sm font-bold text-slate-800">
              ผู้ส่งงาน (เลือกชื่อนักเรียน) <span className="text-rose-600">*</span>
            </label>
            <select
              id="ws-student-select"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
            >
              <option value="">— เลือกรายชื่อนักเรียน —</option>
              {students.map((s) => {
                const submitted = assignmentSubmissions.some((sub) => sub.studentId === s.id);
                return (
                  <option key={s.id} value={s.id}>
                    {s.orderNo}. [{s.studentCode}] {s.fullName} (ม.5/{s.room})
                    {submitted ? ' ✓ ส่งแล้ว' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Dynamic Structured Fields for Each Worksheet */}
          <div className="space-y-4">
            {activeAssignment.fields.map((field) => {
              const val = answers[field.key];
              if (field.type === 'select') {
                return (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-sm font-bold text-slate-800">
                      {field.label} {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    <select
                      value={typeof val === 'string' ? val : field.options?.[0] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                    >
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              if (field.type === 'textarea') {
                return (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-sm font-bold text-slate-800">
                      {field.label} {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    <textarea
                      rows={3}
                      value={typeof val === 'string' ? val : ''}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                    />
                  </div>
                );
              }
              if (field.type === 'checkbox') {
                return (
                  <label
                    key={field.key}
                    className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [field.key]: e.target.checked }))
                      }
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-fuchsia-600 focus:ring-fuchsia-500"
                    />
                    <span>{field.label}</span>
                  </label>
                );
              }
              return (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-sm font-bold text-slate-800">
                    {field.label} {field.required && <span className="text-rose-600">*</span>}
                  </label>
                  <input
                    type="text"
                    value={typeof val === 'string' ? val : ''}
                    placeholder={field.placeholder}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                  />
                </div>
              );
            })}
          </div>

          {/* Full Prompt Textarea + Auto-Combine Helper */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ws-full-prompt" className="block text-sm font-bold text-slate-800">
                Prompt ฉบับสมบูรณ์ที่ใช้สร้างภาพ <span className="text-rose-600">*</span>
              </label>
              {activeAssignment.fields.length >= 2 && (
                <button
                  type="button"
                  onClick={handleAutoAssemblePrompt}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-fuchsia-600 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>รวมข้อความด้านบนเป็น Prompt อัตโนมัติ</span>
                </button>
              )}
            </div>
            <textarea
              id="ws-full-prompt"
              rows={4}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="วางหรือเขียนคำสั่ง Prompt ฉบับสมบูรณ์ที่ใช้สั่ง ChatGPT สร้างภาพ..."
              className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
            />
          </div>

          {/* Image File Attachment Dropzone */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-800">
              แนบไฟล์ภาพผลงาน AI (PNG / JPG / WEBP สูงสุด 5 MB){' '}
              <span className="text-rose-600">*</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleImageFile(e.target.files?.[0] || null)}
              className="hidden"
            />

            {!imageData ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-8 px-4 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 transition-colors flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  คลิกเพื่อเลือกไฟล์ภาพผลงานจากเครื่อง
                </p>
                <p className="text-xs text-slate-500">รองรับไฟล์ .PNG, .JPG, .WEBP ขนาดไม่เกิน 5 MB</p>
              </button>
            ) : (
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                <div className="aspect-[16/10] w-full bg-slate-900/5 flex items-center justify-center overflow-hidden">
                  <img
                    src={imageData}
                    alt="ตัวอย่างภาพผลงานที่แนบ"
                    className="max-h-72 w-auto object-contain"
                  />
                </div>
                <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {imageName || 'ไฟล์ภาพผลงาน'}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      เปลี่ยนรูป
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageData('');
                        setImageName('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      ลบออก
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {feedback && (
            <div
              role="status"
              className={`rounded-2xl px-4 py-3 text-sm font-semibold flex items-start gap-2.5 border ${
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 px-6 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 via-pink-600 to-indigo-600 shadow-md hover:brightness-110 transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'กำลังอัปโหลดและบันทึกข้อมูล...' : 'ส่งใบงานและภาพผลงานทันที'}</span>
          </button>
        </form>
      </section>

      {/* Real-Time Submitted Artwork Gallery (ZERO sample data!) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              ผลงานจริงที่ส่งใน{activeAssignment.code} ({assignmentSubmissions.length} ผลงาน)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              แสดงเฉพาะผลงานที่นักเรียนส่งเข้าฐานข้อมูลจริงแบบเรียลไทม์ ไม่มีข้อมูลจำลอง
            </p>
          </div>
        </div>

        {assignmentSubmissions.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-dashed border-slate-300 text-center space-y-2">
            <ImagePlus className="w-10 h-10 text-slate-400 mx-auto" />
            <p className="text-base font-bold text-slate-700">
              ยังไม่มีผลงานส่งใน{activeAssignment.code}
            </p>
            <p className="text-xs text-slate-500">
              เมื่อนักเรียนแนบไฟล์ภาพและกดส่งงานด้านบน ผลงานจะปรากฏที่นี่ทันทีแบบเรียลไทม์
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {assignmentSubmissions.map((sub) => {
              const stu = students.find((s) => s.id === sub.studentId);
              return (
                <article
                  key={sub.id}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        src: sub.imageData,
                        title: `${stu?.fullName || 'นักเรียน'} · ${activeAssignment.code}`,
                        prompt: sub.promptText,
                      })
                    }
                    className="aspect-[4/3] w-full bg-slate-100 overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={sub.imageData}
                      alt={`ผลงาน ${activeAssignment.code} ของ ${stu?.fullName || ''}`}
                      className="w-full h-full object-cover hover:scale-103 transition-transform duration-200"
                    />
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {stu ? stu.fullName : sub.studentId}
                        </h3>
                        <span className="font-mono tabular-nums text-xs font-extrabold text-indigo-700 shrink-0">
                          {sub.score !== null
                            ? `${sub.score}/${activeAssignment.maxScore}`
                            : 'รอตรวจ'}
                        </span>
                      </div>
                      {stu && (
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          {stu.studentCode} · {stu.grade}/{stu.room} เลขที่ {stu.seatNo}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {sub.promptText}
                      </p>
                    </div>
                    {sub.teacherFeedback && (
                      <p className="pt-2 border-t border-slate-100 text-xs font-medium text-emerald-700">
                        ความเห็นครู: {sub.teacherFeedback}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox Modal for Viewing Full Artwork */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs p-4 flex items-center justify-center"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {lightboxImage.title}
              </h3>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="ปิดหน้าต่างดูภาพ"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[65vh]">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 bg-slate-50">
              <p className="text-xs font-bold text-slate-500 mb-1">Prompt ที่ใช้สร้างภาพ</p>
              <p className="text-sm text-slate-800 leading-relaxed">{lightboxImage.prompt}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
