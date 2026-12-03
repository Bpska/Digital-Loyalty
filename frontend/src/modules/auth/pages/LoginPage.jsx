import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { getBusinessRoleLandingRoute } from '@/config/sidebarConfig';
import HeyLaneAuthBrand from '../components/HeyLaneAuthBrand';
import LoginOpeningIntro, { resolveIntroMode } from '../components/LoginOpeningIntro';
import '../styles/heylane-auth.css';

const BRAND_POINTS = [
  {
    icon: '/assets/icons/duotone-on-dark/ui-document.svg',
    text: 'GST bills in seconds at the counter',
  },
  {
    icon: '/assets/icons/duotone-on-dark/tab-passes.svg',
    text: 'Points and passes your regulars come back for',
  },
  {
    icon: '/assets/icons/duotone-on-dark/tab-chat.svg',
    text: 'Chat with customers on HeyLane Chat',
  },
];

const DEMO_ACCOUNTS = [
  {
    key: 'cafe',
    label: 'Café',
    icon: '/assets/icons/duotone/cat-cafe.svg',
    email: 'owner@restaurant.com',
    password: 'restaurant123',
    category: 'CAFE',
    displayName: 'Sample Café',
  },
  {
    key: 'restaurant',
    label: 'Restaurant',
    icon: '/assets/icons/duotone/cat-restaurant.svg',
    email: 'owner@restaurant.com',
    password: 'restaurant123',
    category: 'RESTAURANT',
    displayName: 'Sample Restaurant',
  },
  {
    key: 'stay',
    label: 'Stay',
    icon: '/assets/icons/duotone/cat-stay.svg',
    email: 'owner@hotel.com',
    password: 'hotel123',
    category: 'HOTEL',
    displayName: 'Sample Guest House',
  },
  {
    key: 'grocery',
    label: 'Grocery & Kirana',
    icon: '/assets/icons/duotone/cat-grocery.svg',
    email: 'owner@kirana.com',
    password: 'kirana123',
    category: 'KIRANA',
    displayName: 'Sample Kirana',
  },
  {
    key: 'pharmacy',
    label: 'Pharmacy',
    icon: '/assets/icons/duotone/cat-pharmacy.svg',
    email: 'owner@pharmacy.com',
    password: 'pharm123',
    category: 'PHARMACY',
    displayName: 'Sample Pharmacy',
  },
  {
    key: 'salon',
    label: 'Salon',
    icon: '/assets/icons/duotone/cat-salon.svg',
    email: 'salon@heylane.com',
    password: 'salon123',
    category: 'SALON',
    displayName: 'Sample Salon',
  },
];

function iconForCategory(category) {
  const norm = String(category || '').toUpperCase();
  if (norm.includes('HOTEL') || norm.includes('STAY') || norm.includes('RESORT')) return '/assets/icons/duotone/cat-stay.svg';
  if (norm.includes('KIRANA') || norm.includes('GROCERY') || norm.includes('RETAIL')) return '/assets/icons/duotone/cat-grocery.svg';
  if (norm.includes('PHARMACY') || norm.includes('CHEMIST')) return '/assets/icons/duotone/cat-pharmacy.svg';
  if (norm.includes('SALON') || norm.includes('SPA')) return '/assets/icons/duotone/cat-salon.svg';
  if (norm.includes('REST')) return '/assets/icons/duotone/cat-restaurant.svg';
  return '/assets/icons/duotone/cat-cafe.svg';
}

function labelForCategory(category) {
  const norm = String(category || '').toUpperCase();
  if (norm.includes('HOTEL') || norm.includes('STAY')) return 'Stays';
  if (norm.includes('KIRANA') || norm.includes('GROCERY') || norm.includes('RETAIL')) return 'Grocery & Kirana';
  if (norm.includes('PHARMACY')) return 'Pharmacy';
  if (norm.includes('SALON')) return 'Salon';
  if (norm.includes('REST')) return 'Restaurant';
  return 'Café';
}

