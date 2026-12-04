import apiClient from './apiClient';

export const dashboardApi = {
  // Get dashboard statistics
  getStats: async () => {
    const response = await apiClient.get('/api/dashboard');
    return response.data;
  },

  askAssistant: async (question: string) => {
    const response = await apiClient.post('/api/dashboard/ask', { question });
    return response.data;
  },
};

