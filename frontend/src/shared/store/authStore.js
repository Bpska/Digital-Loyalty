import { create } from "zustand";
import { api } from "@/lib/api";
import { getAuthAccessToken, setAuthAccessToken } from "@/core/api/httpClient";
import { createSecureId } from "@/shared/utils/secureId";
import { authApi } from "@/modules/auth/api/authApi";

const getErrorMessage = (err, defaultMessage) => {
  const status = err?.status || err?.statusCode || err?.response?.status;

  if (!status && (err?.code === "ERR_NETWORK" || err?.message === "Network Error")) {
    return "Cannot reach the HeyLane server. Confirm the API, PostgreSQL, and Redis services are running, then try again.";
  }
  
  if (status === 401 || (typeof err?.message === "string" && err.message.includes("401"))) {
    return "Incorrect email/phone or password. Please try again.";
  }

  // NestJS global exception filter envelope: { error: { code, message } }
  const backendMsg = 
    err?.error?.message || 
    err?.response?.data?.error?.message || 
    err?.response?.data?.message || 
    (typeof err?.message === "string" && !err.message.includes("status code") ? err.message : null);

  if (backendMsg && typeof backendMsg === "string") {
    if (backendMsg.toLowerCase().includes("already registered") || backendMsg.toLowerCase().includes("conflict")) {
      return "This email or phone number is already registered. Please sign in or use a different email/phone.";
    }
    return backendMsg;
  }

  if (status === 409) {
    return "This email or phone number is already registered. Please sign in or use a different email/phone.";
  }

  if (Array.isArray(err?.errors) && err.errors.length > 0) {
    return err.errors.join(", ");
  }
  if (Array.isArray(err?.error?.details) && err.error.details.length > 0) {
    return err.error.details.join(", ");
  }
  if (Array.isArray(err?.response?.data?.error?.details) && err.response.data.error.details.length > 0) {
    return err.response.data.error.details.join(", ");
  }

  return defaultMessage;
};

const getDeviceId = () => {
  if (typeof window === "undefined") return "web-client";
  let deviceId = localStorage.getItem("deviceId");
  if (!deviceId) {
    deviceId = createSecureId();
    localStorage.setItem("deviceId", deviceId);
  }
  return deviceId;
};

const normalizeRawPhone = (phone) => {
  const raw = String(phone || "").trim();
  if (!raw) return "";
  const stripped = raw.replace(/\s+/g, "");
  const digits = raw.replace(/\D/g, "");
  if (!raw.startsWith("+") && digits.length === 10) {
    return `+91${digits}`;
  }
  return stripped.slice(0, 20);
};

const normalizeNestUser = (user) => {
  if (!user) return null;
  const isSuperAdmin = user.platformRole === "SUPER_ADMIN" || user.role === "SUPER_ADMIN";
  const firstMembership = Array.isArray(user.memberships) && user.memberships.length > 0 ? user.memberships[0] : null;
  const business = user.business || firstMembership?.business || null;
  const hasBusiness = !!(business?.id || user.businessId || user.membershipRole || firstMembership?.role);
  const membershipRole = business?.role || user.membershipRole || firstMembership?.role || (hasBusiness ? "OWNER" : null);

  const rawCat =
    business?.category ||
    firstMembership?.business?.category ||
    user.businessCategory ||
    user.category ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
    'CAFE';

  const businessCategory = String(rawCat).trim().toUpperCase();

  if (typeof window !== "undefined") {
    if (localStorage.getItem("klyro_business_category") !== businessCategory) {
      localStorage.setItem("klyro_business_category", businessCategory);
    }
  }

  const normalizedBusiness = business
    ? {
        id: business.id,
        businessCode: business.businessCode || firstMembership?.business?.businessCode || null,
        name: business.name || 'My Store',
        role: membershipRole || "OWNER",
        category: businessCategory,
      }
    : null;

  const businesses =
    Array.isArray(user.businesses) && user.businesses.length > 0
      ? user.businesses.map((b) => ({
          id: b.id,
          businessCode: b.businessCode || null,
          name: b.name || 'My Store',
          role: b.role || 'OWNER',
          category: String(b.category || 'CAFE').trim().toUpperCase(),
        }))
      : Array.isArray(user.memberships) && user.memberships.length > 0
        ? user.memberships
            .filter((m) => m?.business?.id)
            .map((m) => ({
              id: m.business.id,
              businessCode: m.business.businessCode || null,
              name: m.business.name || 'My Store',
              role: m.role || 'OWNER',
              category: String(m.business.category || 'CAFE').trim().toUpperCase(),
            }))
        : normalizedBusiness
          ? [normalizedBusiness]
          : [];

  return {
    ...user,
    role: isSuperAdmin
      ? "SUPER_ADMIN"
      : hasBusiness
        ? "BUSINESS_ADMIN"
        : "CUSTOMER",
    businessId: business?.id || user.businessId || null,
    business: normalizedBusiness,
    businesses,
    businessCategory,
    membershipRole: membershipRole || (isSuperAdmin ? "SUPER_ADMIN" : "CUSTOMER"),
  };
};
































