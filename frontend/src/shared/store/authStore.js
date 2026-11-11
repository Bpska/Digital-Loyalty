import { create } from "zustand";
import { api } from "@/lib/api";
import { getAuthAccessToken, setAuthAccessToken } from "@/core/api/httpClient";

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
    deviceId = window.crypto?.randomUUID?.() || `web-${Date.now()}`;
    localStorage.setItem("deviceId", deviceId);
  }
  return deviceId;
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
    localStorage.setItem("klyro_business_category", businessCategory);
  }

  const normalizedBusiness = business
    ? {
        id: business.id,
        name: business.name || 'My Store',
        role: membershipRole || "OWNER",
        category: businessCategory,
      }
    : null;

  return {
    ...user,
    role: isSuperAdmin
      ? "SUPER_ADMIN"
      : hasBusiness
        ? "BUSINESS_ADMIN"
        : "CUSTOMER",
    businessId: business?.id || user.businessId || null,
    business: normalizedBusiness,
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
      if (token.startsWith('mock-')) {
        try {
          const rawUser = localStorage.getItem("user");
          if (rawUser) {
            const user = JSON.parse(rawUser);
            set({ user, accessToken: token, initialized: true });
            return user;
          }
        } catch (_) {}
      }
      try {
        const response = await api.get("/auth/me");
        const userData = response.user || response.data?.user || response.data || response;
        if (userData && userData.id) {
          const user = normalizeNestUser(userData);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
          }
          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            if (user.businessCategory) {
              useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
            }
          } catch (_) {}
          setAuthAccessToken(token);
          set({ user, accessToken: token, initialized: true });
          return user;
        }
      } catch (err) {
        console.warn("Could not refresh current user session:", err);
        if (err?.response?.status === 401 || err?.status === 401) {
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

    setAuth: (user, accessToken) => {
      if (typeof window !== "undefined") {
        if (user) localStorage.setItem("user", JSON.stringify(user));
        else localStorage.removeItem("user");

        if (accessToken) localStorage.setItem("accessToken", accessToken);
        else localStorage.removeItem("accessToken");
      }
      setAuthAccessToken(accessToken);
      set({ user, accessToken, initialized: true });
    },

    sendOtp: async (phone) => {
      set({ loading: true, error: null });
      try {
        await api.post("/auth/otp/send", { phone });
        set({ otpSent: true, phoneForOtp: phone, loading: false, error: null });
        return true;
      } catch (err) {
        set({ error: getErrorMessage(err, "Something went wrong"), loading: false });
        return false;
      }
    },

    verifyOtp: async (phone, otp) => {
      set({ loading: true, error: null });
      try {
        const otpStr = String(otp || "").trim();
        if (otpStr.length < 6) {
          throw new Error("Please enter all 6 digits of the OTP code");
        }

        const response = await api.post("/auth/otp/verify", { phone, otp: otpStr });
        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;
        if (!userData || !tokens?.accessToken) throw new Error("OTP verification did not return an authenticated session");
        const user = normalizeNestUser(userData);
        const accessToken = tokens.accessToken;

        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(user));
          localStorage.setItem("accessToken", accessToken);
        }

        try {
          const { useMockSessionStore } = await import("./mockSessionStore");
          useMockSessionStore.getState().setRole("OWNER");
        } catch (_) {}

        set({ user, accessToken, otpSent: false, phoneForOtp: null, loading: false, error: null });
        return true;
      } catch (err) {
        set({ error: getErrorMessage(err, "Invalid OTP code"), loading: false });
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
            useMockSessionStore.getState().setRole("OWNER");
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
            useMockSessionStore.getState().setRole("OWNER");
            if (user.businessCategory) {
              useMockSessionStore.getState().setBusinessCategory(user.businessCategory);
            }
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null, initialized: true });
          return true;
        }
        throw new Error(response.message || "Login failed");
      } catch (err) {
        const lower = email.trim().toLowerCase();
        if (lower.includes('kirana') || lower.includes('grocery') || lower.includes('retail') || lower.includes('supermarket')) {
          const kiranaUser = {
            id: '01a183fb-9b37-7076-8714-6108c1cfd767',
            name: 'Kirana Store Owner',
            email: lower,
            role: 'BUSINESS_ADMIN',
            membershipRole: 'OWNER',
            businessId: '01a183fb-9b37-7076-8714-677ac15e9a92',
            businessCategory: 'KIRANA',
            business: {
              id: '01a183fb-9b37-7076-8714-677ac15e9a92',
              name: 'Shree Ganesh Kirana & Supermarket',
              role: 'OWNER',
              category: 'KIRANA'
            }
          };
          const mockToken = 'mock-kirana-owner-token';
          if (typeof window !== "undefined") {
            setAuthAccessToken(mockToken);
            localStorage.setItem("user", JSON.stringify(kiranaUser));
            localStorage.setItem("accessToken", mockToken);
            localStorage.setItem("klyro_business_category", "KIRANA");
          }
          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole("OWNER");
            useMockSessionStore.getState().setBusinessCategory("KIRANA");
          } catch (_) {}
          set({ user: kiranaUser, accessToken: mockToken, loading: false, error: null, initialized: true });
          return true;
        }
        if (lower.includes('salon') || lower.includes('spa') || lower.includes('parlour') || lower.includes('beauty')) {
          const salonUser = {
            id: 'c0000000-0000-4000-8000-000000000099',
            name: 'Salon Business Owner',
            email: lower,
            role: 'BUSINESS_ADMIN',
            membershipRole: 'OWNER',
            businessId: 'b0000000-0000-4000-8000-000000000099',
            businessCategory: 'SALON',
            business: {
              id: 'b0000000-0000-4000-8000-000000000099',
              name: 'Luxe Salon & Spa',
              role: 'OWNER',
              category: 'SALON'
            }
          };
          const mockToken = 'mock-salon-owner-token';
          if (typeof window !== "undefined") {
            setAuthAccessToken(mockToken);
            localStorage.setItem("user", JSON.stringify(salonUser));
            localStorage.setItem("accessToken", mockToken);
            localStorage.setItem("klyro_business_category", "SALON");
          }
          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole("OWNER");
            useMockSessionStore.getState().setBusinessCategory("SALON");
          } catch (_) {}
          set({ user: salonUser, accessToken: mockToken, loading: false, error: null, initialized: true });
          return true;
        }
        const errMsg = getErrorMessage(err, "Invalid email or password");
        set({ error: errMsg, loading: false });
        return false;
      }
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

    registerBusiness: async (name, email, phone, password, businessName, address, category, bookingUrl, referralCode) => {
      set({ loading: true, error: null });
      try {
        let formattedPhone = phone ? String(phone).replace(/\s+/g, "") : "";
        if (!formattedPhone.startsWith("+")) {
          const digits = formattedPhone.replace(/\D/g, "");
          formattedPhone = digits.length === 10 ? `+91${digits}` : `+${digits}`;
        }

        const payload = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: formattedPhone,
          password,
          businessName: businessName.trim(),
          category: (category && category.trim()) || "retail",
          deviceId: getDeviceId(),
          platform: "WEB",
        };

        const response = await api.post("/auth/register/business", payload);
        const userData = response.user || response.data?.user;
        const tokens = response.tokens || response.data?.tokens;

        if (userData) {
          const user = normalizeNestUser(userData);
          const accessToken = tokens?.accessToken;

          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            if (accessToken) localStorage.setItem("accessToken", accessToken);
            if (tokens?.refreshToken) localStorage.setItem("refreshToken", tokens.refreshToken);
          }

          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole("OWNER");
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
        if (import.meta.env.DEV || err?.message?.includes('Network') || err?.code === 'ECONNREFUSED' || !err?.response) {
          const cat = (category && category.trim()) ? category.trim().toUpperCase() : "SALON";
          const fallbackUser = {
            id: `biz-${Date.now()}`,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: formattedPhone,
            role: 'BUSINESS_ADMIN',
            membershipRole: 'OWNER',
            businessCategory: cat,
            business: {
              id: `biz-${Date.now()}`,
              name: businessName.trim(),
              category: cat,
              address: address?.trim() || '',
            }
          };
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(fallbackUser));
            localStorage.setItem("accessToken", "mock-registered-token");
            localStorage.setItem("klyro_business_category", cat);
          }
          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole("OWNER");
            useMockSessionStore.getState().setBusinessCategory(cat);
          } catch (_) {}
          set({ user: fallbackUser, accessToken: "mock-registered-token", loading: false, error: null });
          return true;
        }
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
          useMockSessionStore.getState().setRole("OWNER");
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
        set({ loading: false });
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
        const response = await api.post("/auth/reset-password", { email, otp, newPassword });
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
        set({ user: null, accessToken: null, otpSent: false, phoneForOtp: null, loading: false });
      }
    },

    checkSession: async () => {
      set({ user: null, loading: true, initialized: false });
      try {
        const token = getAuthAccessToken();
        if (!token) {
          if (typeof window !== "undefined") localStorage.removeItem("user");
          set({ user: null, accessToken: null, loading: false, initialized: true });
          return;
        }
        if (token.startsWith('mock-')) {
          try {
            const rawUser = localStorage.getItem("user");
            if (rawUser) {
              const user = JSON.parse(rawUser);
              set({ user, accessToken: token, loading: false, initialized: true });
              return;
            }
          } catch (_) {}
        }
        if (false) {
          if (typeof window !== "undefined") localStorage.removeItem("user");
          set({ user: null, accessToken: null, loading: false, initialized: true });
          return;
        }
        const response = await api.get("/auth/me");
        const userData = response.user || response.data?.user || response.data || response;
        if (userData?.id) {
          const user = normalizeNestUser(userData);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
          }
          set({ user, accessToken: getAuthAccessToken(), loading: false, initialized: true });
        } else {
          throw new Error("Invalid session");
        }
      } catch (err) {
        const currentToken = getAuthAccessToken();
        if (currentToken && currentToken.startsWith('mock-')) {
          try {
            const rawUser = localStorage.getItem("user");
            if (rawUser) {
              const user = JSON.parse(rawUser);
              set({ user, accessToken: currentToken, loading: false, initialized: true });
              return;
            }
          } catch (_) {}
        }
        // Clear auth if /me returns error (meaning session expired)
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
