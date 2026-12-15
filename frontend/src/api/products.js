import { api } from './client.js';

export const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null && v !== false) p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const productsApi = {
  list: (filters) => api(`/products${qs(filters)}`).then((d) => d.products),
  get: (id) => api(`/products/${id}`).then((d) => d.product),
  create: (body) => api('/products', { method: 'POST', body }).then((d) => d.product),
  update: (id, body) => api(`/products/${id}`, { method: 'PUT', body }).then((d) => d.product),
  remove: (id) => api(`/products/${id}`, { method: 'DELETE' }),
};
