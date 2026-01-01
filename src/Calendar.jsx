import React, { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock, Plus, Trash2, X } from 'lucide-react';
import { apiService } from './services/api';

const formatCurrency = (amount) => {
  try {
    const num = Number(amount);
    if (isNaN(num)) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
  } catch (error) {
    return '0 ₫';
  }
};

export default function Calendar({ sessions, calendarMonth, setCalendarMonth, students }) {
  const [schedules, setSchedules] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedDays, setSelectedDays] = useState([]);
  const [scheduleStartTime, setScheduleStartTime] = useState('18:00');
  const [scheduleEndTime, setScheduleEndTime] = useState('19:00');
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState(null);
  const [showStudentDetailModal, setShowStudentDetailModal] = useState(false);

  // Load schedules
  useEffect(() => {
    loadSchedules();
  }, []);

  const loadSchedules = async () => {
    try {
      const data = await apiService.getSchedules();
      setSchedules(data || []);
    } catch (error) {
      console.error('Error loading schedules:', error);
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (!selectedStudentId || selectedDays.length === 0) {
      alert('Vui lòng chọn học sinh và ít nhất 1 ngày trong tuần');
      return;
    }

    const student = students.find(s => s.id === parseInt(selectedStudentId));
    if (!student) return;

    try {
      // Create schedule for each selected day
      for (const day of selectedDays) {
        await apiService.createSchedule({
          studentId: parseInt(selectedStudentId),
          studentName: student.name,
          dayOfWeek: day,
          startTime: scheduleStartTime,
          endTime: scheduleEndTime
        });
      }

      await loadSchedules();
      setShowScheduleModal(false);
      setSelectedStudentId('');
      setSelectedDays([]);
      setScheduleStartTime('18:00');
      setScheduleEndTime('19:00');
      alert('Đã lên lịch thành công!');
    } catch (error) {
      console.error('Error creating schedule:', error);
      alert('Lỗi khi lên lịch. Vui lòng thử lại.');
    }
  };

  const handleDeleteSchedule = async (id) => {
    if (window.confirm('Xóa lịch học này?')) {
      try {
        await apiService.deleteSchedule(id);
        await loadSchedules();
      } catch (error) {
        console.error('Error deleting schedule:', error);
        alert('Lỗi khi xóa lịch. Vui lòng thử lại.');
      }
    }
  };

  const toggleDay = (day) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  // Get all days in month
  const calendarDays = useMemo(() => {
    const [year, month] = calendarMonth.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay(); // 0 = Sunday

    const days = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayOfWeek = new Date(year, month - 1, day).getDay();
      const daySessions = sessions.filter(s => s.date === dateStr);
      const daySchedules = schedules.filter(s => s.day_of_week === dayOfWeek);

      days.push({
        day,
        date: dateStr,
        dayOfWeek,
        sessions: daySessions,
        schedules: daySchedules,
        total: daySessions.reduce((sum, s) => sum + (s.amount || 0), 0)
      });
    }

    return days;
  }, [calendarMonth, sessions, schedules]);

  const monthTotal = useMemo(() => {
    return sessions
      .filter(s => s.date && s.date.startsWith(calendarMonth))
      .reduce((sum, s) => sum + (s.amount || 0), 0);
  }, [sessions, calendarMonth]);

  const handlePrevMonth = () => {
    const [year, month] = calendarMonth.split('-').map(Number);
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    setCalendarMonth(`${prevYear}-${String(prevMonth).padStart(2, '0')}`);
  };

  const handleNextMonth = () => {
    const [year, month] = calendarMonth.split('-').map(Number);
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    setCalendarMonth(`${nextYear}-${String(nextMonth).padStart(2, '0')}`);
  };

  const [year, month] = calendarMonth.split('-');
  const monthName = new Date(year, month - 1).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 sticky top-14 z-0">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={handlePrevMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-6 h-6 text-gray-600" />
          </button>
          <h2 className="text-lg font-bold text-gray-800 capitalize">{monthName}</h2>
          <button
            onClick={handleNextMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-6 h-6 text-gray-600" />
          </button>
        </div>
        <div className="bg-blue-50 p-3 rounded-lg text-center mb-3">
          <div className="text-xs text-gray-600 mb-1">Tổng thu nhập tháng này</div>
          <div className="text-xl font-bold text-blue-700">{formatCurrency(monthTotal)}</div>
        </div>
        <button
          onClick={() => setShowScheduleModal(true)}
          className="w-full bg-orange-600 text-white py-2 rounded-lg font-semibold hover:bg-orange-700 flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Lên Lịch Học
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Days of week header */}
        <div className="grid grid-cols-7 bg-gray-50 border-b">
          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((day, i) => (
            <div key={i} className="text-center py-2 text-xs font-semibold text-gray-600">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7">
          {calendarDays.map((dayData, index) => {
            if (!dayData) {
              return <div key={`empty-${index}`} className="aspect-square border-b border-r border-gray-100" />;
            }

            const isToday = dayData.date === today;
            const hasSessions = dayData.sessions.length > 0;
            const hasSchedules = dayData.schedules.length > 0;

            return (
              <div
                key={dayData.date}
                className={`aspect-square border-b border-r border-gray-100 p-1 relative ${
                  isToday ? 'bg-blue-50' : ''
                }`}
              >
                <div className={`text-xs font-medium mb-1 ${
                  isToday ? 'text-blue-600' : 'text-gray-700'
                }`}>
                  {dayData.day}
                </div>

                <div className="space-y-0.5">
                  {/* Scheduled classes (not yet attended) */}
                  {hasSchedules && dayData.schedules.slice(0, 1).map((schedule, i) => {
                    const student = students.find(s => s.id === schedule.student_id || s.name === schedule.student_name);
                    const studentColor = student?.color || '#F97316'; // Default orange
                    return (
                    <div
                      key={schedule.id}
                      className="rounded px-1 py-0.5 text-[8px] leading-tight truncate cursor-pointer hover:opacity-80 transition-opacity border"
                      style={{ 
                        backgroundColor: studentColor + '20', 
                        color: studentColor,
                        borderColor: studentColor + '60'
                      }}
                      title={`Lịch: ${schedule.student_name}: ${schedule.start_time}-${schedule.end_time}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        const studentData = students.find(s => s.id === schedule.student_id || s.name === schedule.student_name);
                        if (studentData) {
                          setSelectedStudentForDetail(studentData);
                          setShowStudentDetailModal(true);
                        }
                      }}
                    >
                      <Clock className="w-2 h-2 inline mr-0.5" />
                      {schedule.student_name}
                    </div>
                    );
                  })}

                  {/* Actual sessions (attended) */}
                  {hasSessions && dayData.sessions.slice(0, 1).map((session, i) => {
                    const student = students.find(s => s.id === session.studentId || s.name === session.studentName);
                    const studentColor = student?.color || '#10B981'; // Default green
                    return (
                    <div
                      key={session.id}
                      className="rounded px-1 py-0.5 text-[8px] leading-tight truncate cursor-pointer hover:opacity-80 transition-opacity"
                      style={{ 
                        backgroundColor: studentColor + '20', 
                        color: studentColor,
                        border: `1px solid ${studentColor}40`
                      }}
                      title={`Đã dạy: ${session.studentName}: ${session.startTime}-${session.endTime}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        const studentData = students.find(s => s.id === session.studentId || s.name === session.studentName);
                        if (studentData) {
                          setSelectedStudentForDetail(studentData);
                          setShowStudentDetailModal(true);
                        }
                      }}
                    >
                      <Clock className="w-2 h-2 inline mr-0.5" />
                      {session.studentName}
                    </div>
                    );
                  })}

                  {(dayData.sessions.length + dayData.schedules.length) > 2 && (
                    <div className="text-[8px] text-gray-500 text-center">
                      +{(dayData.sessions.length + dayData.schedules.length) - 2}
                    </div>
                  )}

                  {hasSessions && (
                    <div className="text-[9px] font-bold text-green-700 text-center mt-0.5">
                      {formatCurrency(dayData.total).replace('₫', '').trim()}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedules list */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-semibold text-gray-700 mb-3">Lịch học định kỳ</h3>
        <div className="space-y-2">
          {schedules.length > 0 ? schedules.map(schedule => (
            <div key={schedule.id} className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex-1">
                <div className="font-medium text-gray-800">{schedule.student_name}</div>
                <div className="text-xs text-gray-600">
                  {dayNames[schedule.day_of_week]} • {schedule.start_time} - {schedule.end_time}
                </div>
              </div>
              <button
                onClick={() => handleDeleteSchedule(schedule.id)}
                className="text-red-400 hover:text-red-600 p-2"
                title="Xóa lịch"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )) : (
            <div className="text-center py-6 text-gray-400 text-sm">
              Chưa có lịch học nào. Click "Lên Lịch Học" để thêm.
            </div>
          )}
        </div>
      </div>

      {/* Session list for selected month */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-semibold text-gray-700 mb-3">Chi tiết buổi dạy trong tháng</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {sessions
            .filter(s => s.date && s.date.startsWith(calendarMonth))
            .sort((a, b) => b.date.localeCompare(a.date))
            .map(session => (
              <div key={session.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex-1">
                  <div className="font-medium text-gray-800">{session.studentName}</div>
                  <div className="text-xs text-gray-500">
                    {session.date.split('-').reverse().join('/')} • {session.startTime} - {session.endTime}
                  </div>
                  {session.note && (
                    <div className="text-xs text-orange-600 italic mt-1">{session.note}</div>
                  )}
                </div>
                <div className="font-bold text-green-600 ml-2">
                  {formatCurrency(session.amount)}
                </div>
              </div>
            ))}
          {sessions.filter(s => s.date && s.date.startsWith(calendarMonth)).length === 0 && (
            <div className="text-center py-8 text-gray-400">
              Không có buổi dạy nào trong tháng này
            </div>
          )}
        </div>
      </div>

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">Lên Lịch Học</h2>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreateSchedule} className="space-y-4">
                {/* Student selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Học sinh</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                    required
                  >
                    <option value="">-- Chọn học sinh --</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Days of week selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Các ngày trong tuần</label>
                  <div className="grid grid-cols-4 gap-2">
                    {dayNames.map((name, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => toggleDay(index)}
                        className={`p-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedDays.includes(index)
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {name.replace('Thứ ', 'T')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time selection */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Giờ bắt đầu</label>
                    <input
                      type="time"
                      value={scheduleStartTime}
                      onChange={(e) => setScheduleStartTime(e.target.value)}
                      className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Giờ kết thúc</label>
                    <input
                      type="time"
                      value={scheduleEndTime}
                      onChange={(e) => setScheduleEndTime(e.target.value)}
                      className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Submit buttons */}
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700"
                  >
                    Lưu Lịch
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Student Detail Modal */}
      {showStudentDetailModal && selectedStudentForDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full" style={{ backgroundColor: selectedStudentForDetail.color || '#3B82F6' }}></div>
                  <h2 className="text-xl font-bold text-gray-800">{selectedStudentForDetail.name}</h2>
                </div>
                <button
                  onClick={() => {
                    setShowStudentDetailModal(false);
                    setSelectedStudentForDetail(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Student Info */}
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Đơn giá:</span>
                    <span className="font-semibold ml-2">{formatCurrency(selectedStudentForDetail.rate)} / giờ</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Màu hiển thị:</span>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-5 h-5 rounded-full" style={{ backgroundColor: selectedStudentForDetail.color || '#3B82F6' }}></div>
                      <span className="font-mono text-xs">{selectedStudentForDetail.color || '#3B82F6'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sessions for this student */}
              <div>
                <h3 className="text-lg font-semibold mb-3 text-gray-700">
                  Buổi dạy ({sessions.filter(s => s.studentId === selectedStudentForDetail.id || s.studentName === selectedStudentForDetail.name).length} buổi)
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {sessions
                    .filter(s => s.studentId === selectedStudentForDetail.id || s.studentName === selectedStudentForDetail.name)
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(session => (
                      <div 
                        key={session.id} 
                        className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border-l-4"
                        style={{ borderLeftColor: selectedStudentForDetail.color || '#3B82F6' }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-medium text-gray-800">{session.date ? session.date.split('-').reverse().join('/') : 'N/A'}</div>
                            <div className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                              <Clock className="w-4 h-4" />
                              {session.startTime} - {session.endTime}
                            </div>
                            {session.note && (
                              <div className="text-xs text-orange-600 italic mt-1">{session.note}</div>
                            )}
                          </div>
                          <div className="font-bold text-green-600 ml-4">
                            {formatCurrency(session.amount)}
                          </div>
                        </div>
                      </div>
                    ))}
                  {sessions.filter(s => s.studentId === selectedStudentForDetail.id || s.studentName === selectedStudentForDetail.name).length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                      Chưa có buổi dạy nào cho học sinh này
                    </div>
                  )}
                </div>
              </div>

              {/* Summary */}
              {sessions.filter(s => s.studentId === selectedStudentForDetail.id || s.studentName === selectedStudentForDetail.name).length > 0 && (
                <div className="mt-4 bg-blue-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-gray-600">Tổng buổi dạy</div>
                      <div className="text-xl font-bold text-blue-700">
                        {sessions.filter(s => s.studentId === selectedStudentForDetail.id || s.studentName === selectedStudentForDetail.name).length} buổi
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">Tổng thu nhập</div>
                      <div className="text-xl font-bold text-green-700">
                        {formatCurrency(
                          sessions
                            .filter(s => s.studentId === selectedStudentForDetail.id || s.studentName === selectedStudentForDetail.name)
                            .reduce((sum, s) => sum + (s.amount || 0), 0)
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
