import axios from "axios";
import { IS_JWT_AUTH } from "./AuthConfig";
import {
  isIntranetStoredSession,
  setAuthHeaderCleaner,
  triggerSessionExpired,
  triggerSessionUserChanged,
} from "./SessionManager";

const PUBLIC_AUTH_PATHS = [
  "/login",
  "/register",
  "/forgotPassword",
  "/registerColaborator",
];

const isPublicAuthRequest = (rawUrl = "") => {
  const cleanUrl = String(rawUrl).split("?")[0];
  return PUBLIC_AUTH_PATHS.some(
    (path) =>
      cleanUrl === path ||
      cleanUrl.startsWith(`${path}/`) ||
      cleanUrl.endsWith(path) ||
      cleanUrl.includes(`${path}/`),
  );
};

const clientAxios = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL,
  withCredentials: true,
});

setAuthHeaderCleaner(() => {
  if (clientAxios.defaults?.headers?.common) {
    delete clientAxios.defaults.headers.common.Authorization;
  }
  delete clientAxios.defaults.headers.Authorization;
});

clientAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    const requestUrl = error?.config?.url || "";
    const skipInterceptor =
      Boolean(error?.config?._skipSessionInterceptor) ||
      Boolean(error?.config?.headers?.["X-Skip-Session-Interceptor"]) ||
      isPublicAuthRequest(requestUrl);

    if (!skipInterceptor && status === 401) {
      if (code === "INTRANET_USER_MISMATCH") {
        triggerSessionUserChanged();
        return new Promise(() => {});
      }

      if (
        code === "INTRANET_SESSION_EXPIRED" ||
        (IS_JWT_AUTH && isIntranetStoredSession())
      ) {
        const expiredMessage =
          code === "INTRANET_SESSION_EXPIRED"
            ? error?.response?.data?.message
            : undefined;
        triggerSessionExpired(expiredMessage);
        return new Promise(() => {});
      }
    }

    return Promise.reject(error);
  },
);

export default clientAxios;