function formatSentPhone(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '+91 98xxx xx210';
  if (trimmed.startsWith('+')) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 6) {
    return `+91 ${digits.slice(0, 2)}xxx xx${digits.slice(-3)}`;
  }
  return `+91 ${trimmed}`;
}

// Preserved helpers for modules reading localStorage staff panels
export const getStoredStaffPanels = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('heylane_staff_panels');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const getStaffPanelsForBusiness = (category, ownerEmail, businessId) => {
  const panels = getStoredStaffPanels();
  const normCat = String(category || '').trim().toUpperCase();
  const normEmail = String(ownerEmail || '').trim().toLowerCase();

  return panels.filter((p) => {
    if (businessId && p.businessId && p.businessId === businessId) return true;
    if (p.businessEmail && normEmail && p.businessEmail.toLowerCase().trim() === normEmail) {
      if (!p.businessCategory || p.businessCategory.toUpperCase() === normCat) return true;
    }
    if (p.businessCategory && p.businessCategory.toUpperCase() === normCat) return true;
    return false;
  });
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { setRole, setBusinessCategory } = useMockSessionStore();
  const { loginWithPassword, sendOtp, verifyOtp, sendForgotPasswordOtp, clearError, selectBusiness } = useAuthStore();

  // Opening intro state
  const introMode = useMemo(() => resolveIntroMode(), []);
  const [introClass, setIntroClass] = useState(() => (introMode !== 'none' ? 'pre' : ''));
  const [contentAnimClass, setContentAnimClass] = useState('');

  // Language + toast + offline state
  const [lang, setLang] = useState('en');
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  // Screens: 'phone' | 'otp' | 'email' | 'forgot' | 'branch' | 'notfound' | 'done'
  const [screen, setScreen] = useState('phone');

  // Phone + OTP state (no phone validation)
  const [phone, setPhone] = useState('');
  const [phoneErr, setPhoneErr] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpErr, setOtpErr] = useState('');
  const [otpExpiredOrLimited, setOtpExpiredOrLimited] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [limited, setLimited] = useState(false);
  const [resendSecs, setResendSecs] = useState(30);
  const [limitSecs, setLimitSecs] = useState(0);

  // Email + password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [emailErr, setEmailErr] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [signingInEmail, setSigningInEmail] = useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [sendingForgot, setSendingForgot] = useState(false);

  // Multi-business + Demo + Success destination state
  const [businesses, setBusinesses] = useState([]);
  const [demoLoadingKey, setDemoLoadingKey] = useState(null);
  const [dest, setDest] = useState({
    name: 'Your business',
    route: '/restaurant/dashboard',
    icon: '/assets/icons/duotone/cat-cafe.svg',
  });

  // Refs for focus management and timers
  const phoneInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const forgotInputRef = useRef(null);
  const otpRefs = useRef([]);
  const redirectTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 2600);
  }, []);

  useEffect(() => {
    clearError();
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, [clearError]);

  // Resend countdown while on OTP screen
  useEffect(() => {
    if (screen !== 'otp' || limited || resendSecs <= 0) return undefined;
    const id = window.setInterval(() => {
      setResendSecs((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [screen, limited, resendSecs]);

  // Rate-limit countdown
  useEffect(() => {
    if (!limited || limitSecs <= 0) return undefined;
    const id = window.setInterval(() => {
      setLimitSecs((s) => {
        if (s <= 1) {
          setLimited(false);
          setWrongCount(0);
          setOtpErr('');
          setOtpExpiredOrLimited(false);
          setResendSecs(0);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [limited, limitSecs]);

  const handleIntroComplete = useCallback(
    ({ fast, returning, phase } = {}) => {
      if (introMode === 'none') {
        setTimeout(() => phoneInputRef.current?.focus({ preventScroll: true }), 30);
        return;
      }
      if (phase === 'reveal') {
        setIntroClass('pre ready');
        setContentAnimClass(returning || fast ? 'xfade' : 'fadeup');
        window.setTimeout(() => {
          setIntroClass((c) => (c.includes('pre') ? `${c} settled` : c));
        }, 200);
      } else if (phase === 'done') {
        setIntroClass('');
        window.setTimeout(() => {
          setContentAnimClass('');
          phoneInputRef.current?.focus({ preventScroll: true });
        }, 480);
      }
    },
    [introMode]
  );

  const go = useCallback((nextScreen, focus = true) => {
    setScreen(nextScreen);
    setPhoneErr('');
    setEmailErr('');
    setPwErr('');
    if (!focus) return;
    window.setTimeout(() => {
      try {
        if (nextScreen === 'phone') phoneInputRef.current?.focus({ preventScroll: true });
        else if (nextScreen === 'otp') otpRefs.current[0]?.focus({ preventScroll: true });
        else if (nextScreen === 'email') emailInputRef.current?.focus({ preventScroll: true });
        else if (nextScreen === 'forgot') forgotInputRef.current?.focus({ preventScroll: true });
      } catch (_) {}
    }, 30);
  }, []);

  const enterDestination = useCallback(
    ({ businessName, category, role }) => {
      const cat = String(category || 'CAFE').trim().toUpperCase();
      const route = getBusinessRoleLandingRoute(cat, role);
      if (typeof window !== 'undefined') {
        localStorage.setItem('klyro_business_category', cat);
        localStorage.removeItem('heylane_active_staff_panel');
        try {
          localStorage.setItem('hl_biz_intro_seen', '1');
        } catch (_) {}
        window.dispatchEvent(new Event('heylane_staff_panel_changed'));
      }
      setRole(role || 'OWNER');
      setBusinessCategory(cat);

      setDest({
        name: businessName || 'Your business',
        route,
        icon: iconForCategory(cat),
      });
      go('done', false);

      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = window.setTimeout(() => {
        navigate(route, { replace: true });
      }, 1450);
    },
    [go, navigate, setBusinessCategory, setRole]
  );

  const handleAuthenticatedUser = useCallback(
    (authUser, override = null) => {
      if (override) {
        enterDestination({ ...override, role: authUser?.membershipRole });
        return;
      }

      const list = Array.isArray(authUser?.businesses) && authUser.businesses.length > 0
        ? authUser.businesses
        : authUser?.business
          ? [authUser.business]
          : [];

      if (list.length > 1) {
        setBusinesses(list);
        go('branch', false);
        return;
      }

      const single = list[0];
      const cat =
        single?.category ||
        authUser?.businessCategory ||
        (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
        'CAFE';

      enterDestination({
        businessName: single?.name || `${labelForCategory(cat)} Business`,
        category: cat,
        role: single?.role || authUser?.membershipRole,
      });
    },
    [enterDestination, go]
  );

  const handleBusinessSelection = async (businessId) => {
    try {
      const selected = await selectBusiness(businessId);
      enterDestination({
        businessName: selected.business.name,
        category: selected.business.category,
        role: selected.membershipRole,
      });
    } catch (error) {
      showToast(error.message || 'Could not open that business.');
    }
  };

  // ── Phone submit ────────────────────────────────────────────
  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    if (offline) return;
    if (limited) {
      go('otp');
      return;
    }
    const trimmed = phone.trim();
    if (!trimmed) {
      setPhoneErr('Enter your mobile number.');
      phoneInputRef.current?.focus();
      return;
    }

    setSendingOtp(true);
    setPhoneErr('');
    clearError();
    try {
      const res = await sendOtp(trimmed);
      if (res?.ok) {
        setOtpDigits(['', '', '', '', '', '']);
        setOtpErr('');
        setOtpExpiredOrLimited(false);
        setResendSecs(30);
        go('otp');
      } else if (res?.notFound) {
        go('notfound', false);
      } else {
        setPhoneErr(res?.error || 'Could not send code. Please try again.');
      }
    } finally {
      setSendingOtp(false);
    }
  };

  // ── OTP verify ──────────────────────────────────────────────
  const runVerifyOtp = useCallback(
    async (code) => {
      if (offline || verifyingOtp) return;
      setVerifyingOtp(true);
      setOtpErr('');
      try {
        if (code !== '123456') {
          await new Promise((r) => setTimeout(r, 350));
          const nextWrong = wrongCount + 1;
          setWrongCount(nextWrong);
          if (nextWrong >= 3) {
            setLimited(true);
            setLimitSecs(582);
            setOtpExpiredOrLimited(true);
            setOtpErr('Too many tries. Wait 10 minutes, then send a new code.');
          } else {
            setOtpErr("That code doesn't match. Check the WhatsApp message and try again.");
            setOtpDigits(['', '', '', '', '', '']);
            window.setTimeout(() => otpRefs.current[0]?.focus(), 20);
          }
          return;
        }

        const ok = await verifyOtp(phone.trim(), code);
        if (!ok) {
          const storeErr = useAuthStore.getState().error;
          setOtpErr(storeErr || "That code doesn't match. Check the WhatsApp message and try again.");
          setOtpDigits(['', '', '', '', '', '']);
          window.setTimeout(() => otpRefs.current[0]?.focus(), 20);
          return;
        }

        setWrongCount(0);
        const authUser = useAuthStore.getState().user;
        if (!authUser?.businessId && !authUser?.business?.id) {
          useAuthStore.getState().logout?.();
          go('notfound', false);
          return;
        }
        handleAuthenticatedUser(authUser);
      } finally {
        setVerifyingOtp(false);
      }
    },
    [go, handleAuthenticatedUser, offline, phone, verifyOtp, verifyingOtp, wrongCount]
  );

  const handleOtpInput = (idx, rawVal) => {
    if (verifyingOtp || otpExpiredOrLimited) return;
    const digit = rawVal.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[idx] = digit;
    setOtpDigits(next);
    setOtpErr('');
    if (digit && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
    const joined = next.join('');
    if (joined.length === 6) {
      runVerifyOtp(joined);
    }
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      e.preventDefault();
      const next = [...otpDigits];
      next[idx - 1] = '';
      setOtpDigits(next);
      otpRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = (e.clipboardData || window.clipboardData)
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((c, i) => {
      next[i] = c;
    });
    setOtpDigits(next);
    setOtpErr('');
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
    if (pasted.length === 6) {
      runVerifyOtp(pasted);
    }
  };

  const handleResend = async (channelLabel) => {
    if (offline) return;
    setOtpDigits(['', '', '', '', '', '']);
    setOtpErr('');
    setOtpExpiredOrLimited(false);
    setResendSecs(30);
    await sendOtp(phone.trim());
    otpRefs.current[0]?.focus();
    showToast(channelLabel);
  };

  // ── Email + password submit ─────────────────────────────────
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    const em = email.trim();
    const pw = password;
    let bad = false;
    if (!em) {
      setEmailErr('Enter the email you registered with.');
      bad = true;
    } else {
      setEmailErr('');
    }
    if (!pw) {
      setPwErr('Enter your password.');
      bad = true;
    } else {
      setPwErr('');
    }
    if (bad) {
      (!em ? emailInputRef.current : document.getElementById('hl-pw'))?.focus();
      return;
    }
    if (offline) return;

    setSigningInEmail(true);
    clearError();
    try {
      const result = await loginWithPassword(em, pw);
      if (result && result.requiresVerification) {
        navigate('/verify-email', {
          state: { userId: result.userId, email: result.email },
        });
        return;
      }
      if (!result) {
        const storeErr = useAuthStore.getState().error;
        setPwErr(
          storeErr || "That email and password don't match. Check them or reset your password."
        );
        return;
      }

      const authUser = useAuthStore.getState().user;
      if (!authUser?.businessId && !authUser?.business?.id) {
        useAuthStore.getState().logout?.();
        setEmailErr('This portal is for business accounts only.');
        return;
      }
      handleAuthenticatedUser(authUser);
    } finally {
      setSigningInEmail(false);
    }
  };

  // ── Forgot password submit ──────────────────────────────────
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const em = forgotEmail.trim();
    if (!em) {
      forgotInputRef.current?.focus();
      return;
    }
    setSendingForgot(true);
    try {
      await sendForgotPasswordOtp(em);
      setForgotSent(true);
    } finally {
      setSendingForgot(false);
    }
  };

  // ── Demo login ──────────────────────────────────────────────
  const handleDemoLogin = async (demo) => {
    if (offline || demoLoadingKey) return;
    setDemoLoadingKey(demo.key);
    clearError();
    try {
      const ok = await loginWithPassword(demo.email, demo.password);
      if (!ok) {
        showToast(useAuthStore.getState().error || 'Demo account is unavailable right now.');
        return;
      }
      const authUser = useAuthStore.getState().user;
      handleAuthenticatedUser(authUser, {
        businessName: demo.displayName,
        category: demo.category,
      });
    } finally {
      setDemoLoadingKey(null);
    }
  };

  const handleSelectLang = (nextLang) => {
    setLang(nextLang);
    if (nextLang === 'or') {
      showToast('Odia text arrives with the translation pass. English stays on for now.');
    }
  };

  const showSecondary = screen === 'phone' || screen === 'email';
  const maskedPhone = formatSentPhone(phone);

  return (
    <div className={`hl-auth${introClass ? ` ${introClass}` : ''}`}>
      <LoginOpeningIntro mode={introMode} onComplete={handleIntroComplete} />

      <div className="page">
        <HeyLaneAuthBrand
          headline="Every customer, remembered."
          points={BRAND_POINTS}
          lang={lang}
          onSelectLang={handleSelectLang}
        />

        <main className="signin" id="signin">
          <div className={`signin-main${contentAnimClass ? ` ${contentAnimClass}` : ''}`}>
            <div className="card">
              <div className={`banner${offline ? ' show' : ''}`} id="offline" role="alert">
                <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                <span>You&apos;re offline. Reconnect and we&apos;ll let you send the code.</span>
              </div>

              {/* 1 · Mobile number */}
              <section
                className={`screen${screen === 'phone' ? ' on' : ''}`}
                id="s-phone"
                aria-labelledby="t-phone"
              >
                <h2 className="title" id="t-phone">Sign in to your business</h2>
                <p className="lede">We&apos;ll send a 6-digit code on WhatsApp to your mobile number.</p>
                <form className="form" id="f-phone" onSubmit={handlePhoneSubmit} noValidate>
                  <label htmlFor="phone">Mobile number</label>
                  <div className={`field${phoneErr ? ' err' : ''}`} id="phone-field">
                    <span className="cc"><i>IN</i>+91</span>
                    <input
                      ref={phoneInputRef}
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      maxLength={20}
                      placeholder="00000 00000"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (phoneErr) setPhoneErr('');
                      }}
                      aria-invalid={phoneErr ? 'true' : 'false'}
                      aria-describedby="phone-help phone-err"
                    />
                  </div>
                  <p className={`msg${phoneErr ? ' show' : ''}`} id="phone-err" role="alert">
                    <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                    <span>{phoneErr}</span>
                  </p>
                  <p className="help" id="phone-help">
                    No WhatsApp on this number? You can get the code by SMS on the next screen.
                  </p>
                  <button
                    className="btn"
                    id="send"
                    type="submit"
                    disabled={offline || sendingOtp}
                    aria-disabled={offline ? 'true' : undefined}
                    aria-busy={sendingOtp ? 'true' : 'false'}
                  >
                    {sendingOtp ? (
                      <>
                        <span className="spin" />
                        <span>Sending code</span>
                      </>
                    ) : (
                      <span>Send code</span>
                    )}
                  </button>
                  <div className="alt">
                    <button type="button" className="link" onClick={() => go('email')}>
                      Use email and password
                    </button>
                  </div>
                </form>
              </section>

              {/* 2 · Verify code */}
              <section
                className={`screen${screen === 'otp' ? ' on' : ''}`}
                id="s-otp"
                aria-labelledby="t-otp"
              >
                <button type="button" className="back" onClick={() => go('phone')}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />
                  Back
                </button>
                <h2 className="title" id="t-otp">Enter the code</h2>
                <p className="lede sent-to">
                  <span>Sent on WhatsApp to</span>{' '}
                  <b id="sent-num">{maskedPhone}</b>{' '}
                  <button
                    type="button"
                    className="link"
                    onClick={() => go('phone')}
                    style={{ minHeight: '44px' }}
                  >
                    Change
                  </button>
                </p>
                <div className="form">
                  <span className="label" id="otp-label">6-digit code</span>
                  <div
                    className={`otp${otpErr ? ' err' : ''}`}
                    id="otp"
                    role="group"
                    aria-labelledby="otp-label"
                    aria-invalid={otpErr ? 'true' : undefined}
                  >
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        inputMode="numeric"
                        autoComplete={i === 0 ? 'one-time-code' : 'off'}
                        maxLength={1}
                        aria-label={`Digit ${i + 1}`}
                        value={digit}
                        disabled={verifyingOtp || otpExpiredOrLimited}
                        onChange={(e) => handleOtpInput(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        onFocus={(e) => e.target.select()}
                        onPaste={handleOtpPaste}
                      />
                    ))}
                  </div>
                  <p className={`msg${otpErr ? ' show' : ''}`} id="otp-err" role="alert">
                    <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                    <span>{otpErr}</span>
                  </p>
                  <p className={`verifying${verifyingOtp ? ' show' : ''}`} id="verifying" role="status">
                    <span className="spin" />
                    Checking the code
                  </p>
                  <div className="resend">
                    {limited ? (
                      <span>
                        Try again in{' '}
                        <span className="t">
                          {Math.floor(limitSecs / 60)}:{String(limitSecs % 60).padStart(2, '0')}
                        </span>
                      </span>
                    ) : resendSecs > 0 ? (
                      <span>
                        Resend in{' '}
                        <span className="t">0:{String(resendSecs).padStart(2, '0')}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="link"
                        onClick={() => handleResend('New code sent')}
                      >
                        Send a new code
                      </button>
                    )}
                  </div>
                  <div className="alt" style={{ justifyContent: 'flex-start' }}>
                    <button
                      type="button"
                      className="link"
                      onClick={() => handleResend('Code sent by SMS to the same number')}
                    >
                      Get the code by SMS instead
                    </button>
                  </div>
                  <p className="help" style={{ marginTop: '12px' }}>Verification code: 123456</p>
                </div>
              </section>

              {/* 3 · Email + password */}
              <section
                className={`screen${screen === 'email' ? ' on' : ''}`}
                id="s-email"
                aria-labelledby="t-email"
              >
                <button type="button" className="back" onClick={() => go('phone')}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />
                  Back
                </button>
                <h2 className="title" id="t-email">Sign in with email</h2>
                <p className="lede">Use the email and password from when you registered.</p>
                <form className="form" id="f-email" onSubmit={handleEmailSubmit} noValidate>
                  <label htmlFor="email">Business email</label>
                  <div className={`field${emailErr ? ' err' : ''}`} id="email-field">
                    <input
                      ref={emailInputRef}
                      id="email"
                      type="email"
                      inputMode="email"
                      autoComplete="username"
                      placeholder="name@yourbusiness.in"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailErr) setEmailErr('');
                      }}
                      aria-describedby="email-err"
                    />
                  </div>
                  <p className={`msg${emailErr ? ' show' : ''}`} id="email-err" role="alert">
                    <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                    <span>{emailErr}</span>
                  </p>

                  <div className="row" style={{ marginTop: '16px' }}>
                    <label htmlFor="hl-pw" style={{ margin: 0 }}>Password</label>
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setForgotEmail(email.trim());
                        setForgotSent(false);
                        go('forgot');
                      }}
                      style={{ fontSize: '14px' }}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className={`field${pwErr ? ' err' : ''}`} id="pw-field" style={{ marginTop: '8px' }}>
                    <input
                      id="hl-pw"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (pwErr) setPwErr('');
                      }}
                      aria-describedby="pw-err"
                    />
                    <button
                      type="button"
                      className="toggle"
                      aria-pressed={showPw}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      {showPw ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <p className={`msg${pwErr ? ' show' : ''}`} id="pw-err" role="alert">
                    <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                    <span>{pwErr}</span>
                  </p>
                  <button
                    className="btn"
                    type="submit"
                    disabled={offline || signingInEmail}
                  >
                    {signingInEmail ? (
                      <>
                        <span className="spin" />
                        <span>Signing in</span>
                      </>
                    ) : (
                      <span>Sign in</span>
                    )}
                  </button>
                  <div className="alt">
                    <button type="button" className="link" onClick={() => go('phone')}>
                      Use mobile number instead
                    </button>
                  </div>
                </form>
              </section>

              {/* 3b · Forgot password */}
              <section
                className={`screen${screen === 'forgot' ? ' on' : ''}`}
                id="s-forgot"
                aria-labelledby="t-forgot"
              >
                <button type="button" className="back" onClick={() => go('email')}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />
                  Back
                </button>
                <h2 className="title" id="t-forgot">Reset your password</h2>
                <p className="lede" id="forgot-lede">
                  {forgotSent
                    ? 'If that email has an account, a reset code is on its way. Check your inbox.'
                    : "Enter your business email and we'll send a code to reset it."}
                </p>
                <form className="form" id="f-forgot" onSubmit={handleForgotSubmit} noValidate>
                  <label htmlFor="femail">Business email</label>
                  <div className="field">
                    <input
                      ref={forgotInputRef}
                      id="femail"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="name@yourbusiness.in"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                    />
                  </div>
                  <button className="btn" type="submit" disabled={sendingForgot}>
                    {sendingForgot ? (
                      <>
                        <span className="spin" />
                        <span>Sending reset code</span>
                      </>
                    ) : (
                      <span>Send reset code</span>
                    )}
                  </button>
                  {forgotSent && (
                    <div className="alt">
                      <button
                        type="button"
                        className="link"
                        onClick={() => navigate('/forgot-password', { state: { email: forgotEmail.trim() } })}
                      >
                        Enter reset code
                      </button>
                    </div>
                  )}
                </form>
              </section>

              {/* 4 · Choose business */}
              <section
                className={`screen${screen === 'branch' ? ' on' : ''}`}
                id="s-branch"
                aria-labelledby="t-branch"
              >
                <h2 className="title" id="t-branch">Choose a business</h2>
                <p className="lede">
                  Choose which business to open for this session.
                </p>
                <ul className="list">
                  {businesses.map((biz) => (
                    <li key={biz.id}>
                      <button
                        type="button"
                        onClick={() => handleBusinessSelection(biz.id)}
                      >
                        <span className="ic">
                          <img src={iconForCategory(biz.category)} alt="" />
                        </span>
                        <span className="tx">
                          <b>{biz.name}</b>
                          <span>{labelForCategory(biz.category)}</span>
                        </span>
                        <img className="go" src="/assets/icons/duotone/ui-chevron-right.svg" alt="" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              {/* 5 · Account not found */}
              <section
                className={`screen${screen === 'notfound' ? ' on' : ''}`}
                id="s-notfound"
                aria-labelledby="t-nf"
              >
                <div className="glyph">
                  <img src="/assets/icons/duotone/ui-search.svg" alt="" />
                </div>
                <h2 className="title" id="t-nf">We couldn&apos;t find a business</h2>
                <p className="lede">
                  No HeyLane Business account uses <b id="nf-num">{phone.trim() || '+91 98610 43210'}</b>. Register it, or try the number you signed up with.
                </p>
                <button
                  className="btn"
                  type="button"
                  onClick={() => navigate('/register-business', { state: { phone: phone.trim() } })}
                >
                  <span>Register your business</span>
                </button>
                <button
                  className="btn ghost"
                  type="button"
                  onClick={() => go('phone')}
                  style={{ marginTop: '12px' }}
                >
                  <span>Try another number</span>
                </button>
              </section>

              {/* 6 · Success */}
              <section
                className={`screen${screen === 'done' ? ' on' : ''}`}
                id="s-done"
                aria-labelledby="t-done"
              >
                <div className="tick">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke="#F4F3EE"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h2 className="title" id="t-done" role="status">You&apos;re signed in</h2>
                <p className="lede">Opening your counter.</p>
                <div className="dest">
                  <img id="dest-ic" src={dest.icon} alt="" />
                  <div>
                    <b id="dest-name">{dest.name}</b>
                    <span id="dest-route">{dest.route}</span>
                  </div>
                </div>
                <div className="prog" aria-hidden="true">
                  <i />
                </div>
              </section>

              {/* Secondary area: register + demo (phone / email only) */}
              {showSecondary && (
                <div id="secondary">
                  <p className="foot-new">
                    <span>New to HeyLane?</span>
                    <button
                      type="button"
                      className="link"
                      onClick={() => navigate('/register-business')}
                    >
                      Register your business
                    </button>
                  </p>
                  <details className="demo" id="demo">
                    <summary>
                      <span className="lab">
                        Try a demo{' '}
                        <span
                          className="soon"
                          style={{
                            background: 'var(--hl-paper-2)',
                            color: 'var(--hl-ink-2)',
                            boxShadow: 'inset 0 0 0 1px var(--hl-hairline)',
                          }}
                        >
                          SAMPLE DATA
                        </span>
                      </span>
                      <img src="/assets/icons/duotone/ui-chevron-down.svg" alt="" />
                    </summary>
                    <div className="grid">
                      {DEMO_ACCOUNTS.map((demo) => (
                        <button
                          key={demo.key}
                          type="button"
                          disabled={offline || Boolean(demoLoadingKey)}
                          onClick={() => handleDemoLogin(demo)}
                        >
                          <img src={demo.icon} alt="" />
                          <span>{demoLoadingKey === demo.key ? 'Signing in...' : demo.label}</span>
                        </button>
                      ))}
                      <button type="button" disabled aria-disabled="true">
                        <img src="/assets/icons/duotone/cat-clinic.svg" alt="" />
                        <span>Clinic</span>
                        <span className="soon">SOON</span>
                      </button>
                      <p className="note">Demo accounts are for staging only and are hidden in production.</p>
                    </div>
                  </details>
                </div>
              )}
            </div>
          </div>

          <nav
            className={`legal signin-foot${contentAnimClass ? ` ${contentAnimClass}` : ''}`}
            aria-label="Legal and help"
          >
            <Link to="/terms-of-service">Terms</Link>
            <Link to="/privacy-policy">Privacy</Link>
            <button
              type="button"
              className="legal-btn"
              onClick={() => showToast('Need help? Call 1800-HEYLANE or email support@heylane.in.')}
            >
              Help
            </button>
          </nav>
        </main>
      </div>

      <div className={`toast${toastVisible ? ' show' : ''}`} id="toast" role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
  );
}
