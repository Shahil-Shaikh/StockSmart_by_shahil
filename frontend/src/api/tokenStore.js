// "Remember me" -> localStorage (persists); otherwise sessionStorage (cleared when the tab closes).
export const tokenStore = {
  get: () => localStorage.getItem('ss_token') || sessionStorage.getItem('ss_token'),
  set(token, remember) {
    this.clear();
    (remember ? localStorage : sessionStorage).setItem('ss_token', token);
  },
  clear() {
    localStorage.removeItem('ss_token');
    sessionStorage.removeItem('ss_token');
  },
};
