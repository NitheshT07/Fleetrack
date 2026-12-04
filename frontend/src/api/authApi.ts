import apiClient from './apiClient';

export const authApi = {
  // Login
  login: async (email: string, password: string) => {
    const response = await apiClient.post('/api/auth/login', { email, password });
    return response.data;
  },

  // Register
  register: async (data: { name: string; email: string; password: string }) => {
    const response = await apiClient.post('/api/auth/register', data);
    return response.data;
  },

  // Forgot Password - Send reset email with OTP
  forgotPassword: async (email: string) => {
    const response = await apiClient.post('/api/auth/forgot-password', { email });
    return response.data;
  },

  // Reset Password using token (from reset link)
  resetPasswordWithToken: async (token: string, password: string) => {
    const response = await apiClient.post('/api/auth/reset-password', { 
      token, 
      password 
    });
    return response.data;
  },

  // Reset Password using OTP
  resetPasswordWithOtp: async (otp: string, email: string, password: string) => {
    const response = await apiClient.post('/api/auth/reset-password', { 
      otp,
      email,
      password 
    });
    return response.data;
  },

  // Verify OTP (optional - just for checking if OTP is valid)
  verifyOtp: async (otp: string, email: string) => {
    const response = await apiClient.post('/api/auth/verify-otp', { 
      otp,
      email
    });
    return response.data;
  },

  // Logout (if needed)
  logout: async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('fleettrack_token');
    localStorage.removeItem('fleettrack_user');
    return Promise.resolve();
  },
};

