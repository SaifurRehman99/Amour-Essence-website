// Secure Administration Authentication & Recovery Engine for Amour Essence

export interface AdminUser {
  email: string;
  recoveryEmail: string;
  role: 'super_admin';
  lastLogin?: string;
  lastPasswordChange?: string;
}

const STORAGE_KEYS = {
  CREDENTIALS: 'ae_admin_credentials_v1',
  SESSION: 'ae_admin_session_token_v1',
  RECOVERY: 'ae_admin_recovery_request_v1',
  AUDIT: 'ae_admin_audit_logs_v1'
};

// Default authorized owner configuration
const DEFAULT_ADMIN = {
  email: 'admin@amouressence.com',
  recoveryEmail: 'admin@amouressence.com',
  role: 'super_admin' as const,
  lastPasswordChange: new Date().toISOString()
};

export function getStoredAdminConfig() {
  if (typeof window === 'undefined') return DEFAULT_ADMIN;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CREDENTIALS);
    if (raw && raw.includes('passwordHash')) localStorage.removeItem(STORAGE_KEYS.CREDENTIALS);
    if (!raw || raw.includes('passwordHash')) {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(DEFAULT_ADMIN));
      return DEFAULT_ADMIN;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_ADMIN;
  }
}

export function saveAdminConfig(config: typeof DEFAULT_ADMIN) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(config));
}

export function logSecurityEvent(event: string, details?: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT);
    const logs = raw ? JSON.parse(raw) : [];
    logs.unshift({
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
      event,
      details: details || ''
    });
    localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(logs.slice(0, 50)));
  } catch (e) {
    console.error('Audit log failure', e);
  }
}

export function getAuditLogs() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getAdminAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = 
    sessionStorage.getItem("ae_admin_server_token") ||
    localStorage.getItem("ae_admin_server_token");
  
  if (!token) return {};
  return {
    'x-admin-token': token,
    'Authorization': `Bearer ${token}`
  };
}

// Session Validation
export function getAdminSession(): { valid: boolean; user?: AdminUser } {
  if (typeof window === 'undefined') return { valid: false };
  try {
    const tokenStr = sessionStorage.getItem(STORAGE_KEYS.SESSION);
    const serverToken = sessionStorage.getItem("ae_admin_server_token");
    if (!tokenStr && !serverToken) return { valid: false };

    const token = tokenStr ? JSON.parse(tokenStr) : { createdAt: Date.now() };
    const now = Date.now();

    // Expire session after 24 hours of inactivity
    if (now - token.createdAt > 24 * 60 * 60 * 1000) {
      sessionStorage.removeItem(STORAGE_KEYS.SESSION);
      sessionStorage.removeItem("ae_admin_server_token");
      return { valid: false };
    }

    const admin = getStoredAdminConfig();
    return {
      valid: true,
      user: {
        email: admin.email,
        recoveryEmail: admin.recoveryEmail,
        role: 'super_admin',
        lastLogin: token.lastLogin,
        lastPasswordChange: admin.lastPasswordChange
      }
    };
  } catch {
    return { valid: false };
  }
}

// Asynchronous Server-side Admin Login
export async function loginAdminAsync(emailInput: string, passwordInput: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailInput, password: passwordInput })
    });
    const data = await res.json();
    if (res.ok && data.success && data.token) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("ae_admin_server_token", data.token);
        const sessionToken = {
          sessionId: data.token,
          email: data.user?.email || emailInput,
          createdAt: Date.now(),
          lastLogin: new Date().toISOString()
        };
        sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sessionToken));
        document.cookie = `ae_admin_session=active; path=/; max-age=86400; SameSite=Strict`;
        window.dispatchEvent(new Event('admin-session-change'));
      }
      logSecurityEvent('SUCCESSFUL_SERVER_LOGIN', `Admin signed in: ${emailInput}`);
      return { success: true };
    }
    logSecurityEvent('FAILED_SERVER_LOGIN', `Attempted: ${emailInput}`);
    return { success: false, error: data.error || "Authentication failed. Access Denied." };
  } catch (err: any) {
    console.error("Auth server error:", err);
    return { success: false, error: "Network error during authentication." };
  }
}

// Logout
export function logoutAdmin() {
  if (typeof window === 'undefined') return;
  const token = sessionStorage.getItem("ae_admin_server_token");
  if (token) {
    fetch("/api/admin/logout", {
      method: "POST",
      headers: { "x-admin-token": token }
    }).catch(() => {});
  }
  sessionStorage.removeItem("ae_admin_server_token");
  sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  document.cookie = `ae_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  logSecurityEvent('ADMIN_LOGOUT');
  window.dispatchEvent(new Event('admin-session-change'));
}

// The password lives only in the server's Secrets, so it cannot be changed from the browser.
export function updateAdminSecuritySettings(_newSettings: {
  currentEmail?: string;
  email?: string;
  recoveryEmail?: string;
  newPassword?: string;
  currentPassword?: string;
}): { success: boolean; error?: string } {
  return { success: false, error: 'To change the admin email or password, edit ADMIN_EMAIL or ADMIN_PASSWORD in the Secrets panel.' };
}
