import { api } from './client.js';
import { qs } from './products.js';

export const movementsApi = {
  list: (productId, filters) => api(`/products/${productId}/movements${qs(filters)}`).then((d) => d.movements),
  create: (productId, body) => api(`/products/${productId}/movements`, { method: 'POST', body }),
};
