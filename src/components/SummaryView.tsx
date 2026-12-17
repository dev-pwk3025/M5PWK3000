import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Search, AlertTriangle } from 'lucide-react';
import {
  CLUB_INFO,
  type Assignment,
  type AttendanceRecord,
  type AttendanceSession,
  type Student,
  type Submission,
} from '../shared/clubData';

interface SummaryViewProps {
  students: Student[];
  sessions: AttendanceSession[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: Submission[];
}

export function SummaryView({
  students,
  sessions,
  attendance,
  assignments,
  submissions,
}: SummaryViewProps) {
  const [roomFilter, setRoomFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const rooms = useMemo(() => {
    const unique = Array.from(new Set(students.map((s) => s.room))).sort(
      (a, b) => Number(a) - Number(b)
    );
    return unique;
  }, [students]);

  const totalWeeks = sessions.length || CLUB_INFO.totalWeeks;
  const totalMaxScore = assignments.reduce((sum, a) => sum + a.maxScore, 0);

  const summaryRows = useMemo(() => {
    return students.map((student) => {
      let attendedWeeks = 0;
      for (const session of sessions) {
        const rec = attendance.find(
          (r) => r.studentId === student.id && r.weekNo === session.weekNo
        );
        if (rec) {
          if (rec.status === 'present' || rec.status === 'free') attendedWeeks += 1;
        } else if (session.isFreePresent) {
          attendedWeeks += 1;
        }
      }

      const attendancePct = totalWeeks > 0 ? Math.round((attendedWeeks / totalWeeks) * 100) : 0;
      const passedAttendance = attendancePct >= CLUB_INFO.passPercentage;

      const scoresByAssignment: Record<string, { submitted: boolean; score: number | null }> = {};
      let totalScore = 0;
      let submittedCount = 0;

      for (const ws of assignments) {
        const sub = submissions.find(
          (s) => s.studentId === student.id && s.assignmentId === ws.id
        );
        if (sub) {
          submittedCount += 1;
          if (sub.score !== null) totalScore += sub.score;
          scoresByAssignment[ws.id] = { submitted: true, score: sub.score };
        } else {
          scoresByAssignment[ws.id] = { submitted: false, score: null };
        }
      }

      return {
        student,
        attendedWeeks,
        attendancePct,
        passedAttendance,
        scoresByAssignment,
        submittedCount,
        totalScore,
      };
    });
  }, [students, sessions, attendance, assignments, submissions, totalWeeks]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summaryRows.filter((row) => {
      if (roomFilter !== 'all' && row.student.room !== roomFilter) return false;
      if (
        q &&
        !row.student.fullName.toLowerCase().includes(q) &&
        !row.student.studentCode.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [summaryRows, roomFilter, searchQuery]);

  const handleExportCsv = () => {
    const header = [
      'ลำดับ',
      'รหัสนักเรียน',
      'ชื่อ-สกุล',
      'ชั้น',
      'ห้อง',
      'เลขที่',
      `มาเรียน(/${totalWeeks})`,
      'ร้อยละเวลาเรียน',
      'ผลเวลาเรียน(80%)',
      ...assignments.map((a) => `${a.code}(${a.maxScore})`),
      `คะแนนรวม(${totalMaxScore})`,
    ];

    const lines = [
      header.join(','),
      ...filteredRows.map((row) =>
        [
          row.student.orderNo,
          row.student.studentCode,
          `"${row.student.fullName.replace(/"/g, '""')}"`,
          row.student.grade,
          row.student.room,
          row.student.seatNo,
          row.attendedWeeks,
          `${row.attendancePct}%`,
          row.passedAttendance ? 'ผ่านเกณฑ์' : 'ยังไม่ถึง 80%',
          ...assignments.map((a) => {
            const cell = row.scoresByAssignment[a.id];
            if (!cell?.submitted) return '0';
            return cell.score !== null ? String(cell.score) : 'รอตรวจ';
          }),
          row.totalScore,
        ].join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `สรุปชุมนุม_สื่อสร้างสรรค์_ม5.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-700">
              รายงานสรุปผลแบบเรียลไทม์ · {CLUB_INFO.name}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              สรุปการมาเรียน (80% / 20 สัปดาห์) และคะแนนงาน {totalMaxScore} คะแนน
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              เกณฑ์ผ่านเวลาเรียนอย่างน้อย 16 จาก 20 สัปดาห์ (80%) รวมสัปดาห์ฟรี 4 สัปดาห์แรก และคะแนนใบงาน AI ทั้ง {assignments.length} ใบงาน
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 shadow-sm hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลด CSV</span>
          </button>
        </div>

        {/* Room Filter Bar & Search */}
        <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setRoomFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                roomFilter === 'all'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทุกห้อง ({students.length})
            </button>
            {rooms.map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => setRoomFilter(room)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  roomFilter === room
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ม.5/{room}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อ หรือรหัสนักเรียน..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </section>

      {/* Complete Roster, Attendance & 100-Point Score Table */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-3 text-center w-12">ที่</th>
                <th className="py-3.5 px-3 w-24">รหัส</th>
                <th className="py-3.5 px-3 min-w-[190px]">ชื่อ-สกุล</th>
                <th className="py-3.5 px-3 w-24">ห้อง/เลขที่</th>
                <th className="py-3.5 px-3 text-center w-36">เวลาเรียน ({totalWeeks} สัปดาห์)</th>
                <th className="py-3.5 px-3 text-center w-32">เกณฑ์ 80%</th>
                {assignments.map((ws) => (
                  <th key={ws.id} className="py-3.5 px-2.5 text-center whitespace-nowrap">
                    {ws.code}
                    <div className="text-[10px] font-mono text-slate-400">({ws.maxScore})</div>
                  </th>
                ))}
                <th className="py-3.5 px-3 text-right whitespace-nowrap">
                  รวม ({totalMaxScore})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr key={row.student.id} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-500">
                    {row.student.orderNo}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums font-semibold text-slate-700">
                    {row.student.studentCode}
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    {row.student.fullName}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {row.student.grade}/{row.student.room} · {row.student.seatNo}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-mono tabular-nums text-xs font-bold text-slate-800">
                        {row.attendedWeeks}/{totalWeeks} ({row.attendancePct}%)
                      </span>
                      <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.passedAttendance
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                              : 'bg-gradient-to-r from-amber-500 to-orange-500'
                          }`}
                          style={{ width: `${Math.min(100, row.attendancePct)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    {row.passedAttendance ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ผ่านเกณฑ์
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        ยังไม่ถึง 80%
                      </span>
                    )}
                  </td>
                  {assignments.map((ws) => {
                    const cell = row.scoresByAssignment[ws.id];
                    return (
                      <td
                        key={ws.id}
                        className="py-3 px-2.5 text-center font-mono tabular-nums text-xs"
                      >
                        {!cell?.submitted ? (
                          <span className="text-slate-300">—</span>
                        ) : cell.score !== null ? (
                          <span className="font-bold text-indigo-700">{cell.score}</span>
                        ) : (
                          <span className="font-sans font-semibold text-amber-600">รอตรวจ</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-extrabold text-slate-900">
                    {row.totalScore}
                    <span className="text-xs font-normal text-slate-400">/{totalMaxScore}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
