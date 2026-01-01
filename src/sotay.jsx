import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { apiService } from './services/api';
import LoginPage from './LoginPage';
import CalendarView from './Calendar';
import AdminPanel from './AdminPanel';
import {
  Users,
  Calendar,
  DollarSign,
  Plus,
  Trash2,
  Save,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  History,
  Download,
  Upload,
  LogOut,
  CalendarDays,
  Shield,
  X,
  Settings
} from 'lucide-react';

// --- Utility Functions ---

// Format currency to VND
const formatCurrency = (amount) => {
  try {
    const num = Number(amount);
    if (isNaN(num)) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
  } catch (error) {
    return '0 ₫';
  }
};

// Calculate duration in hours between two time strings (HH:MM)
const calculateHours = (start, end) => {
  if (!start || !end) return 0;
  try {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) {
      return 0;
    }
    
    const startDate = new Date(0, 0, 0, startH, startM, 0);
    const endDate = new Date(0, 0, 0, endH, endM, 0);
    
    let diff = endDate.getTime() - startDate.getTime();
    if (diff < 0) diff += 24 * 60 * 60 * 1000; // Handle overnight case roughly (though rare for tutoring)
    
    return diff / (1000 * 60 * 60); // Return hours
  } catch (error) {
    console.error('Lỗi khi tính thời gian:', error);
    return 0;
  }
};

// --- Main Component ---

