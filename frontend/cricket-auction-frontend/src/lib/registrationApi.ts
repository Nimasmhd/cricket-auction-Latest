// Add these to your existing api.ts file

import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Registration Form API
export const registrationApi = {
  // Create a new registration form for an auction
  createForm: (auctionId: string, data: { description?: string }) =>
    axios.post(`${API_BASE}/auctions/${auctionId}/registration-form`, data),

  // Get registration form details
  getForm: (auctionId: string) =>
    axios.get(`${API_BASE}/auctions/${auctionId}/registration-form`),

  // Sync form responses (fetch new registrations)
  syncResponses: (auctionId: string) =>
    axios.post(`${API_BASE}/auctions/${auctionId}/registration-form/sync`),

  // Close registration
  closeForm: (auctionId: string) =>
    axios.patch(`${API_BASE}/auctions/${auctionId}/registration-form/close`),

  // Delete registration form
  deleteForm: (auctionId: string) =>
    axios.delete(`${API_BASE}/auctions/${auctionId}/registration-form`),
};

// Google OAuth API (for initial setup only)
export const googleAuthApi = {
  // Get OAuth URL for authorization
  getAuthUrl: () => axios.get(`${API_BASE}/google/auth-url`),

  // This is handled by the server redirect
};
