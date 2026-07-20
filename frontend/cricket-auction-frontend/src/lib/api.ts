import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});


// Auction APIs
export const auctionApi = {
  getAll: () => api.get('/auctions'),
  getById: (id: string) => api.get(`/auctions/${id}`),
  create: (data: any) => api.post('/auctions', data),
  update: (id: string, data: any) => api.put(`/auctions/${id}`, data),
  delete: (id: string) => api.delete(`/auctions/${id}`),
  getDashboard: () => api.get('/auctions/dashboard'),
  start: (id: string) => api.post(`/auctions/${id}/start`),
  end: (id: string) => api.post(`/auctions/${id}/end`),
  addBidRule: (id: string, rule: any) => api.post(`/auctions/${id}/bid-rules`, rule),
  deleteBidRule: (id: string, ruleId: string) => api.delete(`/auctions/${id}/bid-rules/${ruleId}`),

};

// Player APIs
export const playerApi = {
  getByAuction: (auctionId: string) => api.get(`/players/auction/${auctionId}`),
  getById: (id: string) => api.get(`/players/${id}`),
  create: (data: any) => api.post('/players', data),
  update: (id: string, data: any) => api.put(`/players/${id}`, data),
  delete: (id: string) => api.delete(`/players/${id}`),
  // Add these methods to playerApi
  undoSale: (id: string) => api.post(`/players/${id}/undo-sale`),
  resetToPending: (id: string) => api.post(`/players/${id}/reset-to-pending`),
  bulkImport: (auctionId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/players/auction/${auctionId}/bulk-import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getPending: (auctionId: string) => api.get(`/players/auction/${auctionId}/pending`),
  getUnsold: (auctionId: string) => api.get(`/players/auction/${auctionId}/unsold`),
  getSummary: (auctionId: string) => api.get(`/players/auction/${auctionId}/summary`),
  sell: (id: string, teamId: string, price: number) => api.post(`/players/${id}/sell`, { teamId, price }),
  unsold: (id: string) => api.post(`/players/${id}/unsold`),
  resetUnsold: (auctionId: string) => api.post(`/players/auction/${auctionId}/reset-unsold`),
  exportExcel: (auctionId: string) => api.get(`/players/auction/${auctionId}/export`, { responseType: 'blob' }),
};

// Team APIs
export const teamApi = {
  getByAuction: (auctionId: string) => api.get(`/teams/auction/${auctionId}`),
  getById: (id: string) => api.get(`/teams/${id}`),
  create: (data: any) => api.post('/teams', data),
  update: (id: string, data: any) => api.put(`/teams/${id}`, data),
  delete: (id: string) => api.delete(`/teams/${id}`),
  getWithPlayers: (id: string) => api.get(`/teams/${id}/players`),
  exportExcel: (id: string) => api.get(`/teams/${id}/export`, { responseType: 'blob' }),
};

export const registrationApi = {
  // Create a new registration form for an auction
  createForm: (auctionId: string, data: { description?: string }) =>
    axios.post(`${API_BASE_URL}/auctions/${auctionId}/registration-form`, data),

  // Get registration form details
  getForm: (auctionId: string) =>
    axios.get(`${API_BASE_URL}/auctions/${auctionId}/registration-form`),

  // Sync form responses (fetch new registrations)
  syncResponses: (auctionId: string) =>
    axios.post(`${API_BASE_URL}/auctions/${auctionId}/registration-form/sync`),

  // Close registration
  closeForm: (auctionId: string) =>
    axios.patch(`${API_BASE_URL}/auctions/${auctionId}/registration-form/close`),

  // Open registration
  openForm: (auctionId: string) =>
    axios.patch(`${API_BASE_URL}/auctions/${auctionId}/registration-form/open`),

  // Delete registration form
  deleteForm: (auctionId: string) =>
    axios.delete(`${API_BASE_URL}/auctions/${auctionId}/registration-form`),
};

// Google OAuth API (for initial setup only)
export const googleAuthApi = {
  // Get OAuth URL for authorization
  getAuthUrl: () => axios.get(`${API_BASE_URL}/google/auth-url`),

  // This is handled by the server redirect
};

export default api;
