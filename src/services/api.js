// API Service for Cloudflare D1 Database

const API_BASE = ''; // Same origin for Pages Functions

class ApiService {
  constructor() {
    this.token = localStorage.getItem('auth_token');
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  getToken() {
    return this.token;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add Authorization header if token exists (except for auth endpoints)
    if (this.token && !endpoint.includes('/api/auth/')) {
      headers['Authorization'] = this.token;
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        if (response.status === 401) {
          // Token expired or invalid
          this.setToken(null);
          throw new Error('UNAUTHORIZED');
        }
        
        // Try to parse error response body for detailed error message
        let errorMessage = `API Error: ${response.status}`;
        let errorDetails = null;
        try {
          const errorBody = await response.json();
          if (errorBody.error) {
            errorMessage = errorBody.error;
          }
          if (errorBody.message) {
            errorMessage = errorBody.message;
          }
          if (errorBody.details) {
            errorDetails = errorBody.details;
          }
        } catch (e) {
          // If response is not JSON, use status text
          errorMessage = response.statusText || `API Error: ${response.status}`;
        }
        
        const error = new Error(errorMessage);
        if (errorDetails) {
          error.details = errorDetails;
        }
        throw error;
      }
      return await response.json();
    } catch (error) {
      console.error('API Request failed:', error);
      throw error;
    }
  }

  // Auth API
  async register(username, password, email, fullName) {
    const result = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, email, fullName }),
    });
    if (result.token) {
      this.setToken(result.token);
    }
    return result;
  }

  async login(username, password) {
    const result = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (result.token) {
      this.setToken(result.token);
    }
    return result;
  }

  async logout() {
    this.setToken(null);
  }

  async verifyToken() {
    if (!this.token) return null;
    try {
      return await this.request('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Authorization': this.token,
        },
      });
    } catch (error) {
      this.setToken(null);
      return null;
    }
  }

  async resetPassword(identifier, newPassword) {
    return await this.request('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ identifier, newPassword }),
    });
  }

  // Students API
  async getStudents() {
    return this.request('/api/students');
  }

  async createStudent(data) {
    return this.request('/api/students', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateStudent(id, data) {
    return this.request(`/api/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteStudent(id) {
    return this.request(`/api/students/${id}`, {
      method: 'DELETE',
    });
  }

  // Sessions API
  async getSessions(month = null) {
    const endpoint = month ? `/api/sessions?month=${month}` : '/api/sessions';
    return this.request(endpoint);
  }

  async createSession(data) {
    return this.request('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateSession(id, data) {
    return this.request(`/api/sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSession(id) {
    return this.request(`/api/sessions/${id}`, {
      method: 'DELETE',
    });
  }

  // Schedules API
  async getSchedules() {
    return this.request('/api/schedules');
  }

  async createSchedule(data) {
    return this.request('/api/schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateSchedule(id, data) {
    return this.request(`/api/schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSchedule(id) {
    return this.request(`/api/schedules/${id}`, {
      method: 'DELETE',
    });
  }

  // Admin API
  async getAllUsers() {
    return this.request('/api/admin/users');
  }

  async updateUser(userId, data) {
    return this.request(`/api/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(userId) {
    return this.request(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
  }
}

export const apiService = new ApiService();

