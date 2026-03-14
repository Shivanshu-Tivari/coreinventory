import axios from 'axios';
import { auth } from '../firebase';

const baseURL = import.meta.env.VITE_API_URL || '';

const api = axios.create({ baseURL });

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function getDashboard() {
  const { data } = await api.get('/api/dashboard');
  return data;
}

export async function getProducts() {
  const { data } = await api.get('/api/products');
  return data;
}

export async function getProductById(id) {
  const { data } = await api.get(`/api/products/${id}`);
  return data;
}

export async function createProduct(data) {
  const { data: res } = await api.post('/api/products', data);
  return res;
}

export async function updateProduct(id, data) {
  const { data: res } = await api.put(`/api/products/${id}`, data);
  return res;
}

export async function deleteProduct(id) {
  await api.delete(`/api/products/${id}`);
}

export async function getCategories() {
  const { data } = await api.get('/api/categories');
  return data;
}

export async function createCategory(data) {
  const { data: res } = await api.post('/api/categories', data);
  return res;
}

export async function getWarehouses() {
  const { data } = await api.get('/api/warehouses');
  return data;
}

export async function createWarehouse(data) {
  const { data: res } = await api.post('/api/warehouses', data);
  return res;
}

export async function addLocation(warehouseId, data) {
  const { data: res } = await api.post(`/api/warehouses/${warehouseId}/locations`, data);
  return res;
}

export async function deleteLocation(id) {
  await api.delete(`/api/locations/${id}`);
}

export async function getStock() {
  const { data } = await api.get('/api/stock');
  return data;
}

export async function getLowStock() {
  const { data } = await api.get('/api/stock/low');
  return data;
}

export async function getReceipts() {
  const { data } = await api.get('/api/receipts');
  return data;
}

export async function getReceiptById(id) {
  const { data } = await api.get(`/api/receipts/${id}`);
  return data;
}

export async function createReceipt(data) {
  const { data: res } = await api.post('/api/receipts', data);
  return res;
}

export async function updateReceipt(id, data) {
  const { data: res } = await api.put(`/api/receipts/${id}`, data);
  return res;
}

export async function validateReceipt(id) {
  const { data } = await api.post(`/api/receipts/${id}/validate`);
  return data;
}

export async function getDeliveries() {
  const { data } = await api.get('/api/deliveries');
  return data;
}

export async function getDeliveryById(id) {
  const { data } = await api.get(`/api/deliveries/${id}`);
  return data;
}

export async function createDelivery(data) {
  const { data: res } = await api.post('/api/deliveries', data);
  return res;
}

export async function updateDelivery(id, data) {
  const { data: res } = await api.put(`/api/deliveries/${id}`, data);
  return res;
}

export async function validateDelivery(id) {
  const { data } = await api.post(`/api/deliveries/${id}/validate`);
  return data;
}

export async function getTransfers() {
  const { data } = await api.get('/api/transfers');
  return data;
}

export async function getTransferById(id) {
  const { data } = await api.get(`/api/transfers/${id}`);
  return data;
}

export async function createTransfer(data) {
  const { data: res } = await api.post('/api/transfers', data);
  return res;
}

export async function updateTransfer(id, data) {
  const { data: res } = await api.put(`/api/transfers/${id}`, data);
  return res;
}

export async function validateTransfer(id) {
  const { data } = await api.post(`/api/transfers/${id}/validate`);
  return data;
}

export async function getAdjustments() {
  const { data } = await api.get('/api/adjustments');
  return data;
}

export async function getAdjustmentById(id) {
  const { data } = await api.get(`/api/adjustments/${id}`);
  return data;
}

export async function createAdjustment(data) {
  const { data: res } = await api.post('/api/adjustments', data);
  return res;
}

export async function applyAdjustment(id) {
  const { data } = await api.post(`/api/adjustments/${id}/apply`);
  return data;
}

export async function getHistory(params = {}) {
  const { data } = await api.get('/api/history', { params });
  return data;
}

export function exportHistoryUrl(params = {}) {
  const q = new URLSearchParams(params).toString();
  return `${baseURL}/api/history/export${q ? '?' + q : ''}`;
}

export async function exportHistory(params = {}) {
  const user = auth.currentUser;
  const token = user ? await user.getIdToken() : '';
  const q = new URLSearchParams(params).toString();
  const url = `${baseURL}/api/history/export${q ? '?' + q : ''}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'move-history.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function saveUser(data) {
  const { data: res } = await api.post('/api/users', data);
  return res;
}

export async function getMe() {
  const { data } = await api.get('/api/users/me');
  return data;
}
