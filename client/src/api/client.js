import axios from 'axios';

/*
 * Axios instance + token handling.
 * - The access token lives only in this module's memory (never localStorage), so an
 *   XSS script can't read it from storage and it disappears when the tab closes.
 * - The refresh token is an httpOnly cookie the browser sends to /api/auth/* for us.
 * - On a 401 we refresh once and retry the request. Concurrent 401s share one refresh.
 */

export const API_URL = import.meta.env.VITE_API_URL || '/api';
// Origin of the API server, used to build links to uploaded files ("/uploads/...")
export const API_ORIGIN = API_URL.startsWith('http') ? new URL(API_URL).origin : '';

let accessToken = null;
export const setAccessToken = (token) => {
  accessToken = token;
};

export const api = axios.create({ baseURL: API_URL, withCredentials: true });

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshPromise = null;

/** Gets a new access token using the refresh cookie. Parallel callers share one request. */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_URL}/auth/refresh`, {}, { withCredentials: true })
      .then((res) => {
        setAccessToken(res.data.data.accessToken);
        return res.data.data; // { accessToken, user }
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// AuthContext registers a callback so it can log the user out when refresh fails
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => {
  onSessionExpired = fn;
};

const NO_RETRY = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retried && !NO_RETRY.includes(original.url)) {
      original._retried = true;
      try {
        await refreshSession();
        return api(original); // the request interceptor adds the new token
      } catch {
        setAccessToken(null);
        onSessionExpired();
      }
    }
    return Promise.reject(error);
  }
);

/** Human-readable message from an API error. */
export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || (err?.message === 'Network Error' ? 'Cannot reach the server' : fallback);

/** Absolute URL for an uploaded file (local uploads are relative paths). */
export const fileUrl = (url) => (url?.startsWith('http') ? url : `${API_ORIGIN}${url}`);
