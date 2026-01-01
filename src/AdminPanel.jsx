import React, { useState, useEffect } from 'react';
import { apiService } from './services/api';
import { Users, Edit2, Trash2, Save, X, Shield, User as UserIcon } from 'lucide-react';

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    fullName: '',
    role: 'user'
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiService.getAllUsers();
      if (response.success) {
        setUsers(response.users);
      }
    } catch (err) {
      console.error('Error loading users:', err);
      setError('Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user.id);
    setFormData({
      username: user.username,
      password: '',
      email: user.email || '',
      fullName: user.full_name || '',
      role: user.role || 'user'
    });
  };

  const handleCancelEdit = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      email: '',
      fullName: '',
      role: 'user'
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const updateData = {
        username: formData.username,
        email: formData.email,
        fullName: formData.fullName,
        role: formData.role
      };

      // Only include password if it's not empty
      if (formData.password) {
        updateData.password = formData.password;
      }

      const response = await apiService.updateUser(editingUser, updateData);
      if (response.success) {
        await loadUsers();
        handleCancelEdit();
        alert('Cập nhật thành công!');
      }
    } catch (err) {
      console.error('Error updating user:', err);
      setError('Không thể cập nhật người dùng: ' + err.message);
    }
  };

  const handleDelete = async (userId, username) => {
    if (window.confirm(`Bạn có chắc muốn xóa tài khoản "${username}"? Hành động này không thể hoàn tác.`)) {
      try {
        const response = await apiService.deleteUser(userId);
        if (response.success) {
          await loadUsers();
          alert('Xóa tài khoản thành công!');
        }
      } catch (err) {
        console.error('Error deleting user:', err);
        setError('Không thể xóa người dùng: ' + err.message);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold mb-4 text-blue-800 flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Quản lý người dùng
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {users.map(user => (
            <div key={user.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              {editingUser === user.id ? (
                <form onSubmit={handleSave} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Tên đăng nhập
                      </label>
                      <input
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Mật khẩu mới (để trống nếu không đổi)
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Họ tên
                      </label>
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Quyền
                    </label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                    >
                      <option value="user">User (Người dùng thông thường)</option>
                      <option value="admin">Admin (Quản trị viên)</option>
                    </select>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 flex items-center justify-center gap-2 text-sm"
                    >
                      <Save className="w-4 h-4" />
                      Lưu
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-4 bg-gray-200 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-300 flex items-center justify-center gap-2 text-sm"
                    >
                      <X className="w-4 h-4" />
                      Hủy
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-bold text-gray-800">{user.username}</div>
                      {user.role === 'admin' && (
                        <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600">
                      {user.full_name && <div>Họ tên: {user.full_name}</div>}
                      {user.email && <div>Email: {user.email}</div>}
                      <div className="text-xs text-gray-400">
                        ID: {user.id} • Tạo lúc: {new Date(user.created_at * 1000).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(user)}
                      className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg transition-colors"
                      title="Chỉnh sửa"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(user.id, user.username)}
                      className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                      title="Xóa"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {users.length === 0 && (
            <div className="text-center p-8 bg-gray-100 rounded-lg text-gray-400">
              Không có người dùng nào
            </div>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
        <div className="font-semibold text-blue-800 mb-2">Hướng dẫn:</div>
        <ul className="space-y-1 text-blue-700">
          <li>• Bạn có thể thay đổi tên đăng nhập, mật khẩu của bất kỳ người dùng nào</li>
          <li>• Admin có toàn quyền quản lý tất cả tài khoản</li>
          <li>• Bạn có thể phân quyền Admin cho người dùng khác</li>
          <li>• Khi xóa tài khoản, tất cả dữ liệu liên quan sẽ bị xóa</li>
        </ul>
      </div>
    </div>
  );
}
