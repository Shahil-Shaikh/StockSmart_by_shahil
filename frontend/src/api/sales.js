import { api } from './client.js';
import { qs } from './products.js';

// from / to are IST calendar dates: "YYYY-MM-DD"
export const salesApi = {
  list: (range) => api(`/sales${qs(range)}`),
};
