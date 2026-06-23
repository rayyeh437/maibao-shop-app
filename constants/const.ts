export const COOKIE_NAME = "app_session_id";
export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = "Please login (10001)";
export const NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

// 社群媒體連結
export const SOCIAL_MEDIA_LINKS = {
  instagram: "https://www.instagram.com/simengco?igsh=cmFmbm83cnoyd2lo",
  facebook: "https://www.facebook.com/profile.php?id=61590990701683",
  threads: "https://www.threads.com/@simengco?igshid=NTc4MTIwNjQ2YQ==",
} as const;
