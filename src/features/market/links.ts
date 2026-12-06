export const MARKET_PATH = "/suat-cuoi-ngay";
export const MARKET_ADMIN_PATH = `${MARKET_PATH}?muc=quan-tri`;
export const MARKET_PROFILE_PATH = `${MARKET_PATH}?muc=ho-so`;
export const MARKET_FUND_PATH = `${MARKET_PATH}?muc=quy#quy-suat-treo`;

export const MARKET_LOGIN = `/login?next=${encodeURIComponent(MARKET_PATH)}`;
export const MARKET_PROFILE_LOGIN = `/login?next=${encodeURIComponent(MARKET_PROFILE_PATH)}`;
export const MARKET_FUND_LOGIN = `/login?next=${encodeURIComponent(MARKET_FUND_PATH)}`;
