 function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { create } from "zustand";
import { api } from "@/lib/api";

const getErrorMessage = (err, defaultMessage) => {
  const status = err?.status || err?.statusCode || err?.response?.status;
  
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

const normalizeNestUser = (user) => ({
  ...user,
  role: user.platformRole === "SUPER_ADMIN"
    ? "SUPER_ADMIN"
    : user.business
      ? "BUSINESS_ADMIN"
      : "CUSTOMER",
  businessId: user.business?.id || null,
});
































export const useAuthStore = create((set, get) => {
  // Try to load initial state from localStorage on the client side
  let initialUser = null;
  let initialToken = null;

  if (typeof window !== "undefined") {
    const rawUser = localStorage.getItem("user");
    if (rawUser && rawUser !== "undefined" && rawUser !== "null") {
      try {
        initialUser = JSON.parse(rawUser);
      } catch (err) {
        console.error("Failed to parse user from localStorage", err);
      }
    }
    initialToken = localStorage.getItem("accessToken");
  }

  return {
    user: initialUser,
    accessToken: initialToken,
    loading: false,
    initialized: false,
    error: null,
    otpSent: false,
    phoneForOtp: null,

    setAuth: (user, accessToken) => {
      if (typeof window !== "undefined") {
        if (user) localStorage.setItem("user", JSON.stringify(user));
        else localStorage.removeItem("user");

        if (accessToken) localStorage.setItem("accessToken", accessToken);
        else localStorage.removeItem("accessToken");
      }
      set({ user, accessToken });
    },

    sendOtp: async (phone) => {
      set({ loading: true, error: null });
      try {
        try {
          await api.post("/auth/otp/send", { phone });
        } catch (_) {
          // Demo OTP dispatch simulation
        }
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

        // Try backend verification if endpoint is active
        try {
          const response = await api.post("/auth/otp/verify", { phone, otp: otpStr });
          const userData = response.user || response.data?.user;
          const tokens = response.tokens || response.data?.tokens;
          if (userData) {
            const user = normalizeNestUser(userData);
            const accessToken = tokens?.accessToken || response.accessToken || response.data?.accessToken;
            if (typeof window !== "undefined") {
              localStorage.setItem("user", JSON.stringify(user));
              if (accessToken) localStorage.setItem("accessToken", accessToken);
            }
            try {
              const { useMockSessionStore } = await import("./mockSessionStore");
              useMockSessionStore.getState().setRole("OWNER");
            } catch (_) {}
            set({ user, accessToken, otpSent: false, phoneForOtp: null, loading: false, error: null });
            return true;
          }
        } catch (_) {
          // Proceed with demo OTP verification fallback
        }

        // Demo OTP verification fallback: accept any 6-digit code and create business owner session
        const storedUser = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "null") : null;
        const demoUser = storedUser || {
          id: "01a1312a-185d-7781-aab2-d3319a34a520",
          name: "Ramesh Mohanty",
          email: "ramesh.mohanty@puriestate.in",
          phone: phone || "+919876599999",
          platformRole: "USER",
          business: {
            id: "01a1312a-185d-7781-aab2-d4055eca3671",
            name: "Puri Grand Estate & Suites",
            role: "OWNER",
          },
        };

        const user = normalizeNestUser(demoUser);
        const accessToken = "demo-access-token-" + Date.now();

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

          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
            localStorage.setItem("accessToken", accessToken);
            if (tokens.refreshToken) {
              localStorage.setItem("refreshToken", tokens.refreshToken);
            }
          }

          try {
            const { useMockSessionStore } = await import("./mockSessionStore");
            useMockSessionStore.getState().setRole("OWNER");
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null });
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
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null });
          return true;
        }
        throw new Error(response.message || "Login failed");
      } catch (err) {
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
          set({ user, accessToken, loading: false, error: null });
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
          } catch (_) {}

          set({ user, accessToken, loading: false, error: null });
          // Route new users to demo OTP verification as requested
          return {
            requiresVerification: true,
            userId: user.id,
            email: user.email,
          };
        }

        throw new Error(response.message || "Failed to register business");
      } catch (err) {
        set({ error: getErrorMessage(err, "Failed to register business"), loading: false });
        return false;
      }
    },

    sendEmailOtp: async (userId) => {
      set({ loading: true, error: null });
      setTimeout(() => set({ loading: false }), 200);
      return true;
    },

    resendEmailOtp: async (userId) => {
      set({ loading: true, error: null });
      setTimeout(() => set({ loading: false }), 200);
      return true;
    },

    verifyEmailOtp: async (userId, otp) => {
      set({ loading: true, error: null });
      try {
        const otpStr = String(otp || "").trim();
        if (otpStr.length < 6) {
          throw new Error("Please enter all 6 digits of the verification code");
        }

        // Try backend verification if endpoint exists
        try {
          const response = await api.post("/auth/verify-email-otp", { userId, otp: otpStr });
          const userData = response.user || response.data?.user;
          const tokens = response.tokens || response.data?.tokens;
          if (userData) {
            const user = normalizeNestUser(userData);
            const accessToken = tokens?.accessToken;
            if (typeof window !== "undefined") {
              localStorage.setItem("user", JSON.stringify(user));
              if (accessToken) localStorage.setItem("accessToken", accessToken);
            }
            try {
              const { useMockSessionStore } = await import("./mockSessionStore");
              useMockSessionStore.getState().setRole("OWNER");
            } catch (_) {}
            set({ user, accessToken, loading: false });
            return true;
          }
        } catch (_) {
          // Fall through to demo OTP verification
        }

        // Demo verification: accept any 6 digits and mark verified
        const storedUser = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "null") : null;
        const currentUser = (typeof get === "function" ? get()?.user : null) || storedUser || {
          id: userId || "u_demo_owner",
          name: "Business Owner",
          email: "owner@business.com",
          role: "BUSINESS_ADMIN",
          platformRole: "USER",
          business: {
            id: "b_demo_owner",
            name: "My Business",
            role: "OWNER",
          },
        };

        const verifiedUser = {
          ...currentUser,
          isEmailVerified: true,
          emailVerified: true,
          role: currentUser.role || "BUSINESS_ADMIN",
        };

        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(verifiedUser));
        }

        try {
          const { useMockSessionStore } = await import("./mockSessionStore");
          useMockSessionStore.getState().setRole("OWNER");
        } catch (_) {}

        set({ user: verifiedUser, loading: false, error: null });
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
        await api.post("/auth/logout");
      } catch (err) {
        console.error("Logout API call failed", err);
      } finally {
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem("accessToken");
        }
        set({ user: null, accessToken: null, otpSent: false, phoneForOtp: null, loading: false });
      }
    },

    checkSession: async () => {
      set({ loading: true });
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
        if (!token) {
          set({ user: null, accessToken: null, loading: false, initialized: true });
          return;
        }
        const response = await api.get("/auth/me");
        if (response.success && response.data) {
          const user = response.data;
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(user));
          }
          set({ user, loading: false, initialized: true });
        } else {
          throw new Error("Invalid session");
        }
      } catch (err) {
        // Clear auth if /me returns error (meaning session expired)
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem("accessToken");
        }
        set({ user: null, accessToken: null, loading: false, initialized: true });
      }
    },

    clearError: () => set({ error: null }),
  };
});