export const useAuthStore = create((set, get) => {
  // Restore persisted session from storage so the user doesn't hit a blank screen on refresh
  let initialToken = null;
  let initialUser = null;

  if (typeof window !== "undefined") {
    initialToken = getAuthAccessToken();
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        initialUser = JSON.parse(stored);
      }
    } catch (_) {}
  }

  return {
    user: initialUser,
    accessToken: initialToken,
    loading: false,
    initialized: true,
    error: null,
    otpSent: false,
    phoneForOtp: null,

    fetchCurrentUser: async () => {
      const token = get().accessToken || (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
      if (!token) {
        set({ initialized: true });
        return null;
      }
      try {
        const response = await api.get("/auth/me");
        const userData = response.user || response.data?.user || response.data || response;
        if (userData && userData.id) {
          const user = normalizeNestUser(userData);
          const serializedUser = JSON.stringify(user);
          const userChanged = serializedUser !== JSON.stringify(get().user);
          if (typeof window !== "undefined") {
            if (localStorage.getItem("user") !== serializedUser) localStorage.setItem("user", serializedUser);
          }
          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            if (user.businessCategory && useMockSessionStore.getState().businessCategory !== user.businessCategory) {
              useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
            }
          } catch (_) {}
          const currentToken = getAuthAccessToken() || token;
          setAuthAccessToken(currentToken);
          set({ ...(userChanged ? { user } : {}), accessToken: currentToken, initialized: true });
          return user;
        }
      } catch (err) {
        console.warn("Could not refresh current user session:", err);
        if (err?.response?.status === 401 || err?.status === 401 || err?.statusCode === 401) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("user");
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
          }
          setAuthAccessToken(null);
          set({ user: null, accessToken: null, initialized: true });
        }
      }
      return null;
    },

    setAuth: (user, accessToken, refreshToken) => {
      if (typeof window !== "undefined") {
        if (user) localStorage.setItem("user", JSON.stringify(user));
        else localStorage.removeItem("user");

        if (accessToken) localStorage.setItem("accessToken", accessToken);
        else localStorage.removeItem("accessToken");

        if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
      }
      setAuthAccessToken(accessToken);
      set({ user, accessToken, initialized: true });
    },

    sendOtp: async (phone) => {
      set({ loading: true, error: null });
      try {
        const normalizedPhone = normalizeRawPhone(phone);
        const response = await api.post("/auth/otp/send", { phone: normalizedPhone });
        set({ otpSent: true, phoneForOtp: normalizedPhone, loading: false, error: null });
        return { ok: true, phone: response?.phone || normalizedPhone };
      } catch (err) {
        const status = err?.status || err?.statusCode || err?.response?.status;
        const code = err?.error?.code || err?.response?.data?.error?.code;
        if (status === 404 || code === "RESOURCE_NOT_FOUND") {
          set({ loading: false, error: null });
          return { ok: false, notFound: true };
        }
        const message = getErrorMessage(err, "Something went wrong");
        set({ error: message, loading: false });
        return { ok: false, error: message };
      }
    },

    verifyOtp: async (phone, otp) => {
      set({ loading: true, error: null });
      try {
        const otpStr = String(otp || "").trim();
        if (otpStr.length < 6) {
          throw new Error("Please enter all 6 digits of the OTP code");
        }

        const normalizedPhone = normalizeRawPhone(phone);
        const response = await api.post("/auth/otp/verify", {
          phone: normalizedPhone,
          otp: otpStr,
          deviceId: getDeviceId(),
          platform: "WEB",
        });
        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;
        if (!userData || !tokens?.accessToken) throw new Error("OTP verification did not return an authenticated session");
        const user = normalizeNestUser(userData);
        const accessToken = tokens.accessToken;

        setAuthAccessToken(accessToken);
        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(user));
          localStorage.setItem("accessToken", accessToken);
          if (tokens.refreshToken) {
            localStorage.setItem("refreshToken", tokens.refreshToken);
          }
        }

        try {
          const { useMockSessionStore } = await import("./mockSessionStore");
          useMockSessionStore.getState().setRole(user.staffPanel ? "STAFF" : (user.membershipRole || "OWNER"));
          if (user.businessCategory) {
            useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
          }
        } catch (_) {}

        set({ user, accessToken, otpSent: false, phoneForOtp: null, loading: false, error: null, initialized: true });
        return true;
      } catch (err) {
        const status = err?.status || err?.statusCode || err?.response?.status;
        const backendMsg =
          err?.error?.message ||
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          (status === 401 ? "That code doesn't match. Check the WhatsApp message and try again." : null);
        set({ error: backendMsg || getErrorMessage(err, "Invalid OTP code"), loading: false });
        return false;
      }
    },

    loginWithPassword: async (email, password) => {
      set({ loading: true, error: null });
      try {
        const response = await api.post("/auth/login", {
          email: email.trim().toLowerCase(),
          password,
          deviceId: getDeviceId(),
          platform: "WEB",
        });

        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;

        if (userData && tokens?.accessToken) {
          const user = normalizeNestUser(userData);
          const accessToken = tokens.accessToken;

          setAuthAccessToken(accessToken);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            setAuthAccessToken(accessToken);
            localStorage.setItem("accessToken", accessToken);
            if (tokens.refreshToken) {
              localStorage.setItem("refreshToken", tokens.refreshToken);
            }
          }

          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole(user.staffPanel ? "STAFF" : (user.membershipRole || "OWNER"));
            if (user.businessCategory) {
              useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
            }
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null, initialized: true });
          return true;
        }

        if (response.success && response.data) {
          if (response.data.requiresVerification) {
            set({ loading: false });
            return {
              requiresVerification: true,
              userId: response.data.userId,
              email: response.data.email,
            };
          }
          const user = normalizeNestUser(response.data.user || response.data);
          const accessToken = response.data.accessToken || tokens?.accessToken;
          
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            if (accessToken) localStorage.setItem("accessToken", accessToken);
          }
          
          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole(user.staffPanel ? "STAFF" : (user.membershipRole || "OWNER"));
            if (user.businessCategory) {
              useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
            }
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null, initialized: true });
          return true;
        }
        throw new Error(response.message || "Login failed");
      } catch (err) {
        const apiError = err?.response?.data?.error || err?.error || err?.details;
        if (apiError?.code === 'AUTH_EMAIL_VERIFICATION_REQUIRED' && apiError.details?.challengeId) {
          set({ loading: false });
          return { requiresVerification: true, ...apiError.details };
        }
        const errMsg = getErrorMessage(err, "Invalid email or password");
        set({ error: errMsg, loading: false });
        return false;
      }
    },

    verifyEmailSignIn: async (challengeId, code) => {
      const result = await authApi.verifyEmailSignIn(challengeId, code);
      const { user: rawUser, tokens } = result.data ?? result;
      if (!rawUser || !tokens?.accessToken) throw new Error('Could not sign in. Try again.');
      const user = normalizeNestUser(rawUser);
      get().setAuth(user, tokens.accessToken, tokens.refreshToken);
      const { useMockSessionStore } = await import('./mockSessionStore');
      useMockSessionStore.getState().setRole(user.staffPanel ? 'STAFF' : (user.membershipRole || 'OWNER'));
      if (user.businessCategory) useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
      return user;
    },

    registerCustomer: async (name, email, phone, password) => {
      set({ loading: true, error: null });
      try {
        let formattedPhone = phone ? String(phone).replace(/\s+/g, "") : "";
        if (!formattedPhone.startsWith("+")) {
          const digits = formattedPhone.replace(/\D/g, "");
          formattedPhone = digits.length === 10 ? `+91${digits}` : `+${digits}`;
        }

        const response = await api.post("/auth/register/customer", {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: formattedPhone,
          password,
          deviceId: getDeviceId(),
          platform: "WEB",
        });

        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;

        if (userData) {
          const user = normalizeNestUser(userData);
          const accessToken = tokens?.accessToken;
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            if (accessToken) localStorage.setItem("accessToken", accessToken);
          }
          set({ user, accessToken, loading: false, error: null, initialized: true });
          return {
            requiresVerification: true,
            userId: user.id,
            email: user.email,
          };
        }
        throw new Error(response.message || "Registration failed");
      } catch (err) {
        set({ error: getErrorMessage(err, "Failed to register account"), loading: false });
        return false;
      }
    },

    registerBusiness: async (name, email, phone, password, businessName, address, category, bookingUrl, referralCode, options = {}) => {
      set({ loading: true, error: null });
      try {
        const formattedPhone = normalizeRawPhone(phone);

        const payload = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: formattedPhone,
          password,
          businessName: businessName.trim(),
          address: address?.trim() || undefined,
          category: (category && category.trim()) || "retail",
          deviceId: getDeviceId(),
          platform: "WEB",
          ...(options?.emailChallengeId ? { emailChallengeId: options.emailChallengeId, emailCode: options.emailCode } : {}),
          ...(options?.planId ? { planId: options.planId } : {}),
          ...(options?.planCode ? { planCode: options.planCode } : {}),
          ...(options?.gstin ? { gstin: options.gstin } : {}),
          ...(Number.isFinite(options?.latitude) && Number.isFinite(options?.longitude) ? { latitude: options.latitude, longitude: options.longitude } : {}),
          ...(options?.city ? { city: options.city } : {}),
          ...(options?.state ? { state: options.state } : {}),
          ...(options?.postalCode ? { postalCode: String(options.postalCode).slice(0, 12) } : {}),
        };

        const response = await api.post("/auth/register/business", payload);
        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;
        const registrationInvoice =
          response.registrationInvoice || response.data?.registrationInvoice || null;

        if (userData) {
          const user = normalizeNestUser(userData);
          const accessToken = tokens?.accessToken;

          if (options?.deferStoreCommit) {
            set({ loading: false, error: null, initialized: true });
            return {
              ok: true,
              user,
              accessToken,
              refreshToken: tokens?.refreshToken || null,
              registrationInvoice,
            };
          }

          setAuthAccessToken(accessToken);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            if (accessToken) localStorage.setItem("accessToken", accessToken);
            if (tokens?.refreshToken) localStorage.setItem("refreshToken", tokens.refreshToken);
          }

          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole(user.staffPanel ? "STAFF" : (user.membershipRole || "OWNER"));
            if (user.businessCategory) {
              useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
            }
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null, initialized: true });
          // The API already returned an authoritative authenticated session.
          return true;
        }

        throw new Error(response.message || "Failed to register business");
      } catch (err) {
        set({ error: getErrorMessage(err, "Failed to register business"), loading: false });
        return false;
      }
    },

    sendEmailOtp: async (userId) => {
      set({ loading: true, error: null });
      try {
        await api.post("/auth/send-email-otp", { userId });
        set({ loading: false });
        return true;
      } catch (err) {
        set({ error: getErrorMessage(err, "Could not send verification code"), loading: false });
        return false;
      }
    },

    resendEmailOtp: async (userId) => {
      set({ loading: true, error: null });
      try {
        await api.post("/auth/resend-email-otp", { userId });
        set({ loading: false });
        return true;
      } catch (err) {
        set({ error: getErrorMessage(err, "Could not resend verification code"), loading: false });
        return false;
      }
    },

    verifyEmailOtp: async (userId, otp) => {
      set({ loading: true, error: null });
      try {
        const otpStr = String(otp || "").trim();
        if (otpStr.length < 6) {
          throw new Error("Please enter all 6 digits of the verification code");
        }

        const response = await api.post("/auth/verify-email-otp", { userId, otp: otpStr });
        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;
        if (!userData) throw new Error("Email verification did not return a user");
        const verifiedUser = normalizeNestUser(userData);
        const accessToken = tokens?.accessToken;

        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(verifiedUser));
          if (accessToken) localStorage.setItem("accessToken", accessToken);
        }

        try {
          const { useMockSessionStore } = await import("./mockSessionStore");
          useMockSessionStore.getState().setRole(user.staffPanel ? "STAFF" : (user.membershipRole || "OWNER"));
        } catch (_) {}

        set({ user: verifiedUser, accessToken, loading: false, error: null });
        return true;
      } catch (err) {
        set({ error: getErrorMessage(err, "Verification failed"), loading: false });
        return false;
      }
    },

    sendForgotPasswordOtp: async (email) => {
      set({ loading: true, error: null });
      try {
        const response = await api.post("/auth/forgot-password", { email });
        // The reset step must send this token back with the emailed code.
        set({ loading: false, passwordResetToken: response?.data?.resetToken || response?.resetToken || null });
        // The API wrapper unpacks response.data. If response has success or is a truthy wrapper:
        return response && (response.success || response.sent || response.data?.sent);
      } catch (err) {
        set({ error: getErrorMessage(err, "Failed to request password reset"), loading: false });
        return false;
      }
    },

    resetPassword: async (email, otp, newPassword) => {
      set({ loading: true, error: null });
      try {
        const resetToken = useAuthStore.getState().passwordResetToken;
        const response = await api.post("/auth/reset-password", { resetToken, otp, newPassword });
        set({ loading: false });
        return response && (response.success || response.data?.success || response.message?.includes("success") || response);
      } catch (err) {
        set({ error: getErrorMessage(err, "Failed to reset password"), loading: false });
        return false;
      }
    },

    loginWithGoogle: async (idToken, phone) => {
      set({ loading: true, error: null });
      try {
        const response = await api.post("/auth/google", { idToken, phone });
        if (response.success && response.data) {
          if (response.data.newUser) {
            set({ loading: false });
            return {
              newUser: true,
              email: response.data.email,
              name: response.data.name,
            };
          }

          const { user, accessToken } = response.data;
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            setAuthAccessToken(accessToken);
            localStorage.setItem("accessToken", accessToken);
          }
          set({ user, accessToken, loading: false });
          return true;
        }
        throw new Error(response.message || "Google login failed");
      } catch (err) {
        set({ error: getErrorMessage(err, "Failed to authenticate with Google"), loading: false });
        return false;
      }
    },

    switchBusiness: async (businessId) => {
      if (!businessId) {
        return { ok: false, error: "Target business account is missing" };
      }
      set({ loading: true, error: null });
      try {
        const response = await api.post("/auth/switch-business", { businessId });
        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;
        if (!userData || !tokens?.accessToken) {
          throw new Error("Could not switch business account");
        }

        const user = normalizeNestUser(userData);
        const accessToken = tokens.accessToken;

        setAuthAccessToken(accessToken);
        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(user));
          localStorage.setItem("accessToken", accessToken);
          if (tokens.refreshToken) {
            localStorage.setItem("refreshToken", tokens.refreshToken);
          }
          localStorage.removeItem("heylane_active_staff_panel");
        }

        set({ user, accessToken, loading: false, error: null, initialized: true });

        try {
          const { useMockSessionStore } = await import("./mockSessionStore");
          useMockSessionStore.setState({ branches: [], activeBranchId: null });
          useMockSessionStore.getState().setRole(user.staffPanel ? "STAFF" : (user.membershipRole || "OWNER"));
          if (user.businessCategory) {
            useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
          }
          await useMockSessionStore.getState().loadBranches(true);
        } catch (_) {}

        let route = "/restaurant/dashboard";
        try {
          const { getCategoryLandingRoute } = await import("@/config/sidebarConfig");
          route = getCategoryLandingRoute(user.businessCategory);
        } catch (_) {}

        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("heylane_tenancy_updated"));
          window.dispatchEvent(new Event("heylane_business_updated"));
          window.dispatchEvent(new Event("heylane_staff_panel_changed"));
        }

        return { ok: true, user, category: user.businessCategory, route };
      } catch (err) {
        const msg = getErrorMessage(err, "Failed to switch account");
        set({ error: msg, loading: false });
        return { ok: false, error: msg };
      }
    },

    logout: async () => {
      set({ loading: true });
      try {
        await api.post("/auth/logout-everywhere");
      } catch (err) {
        console.error("Logout API call failed", err);
      } finally {
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem("accessToken");
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('heylane_active_staff_panel');
        }
        setAuthAccessToken(null);
        set({ user: null, accessToken: null, otpSent: false, phoneForOtp: null, loading: false });
      }
    },

    checkSession: async () => {
      const wasInitialized = get().initialized;
      if (!wasInitialized) {
        set({ user: null, loading: true, initialized: false });
      } else {
        set({ loading: true });
      }
      try {
        const token = getAuthAccessToken();
        if (!token) {
          if (typeof window !== "undefined") localStorage.removeItem("user");
          set({ user: null, accessToken: null, loading: false, initialized: true });
          return;
        }
        const response = await api.get("/auth/me");
        const userData = response.user || response.data?.user || response.data || response;
        if (userData?.id) {
          const user = normalizeNestUser(userData);
          if (typeof window !== "undefined") {
            const serialized = JSON.stringify(user);
            if (localStorage.getItem("user") !== serialized) {
              localStorage.setItem("user", serialized);
            }
          }
          set({ user, accessToken: getAuthAccessToken(), loading: false, initialized: true });
        } else {
          throw new Error("Invalid session");
        }
      } catch (err) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('heylane_active_staff_panel');
        }
        setAuthAccessToken(null);
        set({ user: null, accessToken: null, loading: false, initialized: true });
      }
    },

    clearError: () => set({ error: null }),
  };
});

// An expired session must not leave screens looking signed in.
if (typeof window !== "undefined") {
  window.addEventListener("auth:session-expired", () => {
    localStorage.removeItem("user");
    localStorage.removeItem("heylane_active_staff_panel");
    setAuthAccessToken(null);
    useAuthStore.setState({ user: null, accessToken: null });
  });
}
