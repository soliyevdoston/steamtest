export const getStoredRole = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('role');
};

export const getStoredUser = () => {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
};

export const saveSession = (data) => {
  if (typeof window === 'undefined') return;
  if (data.accessToken) localStorage.setItem('accessToken', data.accessToken);
  if (data.role) localStorage.setItem('role', data.role);
  localStorage.setItem('user', JSON.stringify(data));
};

export const clearSession = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('role');
  localStorage.removeItem('user');
};

export const isLoggedIn = () => {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem('accessToken') && localStorage.getItem('role'));
};