export default function App() {
  // --- State ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('attendance'); // 'students', 'attendance', 'report', 'calendar', 'admin'
  const [loading, setLoading] = useState(true); // Loading khi fetch từ D1
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle', 'syncing', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');

  // Data - Khởi tạo rỗng, sẽ load từ D1
  const [students, setStudents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const useD1 = true;

  // Get current date in Hanoi timezone (GMT+7)
  const getHanoiDate = () => {
    const now = new Date();
    // Get date string in Hanoi timezone (Asia/Ho_Chi_Minh = GMT+7)
    const hanoiDateStr = now.toLocaleDateString('en-CA', { 
      timeZone: 'Asia/Ho_Chi_Minh' 
    }); // Returns YYYY-MM-DD format
    return hanoiDateStr;
  };

  // Inputs for Attendance Form
  const [selectedDate, setSelectedDate] = useState(getHanoiDate());
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [manualAmount, setManualAmount] = useState('');
  const [note, setNote] = useState('');

  // Inputs for Student Form
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentRate, setNewStudentRate] = useState('');
  const [newStudentColor, setNewStudentColor] = useState('#3B82F6'); // Default blue
  
  // Edit mode
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editingSessionId, setEditingSessionId] = useState(null);

  // Filter for Report - get current month in Hanoi timezone
  const getHanoiMonth = () => {
    const now = new Date();
    const hanoiDateStr = now.toLocaleDateString('en-CA', { 
      timeZone: 'Asia/Ho_Chi_Minh' 
    }); // Returns YYYY-MM-DD format
    return hanoiDateStr.slice(0, 7); // Returns YYYY-MM
  };
  const [reportMonth, setReportMonth] = useState(getHanoiMonth()); // YYYY-MM

  // Calendar view state
  const [calendarMonth, setCalendarMonth] = useState(getHanoiMonth()); // YYYY-MM

  // Student detail modal state
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState(null);
  const [showStudentDetailModal, setShowStudentDetailModal] = useState(false);

  // Report expanded students state
  const [expandedStudentsInReport, setExpandedStudentsInReport] = useState(new Set());

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true);
      try {
        const result = await apiService.verifyToken();
        if (result && result.success) {
          setIsAuthenticated(true);
          setCurrentUser(result);
          await loadData();
        } else {
          setIsAuthenticated(false);
          setLoading(false);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setIsAuthenticated(false);
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Load data from D1 - D1 là source of truth chính
  const loadData = async () => {
    setSyncStatus('syncing');
    setErrorMessage('');

    try {
      const [studentsData, sessionsData] = await Promise.all([
        apiService.getStudents(),
        apiService.getSessions()
      ]);

      const mappedStudents = studentsData.map(s => ({
        id: s.id,
        name: s.name,
        rate: s.rate,
        color: s.color || '#3B82F6' // Default blue if no color
      }));

      const mappedSessions = sessionsData.map(s => ({
        id: s.id,
        studentId: s.student_id,
        studentName: s.student_name,
        date: s.date,
        startTime: s.start_time,
        endTime: s.end_time,
        amount: s.amount,
        note: s.note || ''
      }));

      setStudents(mappedStudents);
      setSessions(mappedSessions);
      setSyncStatus('success');
    } catch (error) {
      console.error('Lỗi khi load từ D1:', error);
      if (error.message === 'UNAUTHORIZED') {
        setIsAuthenticated(false);
        apiService.logout();
      } else {
        setErrorMessage('Không thể kết nối D1. Vui lòng kiểm tra kết nối và thử lại.');
        setSyncStatus('error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = async (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setLoading(true);
    await loadData();
  };

  const handleLogout = () => {
    apiService.logout();
    setIsAuthenticated(false);
    setCurrentUser(null);
    setStudents([]);
    setSessions([]);
  };

  // --- Computed ---
  
  // Calculate estimated amount for the current attendance form
  const estimatedAmount = useMemo(() => {
    if (!selectedStudentId || !startTime || !endTime) return 0;
    const student = students.find(s => s.id === parseInt(selectedStudentId));
    if (!student) return 0;
    
    const hours = calculateHours(startTime, endTime);
    return Math.round(hours * student.rate);
  }, [selectedStudentId, startTime, endTime, students]);

  // Use manual amount if entered, otherwise use estimated
  const finalAmount = manualAmount ? parseInt(manualAmount) : estimatedAmount;

  // Report Data
  const monthlySessions = useMemo(() => {
    return sessions
      .filter(s => s.date && s.date.startsWith(reportMonth))
      .sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        return dateB - dateA; // Mới nhất trước
      });
  }, [sessions, reportMonth]);

  // Group sessions by student
  const sessionsByStudent = useMemo(() => {
    const grouped = {};
    monthlySessions.forEach(session => {
      const studentId = session.studentId || session.studentName;
      if (!grouped[studentId]) {
        grouped[studentId] = {
          studentId: session.studentId,
          studentName: session.studentName || 'Đã xóa',
          sessions: [],
          totalAmount: 0,
          totalHours: 0,
          color: students.find(s => s.id === session.studentId || s.name === session.studentName)?.color || '#3B82F6'
        };
      }
      grouped[studentId].sessions.push(session);
      grouped[studentId].totalAmount += session.amount || 0;
      const hours = calculateHours(session.startTime, session.endTime);
      grouped[studentId].totalHours += isNaN(hours) ? 0 : hours;
    });
    return grouped;
  }, [monthlySessions, students]);

  const totalIncome = useMemo(() => {
    return monthlySessions.reduce((sum, s) => sum + (s.amount || 0), 0);
  }, [monthlySessions]);

  const totalHours = useMemo(() => {
    return monthlySessions.reduce((sum, s) => {
      const hours = calculateHours(s.startTime, s.endTime);
      return sum + (isNaN(hours) ? 0 : hours);
    }, 0);
  }, [monthlySessions]);

  const toggleStudentInReport = (studentId) => {
    const newExpanded = new Set(expandedStudentsInReport);
    if (newExpanded.has(studentId)) {
      newExpanded.delete(studentId);
    } else {
      newExpanded.add(studentId);
    }
    setExpandedStudentsInReport(newExpanded);
  };

  // --- Handlers ---

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newStudentRate) {
      alert('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    
    const rate = parseInt(newStudentRate);
    if (isNaN(rate) || rate <= 0) {
      alert('Đơn giá phải là số dương');
      return;
    }
    
    const newStudent = {
      id: Date.now(),
      name: newStudentName.trim(),
      rate: rate
    };
    
    try {
      // Tạo trên D1
      await apiService.createStudent({
        name: newStudentName.trim(),
        rate: rate,
        color: newStudentColor
      });
      
      // Reload từ D1 để đảm bảo sync
      const updatedStudents = await apiService.getStudents();
      const mappedStudents = updatedStudents.map(s => ({
        id: s.id,
        name: s.name,
        rate: s.rate,
        color: s.color || '#3B82F6'
      }));
      setStudents(mappedStudents);
      
      setNewStudentName('');
      setNewStudentRate('');
      setNewStudentColor('#3B82F6');
      alert('Đã thêm học sinh thành công!');
    } catch (error) {
      console.error('Lỗi khi thêm học sinh:', error);
      alert('Lỗi: Không thể thêm học sinh. Vui lòng thử lại.');
    }
  };

  const handleDeleteStudent = useCallback(async (id) => {
    const relatedSessions = sessions.filter(s => s.studentId === id);
    const message = relatedSessions.length > 0
      ? `Bạn có chắc muốn xóa học sinh này? Sẽ xóa luôn ${relatedSessions.length} buổi dạy liên quan.`
      : 'Bạn có chắc muốn xóa học sinh này?';

    if (window.confirm(message)) {
      try {
        // Xóa trên D1 (CASCADE sẽ tự động xóa sessions liên quan)
        await apiService.deleteStudent(id);

        // Reload từ D1
        const [updatedStudents, updatedSessions] = await Promise.all([
          apiService.getStudents(),
          apiService.getSessions()
        ]);

        setStudents(updatedStudents.map(s => ({
          id: s.id,
          name: s.name,
          rate: s.rate,
          color: s.color || '#3B82F6'
        })));

        setSessions(updatedSessions.map(s => ({
          id: s.id,
          studentId: s.student_id,
          studentName: s.student_name,
          date: s.date,
          startTime: s.start_time,
          endTime: s.end_time,
          amount: s.amount,
          note: s.note || ''
        })));
      } catch (error) {
        console.error('Lỗi khi xóa:', error);
        alert('Lỗi: Không thể xóa. Vui lòng thử lại.');
      }
    }
  }, [sessions]);

  const handleSaveSession = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      alert("Vui lòng chọn học sinh");
      return;
    }

    const hours = calculateHours(startTime, endTime);
    if (hours <= 0) {
      alert("Thời gian kết thúc phải sau thời gian bắt đầu");
      return;
    }

    if (finalAmount <= 0) {
      alert("Số tiền phải lớn hơn 0");
      return;
    }

    const student = students.find(s => s.id === parseInt(selectedStudentId));
    if (!student) {
      alert("Học sinh không tồn tại");
      return;
    }

    const newSession = {
      id: Date.now(),
      studentId: parseInt(selectedStudentId),
      studentName: student.name,
      date: selectedDate,
      startTime,
      endTime,
      amount: finalAmount,
      note: note.trim()
    };

    try {
      // Lưu lên D1
      await apiService.createSession({
        studentId: parseInt(selectedStudentId),
        studentName: student.name,
        date: selectedDate,
        startTime,
        endTime,
        amount: finalAmount,
        note: note.trim()
      });
      
      // Reload từ D1 để đảm bảo sync
      const updatedSessions = await apiService.getSessions();
      const mappedSessions = updatedSessions.map(s => ({
        id: s.id,
        studentId: s.student_id,
        studentName: s.student_name,
        date: s.date,
        startTime: s.start_time,
        endTime: s.end_time,
        amount: s.amount,
        note: s.note || ''
      }));
      setSessions(mappedSessions);
      
      // Reset form but keep date and student for convenience
      setManualAmount('');
      setNote('');
      setStartTime('18:00');
      setEndTime('19:00');
      alert("Đã lưu buổi dạy thành công!");
    } catch (error) {
      console.error('Lỗi khi lưu buổi dạy:', error);
      alert('Lỗi: Không thể lưu buổi dạy. Vui lòng thử lại.');
    }
  };

  const handleDeleteSession = useCallback(async (id) => {
    if (window.confirm('Xóa buổi dạy này?')) {
      try {
        // Xóa trên D1
        await apiService.deleteSession(id);
        
        // Reload từ D1
        const updatedSessions = await apiService.getSessions();
        const mappedSessions = updatedSessions.map(s => ({
          id: s.id,
          studentId: s.student_id,
          studentName: s.student_name,
          date: s.date,
          startTime: s.start_time,
          endTime: s.end_time,
          amount: s.amount,
          note: s.note || ''
        }));
        setSessions(mappedSessions);
      } catch (error) {
        console.error('Lỗi khi xóa:', error);
        alert('Lỗi: Không thể xóa. Vui lòng thử lại.');
      }
    }
  }, []);

  const handleEditStudent = (student) => {
    setEditingStudentId(student.id);
    setNewStudentName(student.name);
    setNewStudentRate(student.rate.toString());
    setNewStudentColor(student.color || '#3B82F6');
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newStudentRate) {
      alert('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    
    const rate = parseInt(newStudentRate);
    if (isNaN(rate) || rate <= 0) {
      alert('Đơn giá phải là số dương');
      return;
    }

    const updatedStudent = {
      name: newStudentName.trim(),
      rate: rate,
      color: newStudentColor
    };

    try {
      // Cập nhật trên D1
      await apiService.updateStudent(editingStudentId, updatedStudent);
      
      // Reload từ D1
      const [updatedStudents, updatedSessions] = await Promise.all([
        apiService.getStudents(),
        apiService.getSessions()
      ]);
      
      setStudents(updatedStudents.map(s => ({
        id: s.id,
        name: s.name,
        rate: s.rate
      })));
      
      setSessions(updatedSessions.map(s => ({
        id: s.id,
        studentId: s.student_id,
        studentName: s.student_name,
        date: s.date,
        startTime: s.start_time,
        endTime: s.end_time,
        amount: s.amount,
        note: s.note || ''
      })));

      setEditingStudentId(null);
      setNewStudentName('');
      setNewStudentRate('');
      setNewStudentColor('#3B82F6');
    } catch (error) {
      console.error('Lỗi khi cập nhật học sinh:', error);
      alert('Lỗi: Không thể cập nhật. Vui lòng thử lại.');
    }
  };

  const handleCancelEdit = () => {
    setEditingStudentId(null);
    setNewStudentName('');
    setNewStudentRate('');
    setNewStudentColor('#3B82F6');
  };

  const handleEditSession = (session) => {
    setEditingSessionId(session.id);
    setSelectedDate(session.date);
    setSelectedStudentId(session.studentId.toString());
    setStartTime(session.startTime);
    setEndTime(session.endTime);
    setManualAmount(session.amount.toString());
    setNote(session.note || '');
    // Chuyển sang tab attendance để hiển thị form chỉnh sửa
    setActiveTab('attendance');
    // Scroll to top để user thấy form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSession = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      alert("Vui lòng chọn học sinh");
      return;
    }

    const hours = calculateHours(startTime, endTime);
    if (hours <= 0) {
      alert("Thời gian kết thúc phải sau thời gian bắt đầu");
      return;
    }

    if (finalAmount <= 0) {
      alert("Số tiền phải lớn hơn 0");
      return;
    }

    const student = students.find(s => s.id === parseInt(selectedStudentId));
    if (!student) {
      alert("Học sinh không tồn tại");
      return;
    }

    const updatedSession = {
      studentId: parseInt(selectedStudentId),
      studentName: student.name,
      date: selectedDate,
      startTime,
      endTime,
      amount: finalAmount,
      note: note.trim()
    };

    try {
      // Cập nhật trên D1
      await apiService.updateSession(editingSessionId, updatedSession);
      
      // Reload từ D1
      const updatedSessions = await apiService.getSessions();
      const mappedSessions = updatedSessions.map(s => ({
        id: s.id,
        studentId: s.student_id,
        studentName: s.student_name,
        date: s.date,
        startTime: s.start_time,
        endTime: s.end_time,
        amount: s.amount,
        note: s.note || ''
      }));
      setSessions(mappedSessions);

      setEditingSessionId(null);
      setManualAmount('');
      setNote('');
      setStartTime('18:00');
      setEndTime('19:00');
      alert("Đã cập nhật buổi dạy thành công!");
    } catch (error) {
      console.error('Lỗi khi cập nhật buổi dạy:', error);
      alert('Lỗi: Không thể cập nhật. Vui lòng thử lại.');
    }
  };

  const handleCancelEditSession = () => {
    setEditingSessionId(null);
    setManualAmount('');
    setNote('');
    setStartTime('18:00');
    setEndTime('19:00');
  };

  const handleExportData = () => {
    const data = {
      students,
      sessions,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-chamcong-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('Đã xuất dữ liệu thành công!');
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.students && data.sessions) {
          if (window.confirm('Bạn có chắc muốn nhập dữ liệu này? Dữ liệu hiện tại sẽ bị thay thế.')) {
            setStudents(data.students);
            setSessions(data.sessions);
            alert('Đã nhập dữ liệu thành công!');
          }
        } else {
          alert('File không đúng định dạng!');
        }
      } catch (error) {
        alert('Lỗi khi đọc file: ' + error.message);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  // --- Renders ---

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải dữ liệu từ cloud...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 pb-20">
      
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 shadow-md sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Clock className="w-6 h-6" />
              Sổ Tay Gia Sư
            </h1>
            {currentUser && (
              <p className="text-xs text-blue-100 mt-1">
                Xin chào, {currentUser.username || 'User'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {useD1 && (
              <div className="flex items-center gap-2 text-xs">
                {syncStatus === 'syncing' && (
                  <span className="flex items-center gap-1">
                    <div className="animate-spin rounded-full h-3 w-3 border-b border-white"></div>
                    Đang sync...
                  </span>
                )}
                {syncStatus === 'success' && (
                  <span className="text-green-200">✓ Cloud sync</span>
                )}
                {syncStatus === 'error' && (
                  <span className="text-yellow-200">⚠ Offline mode</span>
                )}
              </div>
            )}
            <button
              onClick={handleLogout}
              className="text-white hover:bg-blue-700 p-2 rounded-lg transition-colors"
              title="Đăng xuất"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-md mx-auto p-4">
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-4">
            {errorMessage}
          </div>
        )}
        
        {/* --- TAB: ATTENDANCE (CHẤM CÔNG) --- */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-semibold mb-4 text-blue-800 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Chấm công hôm nay
              </h2>
              
              <form onSubmit={editingSessionId ? handleUpdateSession : handleSaveSession} className="space-y-4">
                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Ngày dạy</label>
                  <input 
                    type="date" 
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>

                {/* Student */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Học sinh</label>
                  <select 
                    value={selectedStudentId}
                    onChange={(e) => {
                      setSelectedStudentId(e.target.value);
                      setManualAmount('');
                    }}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                    required
                  >
                    <option value="">-- Chọn học sinh --</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({formatCurrency(s.rate)}/giờ)</option>
                    ))}
                  </select>
                  {students.length === 0 && (
                    <p className="text-xs text-red-500 mt-1">Chưa có học sinh. Hãy sang tab Học sinh để thêm.</p>
                  )}
                </div>

                {/* Time Range */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Bắt đầu</label>
                    <input 
                      type="time" 
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Kết thúc</label>
                    <input 
                      type="time" 
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                {/* Calculated Info */}
                <div className="bg-blue-50 p-3 rounded-lg flex justify-between items-center text-sm">
                  <span className="text-gray-600">Thời gian: {calculateHours(startTime, endTime).toFixed(2)} giờ</span>
                  <span className="font-bold text-blue-700 text-lg">
                    {formatCurrency(finalAmount)}
                  </span>
                </div>

                {/* Manual Override (Optional) */}
                <details className="text-sm">
                  <summary className="cursor-pointer text-gray-500 hover:text-blue-600 select-none">Nhập số tiền thủ công / Ghi chú</summary>
                  <div className="mt-2 space-y-2 pl-2 border-l-2 border-gray-200">
                    <input 
                      type="number" 
                      placeholder="Nhập số tiền khác (nếu cần)"
                      value={manualAmount}
                      onChange={(e) => setManualAmount(e.target.value)}
                      className="w-full p-2 border rounded text-sm"
                    />
                     <input 
                      type="text" 
                      placeholder="Ghi chú (VD: Dạy thêm 15p)"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full p-2 border rounded text-sm"
                    />
                  </div>
                </details>

                <div className="flex gap-2">
                  <button 
                    type="submit" 
                    className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold shadow-md active:scale-95 transition-transform flex justify-center items-center gap-2 hover:bg-blue-700"
                  >
                    <Save className="w-5 h-5" />
                    {editingSessionId ? 'Cập nhật' : 'Lưu Buổi Dạy'}
                  </button>
                  {editingSessionId && (
                    <button 
                      type="button"
                      onClick={handleCancelEditSession}
                      className="px-4 bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300"
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </form>
            </div>
            
            {/* Recent History Snippet */}
            <div>
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Vừa mới lưu</h3>
              <div className="space-y-2">
                {sessions.slice(0, 3).map(session => (
                   <div key={session.id} className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm flex justify-between items-center opacity-75">
                     <div>
                       <div className="font-medium text-gray-800">{session.studentName || 'Đã xóa'}</div>
                       <div className="text-xs text-gray-500">{session.startTime} - {session.endTime} • {session.date ? session.date.split('-').reverse().join('/') : 'N/A'}</div>
                     </div>
                     <div className="font-semibold text-green-600">{formatCurrency(session.amount || 0)}</div>
                   </div>
                ))}
                {sessions.length === 0 && <p className="text-sm text-gray-400 italic">Chưa có dữ liệu.</p>}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB: REPORT (BÁO CÁO) --- */}
        {activeTab === 'report' && (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 sticky top-14 z-0">
               <div className="flex justify-between items-end gap-2 mb-2">
                 <label className="block text-xs font-bold text-gray-400 uppercase">Tháng báo cáo</label>
                 <button
                   onClick={handleExportData}
                   className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-xs font-medium hover:bg-blue-200 flex items-center gap-1"
                 >
                   <Download className="w-3 h-3" />
                   Xuất dữ liệu
                 </button>
               </div>
               <div className="flex items-center gap-2">
                 <button
                   onClick={() => {
                     const [year, month] = reportMonth.split('-').map(Number);
                     const prevMonth = month === 1 ? 12 : month - 1;
                     const prevYear = month === 1 ? year - 1 : year;
                     setReportMonth(`${prevYear}-${String(prevMonth).padStart(2, '0')}`);
                   }}
                   className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                   title="Tháng trước"
                 >
                   <ChevronLeft className="w-5 h-5 text-gray-600" />
                 </button>
                 <input
                    type="month"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    className="flex-1 p-2 border rounded-lg font-medium text-lg text-center"
                  />
                 <button
                   onClick={() => {
                     const [year, month] = reportMonth.split('-').map(Number);
                     const nextMonth = month === 12 ? 1 : month + 1;
                     const nextYear = month === 12 ? year + 1 : year;
                     setReportMonth(`${nextYear}-${String(nextMonth).padStart(2, '0')}`);
                   }}
                   className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                   title="Tháng sau"
                 >
                   <ChevronRight className="w-5 h-5 text-gray-600" />
                 </button>
               </div>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-100 p-4 rounded-xl text-green-800">
                <div className="text-xs opacity-70 mb-1">TỔNG THU NHẬP</div>
                <div className="text-xl font-bold">{formatCurrency(totalIncome)}</div>
              </div>
              <div className="bg-blue-100 p-4 rounded-xl text-blue-800">
                <div className="text-xs opacity-70 mb-1">TỔNG GIỜ DẠY</div>
                <div className="text-xl font-bold">{totalHours.toFixed(1)}h</div>
                <div className="text-xs mt-1">({monthlySessions.length} buổi)</div>
              </div>
            </div>

            {/* List by Student */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
               <div className="p-4 border-b bg-gray-50 font-semibold text-gray-700">Chi tiết tháng {reportMonth.split('-').reverse().join('/')}</div>
               <div className="divide-y">
                 {Object.keys(sessionsByStudent).length > 0 ? Object.values(sessionsByStudent).map(studentData => {
                   const studentKey = studentData.studentId || studentData.studentName;
                   const isExpanded = expandedStudentsInReport.has(studentKey);
                   return (
                     <div key={studentKey} className="border-b last:border-b-0">
                       {/* Student Summary Row */}
                       <div 
                         className="p-4 hover:bg-gray-50 cursor-pointer flex justify-between items-center"
                         onClick={() => toggleStudentInReport(studentKey)}
                       >
                         <div className="flex items-center gap-3 flex-1">
                           <div className="w-4 h-4 rounded-full" style={{ backgroundColor: studentData.color }}></div>
                           <div className="flex-1">
                             <div className="font-bold text-gray-800 text-lg">{studentData.studentName}</div>
                             <div className="text-sm text-gray-500">
                               {studentData.sessions.length} buổi dạy • {studentData.totalHours.toFixed(1)} giờ
                             </div>
                           </div>
                         </div>
                         <div className="text-right flex items-center gap-3">
                           <div>
                             <div className="font-bold text-green-600 text-lg">{formatCurrency(studentData.totalAmount)}</div>
                           </div>
                           <ChevronRight 
                             className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} 
                           />
                         </div>
                       </div>
                       
                       {/* Expanded Sessions List */}
                       {isExpanded && (
                         <div className="bg-gray-50 divide-y">
                           {studentData.sessions.map(session => (
                             <div key={session.id} className="p-4 hover:bg-gray-100 flex justify-between items-start group">
                               <div className="flex-1">
                                 <div className="text-sm text-gray-500 flex items-center gap-1 mb-1">
                                   <Calendar className="w-3 h-3" /> {session.date ? session.date.split('-').reverse().join('/') : 'N/A'} 
                                 </div>
                                 <div className="text-sm text-gray-500 flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {session.startTime} - {session.endTime}
                                 </div>
                                 {session.note && <div className="text-xs text-orange-600 mt-1 italic">Note: {session.note}</div>}
                               </div>
                               <div className="text-right flex flex-col items-end gap-1 ml-4">
                                 <div className="font-bold text-green-600">{formatCurrency(session.amount || 0)}</div>
                                 <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                   <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditSession(session);
                                    }}
                                    className="text-xs text-blue-400 hover:text-blue-600 p-1 border border-blue-200 rounded"
                                    title="Chỉnh sửa"
                                   >
                                     Sửa
                                   </button>
                                   <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteSession(session.id);
                                    }}
                                    className="text-xs text-red-400 hover:text-red-600 p-1 border border-red-200 rounded"
                                    title="Xóa"
                                   >
                                     Xóa
                                   </button>
                                 </div>
                               </div>
                             </div>
                           ))}
                         </div>
                       )}
                     </div>
                   );
                 }) : (
                   <div className="p-8 text-center text-gray-400">Không có dữ liệu trong tháng này</div>
                 )}
               </div>
            </div>
          </div>
        )}

        {/* --- TAB: STUDENTS (HỌC SINH) --- */}
        {activeTab === 'students' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-semibold mb-4 text-blue-800 flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {editingStudentId ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới'}
              </h2>
              <form onSubmit={editingStudentId ? handleUpdateStudent : handleAddStudent} className="flex flex-col gap-3">
                <input 
                  type="text" 
                  placeholder="Tên học sinh" 
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
                <div className="flex gap-2 items-center">
                  <input 
                    type="number" 
                    placeholder="Đơn giá / giờ (VNĐ)" 
                    value={newStudentRate}
                    onChange={(e) => setNewStudentRate(e.target.value)}
                    className="p-3 border rounded-lg flex-1 focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                    min="1"
                  />
                  <span className="text-gray-500 text-sm whitespace-nowrap">VNĐ/giờ</span>
                </div>
                <div className="flex gap-2 items-center">
                  <label className="text-sm font-medium text-gray-600 whitespace-nowrap">Màu hiển thị:</label>
                  <input 
                    type="color" 
                    value={newStudentColor}
                    onChange={(e) => setNewStudentColor(e.target.value)}
                    className="w-16 h-10 border rounded-lg cursor-pointer"
                  />
                  <input 
                    type="text" 
                    value={newStudentColor}
                    onChange={(e) => setNewStudentColor(e.target.value)}
                    className="p-2 border rounded-lg flex-1 focus:ring-2 focus:ring-blue-500 outline-none text-sm font-mono"
                    placeholder="#3B82F6"
                    pattern="^#[0-9A-Fa-f]{6}$"
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 bg-blue-600 text-white p-3 rounded-lg font-medium hover:bg-blue-700">
                    {editingStudentId ? 'Cập nhật' : 'Thêm vào danh sách'}
                  </button>
                  {editingStudentId && (
                    <button 
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-4 bg-gray-200 text-gray-700 p-3 rounded-lg font-medium hover:bg-gray-300"
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Danh sách hiện tại ({students.length})</h3>
                <div className="flex gap-2">
                  <label className="cursor-pointer bg-green-100 text-green-700 px-3 py-1 rounded-lg text-xs font-medium hover:bg-green-200 flex items-center gap-1">
                    <Upload className="w-3 h-3" />
                    Nhập
                    <input 
                      type="file" 
                      accept=".json" 
                      onChange={handleImportData} 
                      className="hidden"
                    />
                  </label>
                  <button 
                    onClick={handleExportData}
                    className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-xs font-medium hover:bg-blue-200 flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Xuất
                  </button>
                </div>
              </div>
              {students.map(student => {
                const studentColor = student.color || '#3B82F6';
                const studentSessions = sessions.filter(s => s.studentId === student.id || s.studentName === student.name);
                return (
                <div key={student.id} className="bg-white p-4 rounded-lg shadow-sm flex justify-between items-center border-l-4 cursor-pointer hover:shadow-md transition-shadow" style={{ borderLeftColor: studentColor }}
                  onClick={() => {
                    setSelectedStudentForDetail(student);
                    setShowStudentDetailModal(true);
                  }}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: studentColor }}></div>
                    <div className="flex-1">
                      <div className="font-bold text-gray-800 text-lg">{student.name}</div>
                      <div className="text-gray-500 text-sm">{formatCurrency(student.rate)} / giờ</div>
                      <div className="text-xs text-gray-400 mt-1">
                        {studentSessions.length} buổi dạy • {formatCurrency(studentSessions.reduce((sum, s) => sum + (s.amount || 0), 0))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={() => handleEditStudent(student)}
                      className="text-gray-400 hover:text-blue-500 p-2"
                      title="Chỉnh sửa"
                    >
                      <Settings className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteStudent(student.id)}
                      className="text-gray-400 hover:text-red-500 p-2"
                      title="Xóa"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
              })}
              {students.length === 0 && (
                <div className="text-center p-6 bg-gray-100 rounded-lg text-gray-400">
                  Chưa có học sinh nào.
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- TAB: CALENDAR (LỊCH HỌC) --- */}
        {activeTab === 'calendar' && (
          <CalendarView
            sessions={sessions}
            calendarMonth={calendarMonth}
            setCalendarMonth={setCalendarMonth}
            students={students}
          />
        )}

        {/* --- TAB: ADMIN (QUẢN TRỊ) --- */}
        {activeTab === 'admin' && currentUser?.role === 'admin' && (
          <AdminPanel />
        )}

      </div>

      {/* Bottom Navigation Bar (Mobile Friendly) */}
      <div className={`fixed bottom-0 left-0 right-0 bg-white border-t grid ${currentUser?.role === 'admin' ? 'grid-cols-5' : 'grid-cols-4'} p-2 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-20`}>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex flex-col items-center p-2 rounded-lg ${activeTab === 'attendance' ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
        >
          <Clock className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-medium">Chấm Công</span>
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`flex flex-col items-center p-2 rounded-lg ${activeTab === 'calendar' ? 'text-orange-600 bg-orange-50' : 'text-gray-400'}`}
        >
          <CalendarDays className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-medium">Lịch Học</span>
        </button>

        <button
          onClick={() => setActiveTab('report')}
          className={`flex flex-col items-center p-2 rounded-lg ${activeTab === 'report' ? 'text-green-600 bg-green-50' : 'text-gray-400'}`}
        >
          <TrendingUp className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-medium">Báo Cáo</span>
        </button>

        <button
          onClick={() => setActiveTab('students')}
          className={`flex flex-col items-center p-2 rounded-lg ${activeTab === 'students' ? 'text-purple-600 bg-purple-50' : 'text-gray-400'}`}
        >
          <Users className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-medium">Học Sinh</span>
        </button>

        {currentUser?.role === 'admin' && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex flex-col items-center p-2 rounded-lg ${activeTab === 'admin' ? 'text-red-600 bg-red-50' : 'text-gray-400'}`}
          >
            <Shield className="w-5 h-5 mb-1" />
            <span className="text-[10px] font-medium">Quản Trị</span>
          </button>
        )}
      </div>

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

      <style jsx global>{`
        .pb-safe {
          padding-bottom: env(safe-area-inset-bottom, 16px);
        }
      `}</style>
    </div>
  );
}