import { useTranslation } from '@/shared/lib/appLanguage';
import { authApi } from '@/modules/auth/api/authApi';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';
import { redirectToCategorySubdomainIfNeeded } from '@/config/panelSubdomains';
import { normalizeGstin, validateGstin } from '@/shared/utils/gstin';
import BusinessLocationPicker, { validCoordinates } from '@/modules/settings/components/BusinessLocationPicker';
import HeyLaneAuthBrand from '../components/HeyLaneAuthBrand';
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
    icon: '/assets/icons/duotone-on-dark/tab-lane-maps.svg',
    text: 'Be found nearby on Lane Map',
  },
];

const CATEGORIES = [
  { id: 'cafe', label: 'Café', icon: '/assets/icons/duotone/cat-cafe.svg', canonical: 'CAFE' },
  { id: 'restaurant', label: 'Restaurant', icon: '/assets/icons/duotone/cat-restaurant.svg', canonical: 'RESTAURANT' },
  { id: 'stay', label: 'Stay', icon: '/assets/icons/duotone/cat-stay.svg', canonical: 'HOTEL' },
  { id: 'grocery', label: 'Grocery & Kirana', icon: '/assets/icons/duotone/cat-grocery.svg', canonical: 'KIRANA', comingSoon: true },
  { id: 'pharmacy', label: 'Pharmacy', icon: '/assets/icons/duotone/cat-pharmacy.svg', canonical: 'PHARMACY', comingSoon: true },
  { id: 'salon', label: 'Salon', icon: '/assets/icons/duotone/cat-salon.svg', canonical: 'SALON', comingSoon: true },
];

const RESTAURANT_SUB_TYPES = [
  {
    id: 'restro_cafe',
    label: 'Restro Café',
    desc: 'Counter, table & café dining panel',
    icon: '/assets/icons/duotone/cat-cafe.svg',
    canonical: 'RESTRO_CAFE',
  },
  {
    id: 'restro_hotel',
    label: 'Restro Hotel',
    desc: 'Creates both Hotel & Restro Café panels on one login',
    icon: '/assets/icons/duotone/cat-restaurant.svg',
    canonical: 'RESTRO_HOTEL',
  },
];

const PW_LABELS = ['\u00A0', 'Weak', 'Fair', 'Good', 'Strong'];

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '\u00A0' };
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return { score: s, label: PW_LABELS[s] || 'Weak' };
}


export default function RegisterBusinessPage() {
  const { t, lang, setLang } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { registerBusiness, setAuth, clearError } = useAuthStore();
  const { setRole, setBusinessCategory } = useMockSessionStore();

  // Language & Toast
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  // Step: 1..5
  const [step, setStep] = useState(1);

  // Plan pre-selection from HeyLane Pricing (?planId=...&plan=...&planName=...)
  const queryPlan = useMemo(() => {
    const sp = new URLSearchParams(location.search || '');
    return {
      planId: (sp.get('planId') || '').trim(),
      planCode: (sp.get('plan') || '').trim(),
      planName: (sp.get('planName') || '').trim(),
    };
  }, [location.search]);
  const [availablePlans, setAvailablePlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');

  const selectedPlan = useMemo(() => {
    if (!availablePlans.length) return null;
    if (selectedPlanId) {
      return availablePlans.find((p) => p.id === selectedPlanId) || null;
    }
    return null;
  }, [availablePlans, selectedPlanId]);

  useEffect(() => {
    let active = true;
    api
      .get('/public/pricing')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.plans) ? res.plans : [];
        setAvailablePlans(list);
        if (!list.length) return;
        const matched =
          (queryPlan.planId && list.find((p) => p.id === queryPlan.planId)) ||
          (queryPlan.planCode &&
            list.find(
              (p) =>
                String(p.code || '').toLowerCase() === queryPlan.planCode.toLowerCase() ||
                String(p.name || '').toLowerCase() === queryPlan.planCode.toLowerCase(),
            )) ||
          (queryPlan.planName &&
            list.find(
              (p) => String(p.name || '').toLowerCase() === queryPlan.planName.toLowerCase(),
            )) ||
          null;
        if (matched) {
          setSelectedPlanId(matched.id);
        }
      })
      .catch(() => {
        // Keep registration flowing even if pricing lookup is unavailable.
      });
    return () => {
      active = false;
    };
  }, [queryPlan.planCode, queryPlan.planId, queryPlan.planName]);

  // Step 1: Business
  const [cat, setCat] = useState('cafe');
  const [restaurantType, setRestaurantType] = useState('restro_cafe');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [locationData, setLocationData] = useState({
    latitude: '',
    longitude: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [gstin, setGstin] = useState('');
  const [gstErr, setGstErr] = useState('');
  const [locating, setLocating] = useState(false);
  const [bnErr, setBnErr] = useState(false);

  // Step 2: Owner (no phone validation)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(() => String(location.state?.phone || ''));
  const [email, setEmail] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showReferral, setShowReferral] = useState(false);
  const [nmErr, setNmErr] = useState(false);
  const [phErr, setPhErr] = useState(false);
  const [emErr, setEmErr] = useState(false);
  const [touched, setTouched] = useState({});

  // Step 3: Password
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [pwErr, setPwErr] = useState(false);
  const [pw2Err, setPw2Err] = useState(false);
  const [creatingStep3, setCreatingStep3] = useState(false);

  // Step 4: Verify OTP (123456)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpErr, setOtpErr] = useState('');
  const [otpConflict, setOtpConflict] = useState(false);
  const [emailChallenge, setEmailChallenge] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [resendSecs, setResendSecs] = useState(30);

  // Step 5: Pending deferred session commit
  const [pendingSession, setPendingSession] = useState(null);

  // Field refs
  const bnRef = useRef(null);
  const gstRef = useRef(null);
  const nmRef = useRef(null);
  const phRef = useRef(null);
  const emRef = useRef(null);
  const pwRef = useRef(null);
  const pw2Ref = useRef(null);
  const otpRefs = useRef([]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 2600);
  }, []);

  useEffect(() => {
    clearError();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [clearError]);

  useEffect(() => {
    if (step !== 4 || resendSecs <= 0) return undefined;
    const id = window.setInterval(() => {
      setResendSecs((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [step, resendSecs]);

  const showStep = useCallback((nextStep, shouldFocus = true) => {
    setStep(nextStep);
    window.scrollTo(0, 0);
    if (!shouldFocus) return;
    window.setTimeout(() => {
      try {
        if (nextStep === 1) bnRef.current?.focus({ preventScroll: true });
        else if (nextStep === 2) nmRef.current?.focus({ preventScroll: true });
        else if (nextStep === 3) pwRef.current?.focus({ preventScroll: true });
        else if (nextStep === 4) otpRefs.current[0]?.focus({ preventScroll: true });
      } catch (_) { }
    }, 30);
  }, []);

  // Validation helpers
  const validBn = (v) => v.trim().length >= 2 && v.trim().length <= 120;
  const validNm = (v) => {
    const trimmed = v.trim();
    return trimmed.length >= 2 && !/\d/.test(trimmed) && /^[\p{L}\s.'-]+$/u.test(trimmed);
  };
  const validPh = (v) => /^[0-9]{10}$/.test(String(v || '')) && v !== '0000000000';
  const getPhError = (v) => {
    const raw = String(v || '');
    if (!raw) return 'Enter a valid 10-digit mobile number.';
    if (/[^0-9]/.test(raw)) return 'Only numbers (0-9) are allowed. No letters, spaces, or special characters.';
    if (raw.length !== 10 || raw === '0000000000') return 'Enter a valid 10-digit mobile number.';
    return '';
  };
  const validEm = (v) => {
    const trimmed = String(v || '').trim();
    if (!trimmed || trimmed.includes('..')) return false;
    return /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(trimmed);
  };
  const getEmError = (v) => {
    const trimmed = String(v || '').trim();
    if (!trimmed) return 'Enter a valid email like name@yourbusiness.in.';
    if (/\s/.test(trimmed) || /[^a-zA-Z0-9.@_-]/.test(trimmed)) {
      return 'Email cannot contain spaces or special characters (only letters, numbers, ., _, -, and @).';
    }
    if (!trimmed.includes('@')) return 'Email must include "@", e.g. name@yourbusiness.in.';
    if (!validEm(trimmed)) return 'Enter a valid email like name@yourbusiness.in.';
    return '';
  };
  const validPw = (v) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,128}$/.test(String(v || ''));
  const getPwError = (v) => {
    const val = String(v || '');
    const missing = [];
    if (val.length < 8) missing.push('at least 8 characters');
    if (!/[A-Z]/.test(val)) missing.push('1 uppercase letter (A-Z)');
    if (!/[a-z]/.test(val)) missing.push('1 lowercase letter (a-z)');
    if (!/[0-9]/.test(val)) missing.push('1 number (0-9)');
    if (!/[^A-Za-z0-9\s]/.test(val)) missing.push('1 special character (!@#$%...)');
    if (missing.length === 0) return '';
    return `Password needs: ${missing.join(', ')}.`;
  };
  const validPw2 = (v) => v === password && v.length > 0;

  const handleUseLocation = () => {
    if (locating) return;
    if (!navigator.geolocation) {
      showToast('Location is unavailable. Please enter your hotel or business address.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await res.json();
          setAddress((data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`).slice(0, 240));
        } catch {
          setAddress(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        }
        setLocating(false);
        showToast('Location filled in. Edit it if it is not right.');
      },
      () => {
        setLocating(false);
        showToast('Unable to get your location. Please enter your address.');
      },
      { timeout: 6000 }
    );
  };

  // Step 1 submit
  const handleStep1Submit = (e) => {
    e.preventDefault();
    const ok = validBn(businessName);
    setBnErr(!ok);
    const gstCheck = validateGstin(gstin);
    setGstErr(gstCheck.error);
    if (!ok) {
      bnRef.current?.focus();
      return;
    }
    if (!gstCheck.valid) {
      gstRef.current?.focus();
      return;
    }
    showStep(2);
  };

  // Step 2 submit
  const handleStep2Submit = (e) => {
    e.preventDefault();
    const okNm = validNm(name);
    const okPh = validPh(phone);
    const okEm = validEm(email);
    setNmErr(!okNm);
    setPhErr(!okPh);
    setEmErr(!okEm);
    if (!okNm) {
      nmRef.current?.focus();
      return;
    }
    if (!okPh) {
      phRef.current?.focus();
      return;
    }
    if (!okEm) {
      emRef.current?.focus();
      return;
    }
    showStep(3);
  };

  // Step 3 submit
  const handleStep3Submit = (e) => {
    e.preventDefault();
    const okPw = validPw(password);
    const okPw2 = validPw2(confirmPassword);
    setPwErr(!okPw);
    setPw2Err(!okPw2);
    if (!okPw) {
      pwRef.current?.focus();
      return;
    }
    if (!okPw2) {
      pw2Ref.current?.focus();
      return;
    }

    setCreatingStep3(true);
    void (async () => {
      try {
        const status = await authApi.emailOtpStatus();
        if ((status.data ?? status).enabled) {
          await sendRegistrationEmail();
          showStep(4);
        } else {
          await runVerifyAndRegister(null, null);
        }
      } catch (error) {
        showToast(error.response?.data?.error?.message || error.message || 'Could not request an email code.');
      } finally {
        setCreatingStep3(false);
      }
    })();
  };

  const sendRegistrationEmail = async () => {
    const response = await authApi.requestEmailOtp(email, 'register');
    const challenge = response.data ?? response;
    setEmailChallenge(challenge.challengeId);
    setResendSecs(challenge.resendAfterSeconds ?? 60);
    setOtpDigits(['', '', '', '', '', '']);
    setOtpErr('');
    setOtpConflict(false);
  };

  const canonicalCategory =
    cat === 'restaurant'
      ? RESTAURANT_SUB_TYPES.find((sub) => sub.id === restaurantType)?.canonical || 'RESTRO_CAFE'
      : CATEGORIES.find((c) => c.id === cat)?.canonical || 'CAFE';

  // Step 4 OTP verify + live backend registration
  const runVerifyAndRegister = useCallback(
    async (code, challengeId = emailChallenge) => {
      if (verifying) return;
      setVerifying(true);
      setOtpErr('');
      setOtpConflict(false);
      clearError();

      try {
        if (challengeId && !/^\d{6}$/.test(code || '')) {
          setOtpErr('Enter the 6-digit verification code.');
          return;
        }

        const resolvedPlanId =
          selectedPlan?.id ||
          (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(queryPlan.planId)
            ? queryPlan.planId
            : undefined);
        const resolvedPlanCode = selectedPlan?.code || queryPlan.planCode || undefined;

        const result = await registerBusiness(
          name.trim(),
          email.trim(),
          phone.trim(),
          password,
          businessName.trim(),
          address.trim() || undefined,
          canonicalCategory,
          undefined,
          referralCode.trim() || undefined,
          {
            deferStoreCommit: true,
            emailChallengeId: challengeId,
            emailCode: code,
            ...(resolvedPlanId ? { planId: resolvedPlanId } : {}),
            ...(resolvedPlanCode ? { planCode: resolvedPlanCode } : {}),
            ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
            ...(validCoordinates(locationData.latitude, locationData.longitude)
              ? {
                  latitude: Number(locationData.latitude),
                  longitude: Number(locationData.longitude),
                }
              : {}),
            ...(locationData.city ? { city: locationData.city } : {}),
            ...(locationData.state ? { state: locationData.state } : {}),
            ...(locationData.postalCode ? { postalCode: locationData.postalCode } : {}),
          }
        );

        if (result && result.ok) {
          const activeCategory =
            result.user?.business?.category ||
            result.user?.businessCategory ||
            canonicalCategory;
          if (typeof window !== 'undefined') {
            localStorage.setItem('klyro_business_category', activeCategory);
            try {
              localStorage.setItem('hl_biz_intro_seen', '1');
            } catch (_) { }
          }
          setPendingSession({
            user: result.user,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            category: activeCategory,
            registrationInvoice: result.registrationInvoice || null,
          });
          showStep(5, false);
        } else if (result && result.requiresVerification) {
          navigate('/verify-email', {
            state: { userId: result.userId, email: result.email },
          });
        } else {
          const storeErr = useAuthStore.getState().error;
          const msg = storeErr || 'Could not create your business account. Please check your details.';
          setOtpErr(msg);
          if (!challengeId) showToast(msg);
          setOtpConflict(msg.toLowerCase().includes('already registered'));
          setOtpDigits(['', '', '', '', '', '']);
          window.setTimeout(() => otpRefs.current[0]?.focus(), 20);
        }
      } finally {
        setVerifying(false);
      }
    },
    [
      address,
      businessName,
      canonicalCategory,
      clearError,
      email,
      emailChallenge,
      gstin,
      locationData,
      name,
      navigate,
      password,
      phone,
      queryPlan.planCode,
      queryPlan.planId,
      referralCode,
      registerBusiness,
      selectedPlan,
      showStep,
      showToast,
      verifying,
    ]
  );

  const handleOtpInput = (idx, rawVal) => {
    if (verifying) return;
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
      runVerifyAndRegister(joined);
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
      runVerifyAndRegister(pasted);
    }
  };

  const [downloadingBill, setDownloadingBill] = useState(false);

  const handleDownloadRegistrationBill = async () => {
    const inv = pendingSession?.registrationInvoice;
    const token = pendingSession?.accessToken;
    if (!inv?.id || !token) return;
    setDownloadingBill(true);
    try {
      const res = await fetch(`/api/v1/subscriptions/invoices/${inv.id}/html?print=1`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Could not load invoice');
      const html = await res.text();
      const win = window.open('', '_blank');
      if (!win) {
        showToast('Please allow pop-ups to download your bill.');
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
    } catch {
      showToast('Could not download the bill right now.');
    } finally {
      setDownloadingBill(false);
    }
  };

  const handleOpenCounter = () => {
    const activeBusiness = pendingSession?.user?.business || pendingSession?.user?.businesses?.[0];
    const targetCategory =
      activeBusiness?.category ||
      pendingSession?.category ||
      canonicalCategory;
    if (typeof window !== 'undefined') {
      localStorage.setItem('klyro_business_category', targetCategory);
      localStorage.removeItem('heylane_active_staff_panel');
      window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    }
    if (pendingSession?.user && pendingSession?.accessToken) {
      setAuth(pendingSession.user, pendingSession.accessToken, pendingSession.refreshToken);
    }
    setRole('OWNER');
    setBusinessCategory(targetCategory);
    const route = getCategoryLandingRoute(targetCategory);
    if (!redirectToCategorySubdomainIfNeeded(targetCategory, route)) {
      navigate(route, { replace: true });
    }
  };

  const handleSelectLang = (nextLang) => {
    setLang(nextLang);
  };

  const pwStrength = getPasswordStrength(password);

  return (
    <div lang={lang} className="hl-auth hl-auth-register">
      <div className="page">
        <HeyLaneAuthBrand
          headline={t("Open your counter on HeyLane.")}
          points={BRAND_POINTS}
          linkLogoToLogin
          lang={lang}
          onSelectLang={handleSelectLang}
        />

        <main className="signin">
          <div className="signin-main">
            <div className="card">
              <ol
                className="steps"
                aria-label={t("Progress")}
                id="steps"
                style={{ display: step === 5 ? 'none' : undefined }}
              >
                {[1, 2, 3, 4].map((idx) => (
                  <li
                    key={idx}
                    className={idx < step || step === 5 ? 'done' : idx === step ? 'now' : ''}
                  >
                    <i />
                  </li>
                ))}
              </ol>

              {/* Step 1 · Business */}
              <section className={`screen${step === 1 ? ' on' : ''}`} id="r1" aria-labelledby="t1">
                <p className="stepname">{t("Step 1 of 4 · Your business")}</p>
                <h2 className="title" id="t1">{t("What do you run?")}</h2>
                {(selectedPlan || queryPlan.planName || queryPlan.planCode || availablePlans.length > 0) && (
                  <div
                    style={{
                      marginTop: '12px',
                      marginBottom: '-4px',
                      padding: '10px 14px',
                      borderRadius: '14px',
                      background: '#f2f7f4',
                      border: '1px solid #d4e4da',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#0b5c43' }}>
                        {t("Selected Plan")}
                      </span>
                      <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#09362b' }}>
                        {selectedPlan
                          ? `${selectedPlan.name} · ${
                              Number(selectedPlan.priceYearly || selectedPlan.annual || 0) > 0
                                ? `₹${Number(selectedPlan.priceYearly || selectedPlan.annual).toLocaleString('en-IN')}/yr`
                                : t("Custom pricing")
                            }`
                          : queryPlan.planName || queryPlan.planCode || t("Choose a plan (optional)")}
                      </span>
                    </div>
                    {availablePlans.length > 0 && (
                      <select
                        aria-label={t("Select plan")}
                        value={selectedPlanId}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: '#09362b',
                          background: '#ffffff',
                          border: '1px solid #c7ddd0',
                          borderRadius: '10px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">{t("Default / Decide later")}</option>
                        {availablePlans.map((p) => {
                          const annual = Number(p.priceYearly ?? p.annual ?? Number(p.priceMonthly || 0) * 12);
                          return (
                            <option key={p.id} value={p.id}>
                              {p.name}
                              {annual > 0 ? ` (₹${annual.toLocaleString('en-IN')}/yr)` : ' (Custom)'}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>
                )}
                <form className="form" id="f1" onSubmit={handleStep1Submit} noValidate style={{ marginTop: '20px' }}>
                  <fieldset className="cats" aria-label={t("Business type")} style={{ marginBottom: '22px' }}>
                    {CATEGORIES.map((c) => (
                      <label key={c.id} className="cat">
                        <input
                          type="radio"
                          name="cat"
                          value={c.id}
                          checked={!c.comingSoon && cat === c.id}
                          disabled={Boolean(c.comingSoon)}
                          onChange={() => {
                            if (!c.comingSoon) setCat(c.id);
                          }}
                        />
                        <span className="cat-box">
                          <img src={c.icon} alt="" />
                          <span>{t(c.label)}</span>
                          {c.comingSoon && (
                            <span
                              className="soon"
                              style={{
                                boxShadow: 'none',
                                marginLeft: '2px',
                                padding: '0 8px',
                                background: 'var(--hl-gold-tint)',
                              }}
                            >{t("SOON")}</span>
                          )}
                        </span>
                      </label>
                    ))}
                    <label className="cat">
                      <input type="radio" name="cat" value="clinic" disabled />
                      <span className="cat-box">
                        <img src="/assets/icons/duotone/cat-clinic.svg" alt="" />
                        <span>{t("Clinic")}</span>
                        <span
                          className="soon"
                          style={{
                            boxShadow: 'none',
                            marginLeft: '2px',
                            padding: '0 8px',
                            background: 'var(--hl-gold-tint)',
                          }}
                        >{t("SOON")}</span>
                      </span>
                    </label>
                  </fieldset>

                  {cat === 'restaurant' && (
                    <div
                      style={{
                        marginTop: '-8px',
                        marginBottom: '22px',
                        padding: '12px',
                        borderRadius: '16px',
                        background: 'var(--hl-paper-2, #F1EFE9)',
                        border: '1px solid rgba(11, 51, 40, 0.12)',
                      }}
                    >
                      <p
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--hl-ink)',
                          margin: '0 0 8px',
                        }}
                      >
                        {t("Choose Restaurant Panel Type")}
                      </p>
                      <fieldset className="cats" aria-label={t("Restaurant type")} style={{ marginBottom: 0 }}>
                        {RESTAURANT_SUB_TYPES.map((sub) => (
                          <label key={sub.id} className="cat">
                            <input
                              type="radio"
                              name="restaurantSubType"
                              value={sub.id}
                              checked={restaurantType === sub.id}
                              onChange={() => setRestaurantType(sub.id)}
                            />
                            <span className="cat-box" style={{ alignItems: 'center' }}>
                              <img src={sub.icon} alt="" />
                              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
                                <span style={{ fontWeight: 600 }}>{t(sub.label)}</span>
                                <span style={{ fontSize: '11px', color: 'var(--hl-ink-3)' }}>{t(sub.desc)}</span>
                              </span>
                            </span>
                          </label>
                        ))}
                      </fieldset>
                    </div>
                  )}

                  <div className="fld">
                    <label htmlFor="bn">{t("Business name")}</label>
                    <div className={`field${bnErr ? ' err' : ''}`} id="bn-f">
                      <input
                        ref={bnRef}
                        id="bn"
                        autoComplete="organization"
                        placeholder={t("As customers know it")}
                        value={businessName}
                        onBlur={() => {
                          if (businessName || touched.bn) setBnErr(!validBn(businessName));
                        }}
                        onChange={(e) => {
                          setTouched((t) => ({ ...t, bn: true }));
                          setBusinessName(e.target.value);
                          if (validBn(e.target.value)) setBnErr(false);
                        }}
                        aria-describedby="bn-e"
                      />
                    </div>
                    <p className={`msg${bnErr ? ' show' : ''}`} id="bn-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>{t("Enter your business name.")}</span>
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="ad">{t("Area or address")}{' '}<span className="opt">{t("(optional)")}</span>
                    </label>
                    <div className="field">
                      <input
                        id="ad"
                        maxLength={240}
                        autoComplete="street-address"
                        placeholder={t("Street and area, Bhubaneswar")}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginTop: '8px' }}>
                      <button type="button" className="loc" id="loc" onClick={handleUseLocation} style={{ marginTop: 0 }}>
                        <img src="/assets/icons/duotone/ui-locate.svg" alt="" />
                        <span>{locating ? t("Locating...") : t("Use my current location")}</span>
                      </button>
                      <button
                        type="button"
                        className="loc"
                        id="pick-map"
                        onClick={() => setShowMapPicker((open) => !open)}
                        style={{ marginTop: 0 }}
                      >
                        <img src="/assets/icons/duotone/ui-place.svg" alt="" />
                        <span>{showMapPicker ? t("Hide map") : t("Pick on map")}</span>
                      </button>
                    </div>
                    {validCoordinates(locationData.latitude, locationData.longitude) && (
                      <p style={{ marginTop: '6px', fontSize: '12.5px', color: '#0f766e', fontWeight: 500 }}>
                        {t('Location selected')}: {address.trim() || locationData.city || t('Pinned on Lane Map')}
                      </p>
                    )}
                    {showMapPicker && (
                      <div style={{ marginTop: '12px' }}>
                        <BusinessLocationPicker
                          latitude={locationData.latitude}
                          longitude={locationData.longitude}
                          address={address}
                          onChange={(patch) => {
                            setLocationData((prev) => ({
                              ...prev,
                              ...(patch.latitude !== undefined ? { latitude: patch.latitude } : {}),
                              ...(patch.longitude !== undefined ? { longitude: patch.longitude } : {}),
                              ...(patch.city ? { city: patch.city } : {}),
                              ...(patch.state ? { state: patch.state } : {}),
                              ...(patch.postalCode ? { postalCode: patch.postalCode } : {}),
                            }));
                            if (patch.addressLine1 || patch.city) {
                              const formatted = [patch.addressLine1, patch.city, patch.state, patch.postalCode]
                                .filter(Boolean)
                                .join(', ');
                              if (formatted) setAddress(formatted);
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="fld">
                    <label htmlFor="gst">{t("GSTIN")}{' '}<span className="opt">{t("(optional)")}</span></label>
                    <div className={`field${gstErr ? ' err' : ''}`}>
                      <input
                        id="gst"
                        ref={gstRef}
                        maxLength={15}
                        autoComplete="off"
                        placeholder={t("e.g. 21ABCDE1234F1Z5 (15-char GSTIN)")}
                        value={gstin}
                        onChange={(e) => {
                          const cleaned = normalizeGstin(e.target.value);
                          setGstin(cleaned);
                          if (!cleaned) {
                            setGstErr('');
                          } else if (cleaned.length === 15) {
                            setGstErr(validateGstin(cleaned).error);
                          } else {
                            setGstErr('');
                          }
                        }}
                        onBlur={() => {
                          if (gstin) setGstErr(validateGstin(gstin).error);
                        }}
                        style={{ textTransform: 'uppercase' }}
                      />
                    </div>
                    {gstErr ? (
                      <p className="msg show" role="alert">
                        <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                        <span>{t(gstErr)}</span>
                      </p>
                    ) : gstin.length === 15 && validateGstin(gstin).valid ? (
                      <p style={{ marginTop: '6px', fontSize: '12.5px', color: '#0f766e', fontWeight: 500 }}>
                        {t('Valid GSTIN')} · {validateGstin(gstin).stateName} ({validateGstin(gstin).stateCode})
                      </p>
                    ) : null}
                  </div>

                  <div className="btns one">
                    <button className="btn" type="submit">
                      <span>{t("Continue")}</span>
                    </button>
                  </div>

                  <p className="foot-new">
                    <span>{t("Already have a business?")}</span>
                    <Link to="/login" className="link">{t("Sign in")}</Link>
                  </p>
                </form>
              </section>

              {/* Step 2 · You */}
              <section className={`screen${step === 2 ? ' on' : ''}`} id="r2" aria-labelledby="t2">
                <button type="button" className="back" onClick={() => showStep(1)}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />{t("Back")}</button>
                <p className="stepname">{t("Step 2 of 4 · About you")}</p>
                <h2 className="title" id="t2">{t("Who is the owner?")}</h2>
                <form className="form" id="f2" onSubmit={handleStep2Submit} noValidate style={{ marginTop: '20px' }}>
                  <div className="fld">
                    <label htmlFor="nm">{t("Your name")}</label>
                    <div className={`field${nmErr ? ' err' : ''}`} id="nm-f">
                      <input
                        ref={nmRef}
                        id="nm"
                        maxLength={80}
                        autoComplete="name"
                        placeholder={t("Full name (letters only)")}
                        value={name}
                        onBlur={() => {
                          if (name || touched.nm) setNmErr(!validNm(name));
                        }}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/[0-9]/g, '').replace(/[^\p{L}\s.'-]/gu, '').slice(0, 80);
                          setTouched((t) => ({ ...t, nm: true }));
                          setName(cleaned);
                          if (validNm(cleaned)) setNmErr(false);
                        }}
                        aria-describedby="nm-e"
                      />
                    </div>
                    <p className={`msg${nmErr ? ' show' : ''}`} id="nm-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>{t("Enter your full name using letters only (no numbers).")}</span>
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="ph">{t("Mobile number")}</label>
                    <div className={`field${phErr ? ' err' : ''}`} id="ph-f">
                      <span className="cc"><i>IN</i>+91</span>
                      <input
                        ref={phRef}
                        id="ph"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        placeholder="10-digit mobile number"
                        value={phone}
                        onBlur={() => {
                          if (phone || touched.ph) setPhErr(!validPh(phone));
                        }}
                        onChange={(e) => {
                          const raw = e.target.value.slice(0, 10);
                          setTouched((t) => ({ ...t, ph: true }));
                          setPhone(raw);
                          if (/[^0-9]/.test(raw)) {
                            setPhErr(true);
                          } else if (validPh(raw)) {
                            setPhErr(false);
                          }
                        }}
                        aria-describedby="ph-h ph-e"
                      />
                    </div>
                    <p className={`msg${phErr ? ' show' : ''}`} id="ph-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>{t(getPhError(phone))}</span>
                    </p>
                    <p className="help" id="ph-h">{t('You can use this mobile number to sign in later.')}</p>
                  </div>

                  <div className="fld">
                    <label htmlFor="em">{t("Email")}</label>
                    <div className={`field${emErr ? ' err' : ''}`} id="em-f">
                      <input
                        ref={emRef}
                        id="em"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="name@yourbusiness.in"
                        value={email}
                        onBlur={() => {
                          if (email || touched.em) setEmErr(!validEm(email));
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTouched((t) => ({ ...t, em: true }));
                          setEmail(val);
                          if (/\s/.test(val) || /[^a-zA-Z0-9.@_-]/.test(val)) {
                            setEmErr(true);
                          } else if (validEm(val)) {
                            setEmErr(false);
                          }
                        }}
                        aria-describedby="em-e"
                      />
                    </div>
                    <p className={`msg${emErr ? ' show' : ''}`} id="em-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>{t(getEmError(email))}</span>
                    </p>
                  </div>

                  <div className="ref-link" style={{ width: '100%', marginTop: '6px' }}>
                    <button
                      type="button"
                      className="link"
                      aria-expanded={showReferral}
                      onClick={() => setShowReferral((open) => !open)}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: '8px 0',
                        minHeight: '40px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        textDecoration: 'none',
                        fontSize: '14px',
                        fontWeight: 600,
                      }}
                    >
                      <span>{showReferral ? t("Hide referral code") : t("Have a referral code?")}</span>
                    </button>
                    {showReferral && (
                      <div className="fld" style={{ marginTop: '4px', width: '100%' }}>
                        <label htmlFor="rf">{t("Referral code")}{' '}<span className="opt">{t("(optional)")}</span>
                        </label>
                        <div className="field" style={{ width: '100%' }}>
                          <input
                            id="rf"
                            autoComplete="off"
                            placeholder={t("Code")}
                            value={referralCode}
                            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                            style={{ textTransform: 'uppercase', width: '100%' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="btns">
                    <button className="btn ghost" type="button" onClick={() => showStep(1)}>
                      <span>{t("Back")}</span>
                    </button>
                    <button className="btn" type="submit">
                      <span>{t("Continue")}</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Step 3 · Password */}
              <section className={`screen${step === 3 ? ' on' : ''}`} id="r3" aria-labelledby="t3">
                <button type="button" className="back" onClick={() => showStep(2)}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />{t("Back")}</button>
                <p className="stepname">{t("Step 3 of 4 · Backup sign-in")}</p>
                <h2 className="title" id="t3">{t("Set a password")}</h2>
                <p className="lede">{t("You'll usually sign in with a WhatsApp code. The password is your backup, for email sign-in.")}</p>
                <form className="form" id="f3" onSubmit={handleStep3Submit} noValidate style={{ marginTop: '20px' }}>
                  <div className="fld">
                    <label htmlFor="pw">{t("Password")}</label>
                    <div className={`field${pwErr ? ' err' : ''}`} id="pw-f">
                      <input
                        ref={pwRef}
                        id="pw"
                        type={showPw ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onBlur={() => {
                          if (password || touched.pw) setPwErr(!validPw(password));
                        }}
                        onChange={(e) => {
                          setTouched((t) => ({ ...t, pw: true }));
                          setPassword(e.target.value);
                          if (validPw(e.target.value)) setPwErr(false);
                          if (touched.pw2 && e.target.value === confirmPassword) setPw2Err(false);
                        }}
                        aria-describedby="pw-h pw-e"
                      />
                      <button
                        type="button"
                        className="toggle"
                        aria-pressed={showPw}
                        aria-label={showPw ? t("Hide password") : t("Show password")}
                        onClick={() => setShowPw((v) => !v)}
                      >
                        {showPw ? t("Hide") : t("Show")}
                      </button>
                    </div>
                    <div className="meter" id="meter" data-s={pwStrength.score} aria-live="polite">
                      <span className="bars">
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <b id="mlabel">{t(pwStrength.label)}</b>
                    </div>
                    <p className="help" id="pw-h">{t("Minimum 8 characters with at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.")}</p>
                    <p className={`msg${pwErr ? ' show' : ''}`} id="pw-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>{t(getPwError(password) || 'Use at least 8 characters.')}</span>
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="pw2">{t("Confirm password")}</label>
                    <div className={`field${pw2Err ? ' err' : ''}`} id="pw2-f">
                      <input
                        ref={pw2Ref}
                        id="pw2"
                        type={showPw2 ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onBlur={() => {
                          if (confirmPassword || touched.pw2) setPw2Err(!validPw2(confirmPassword));
                        }}
                        onChange={(e) => {
                          setTouched((t) => ({ ...t, pw2: true }));
                          setConfirmPassword(e.target.value);
                          if (e.target.value === password && e.target.value.length > 0) setPw2Err(false);
                        }}
                        aria-describedby="pw2-e"
                      />
                      <button
                        type="button"
                        className="toggle"
                        aria-pressed={showPw2}
                        aria-label={showPw2 ? t("Hide password") : t("Show password")}
                        onClick={() => setShowPw2((v) => !v)}
                      >
                        {showPw2 ? t("Hide") : t("Show")}
                      </button>
                    </div>
                    <p className={`msg${pw2Err ? ' show' : ''}`} id="pw2-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>{t("The two passwords don't match.")}</span>
                    </p>
                  </div>

                  <div className="btns">
                    <button className="btn ghost" type="button" onClick={() => showStep(2)}>
                      <span>{t("Back")}</span>
                    </button>
                    <button className="btn" type="submit" id="create" disabled={creatingStep3}>
                      {creatingStep3 ? (
                        <>
                          <span className="spin" />
                          <span>{t("Creating account")}</span>
                        </>
                      ) : (
                        <span>{t("Create account")}</span>
                      )}
                    </button>
                  </div>

                  <p className="fine">{t("By continuing you agree to the")}{' '}<Link to="/terms-of-service">{t("Terms")}</Link>{' '}{t("and")}{' '}
                    <Link to="/privacy-policy">{t("Privacy Policy")}</Link>.
                  </p>
                </form>
              </section>

              {/* Step 4 · Verify */}
              <section className={`screen${step === 4 ? ' on' : ''}`} id="r4" aria-labelledby="t4">
                <button type="button" className="back" onClick={() => showStep(3)}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />{t("Back")}</button>
                <p className="stepname">{t("Step 4 of 4 · Verify")}</p>
                <h2 className="title" id="t4">{t("Enter the code")}</h2>
                <p className="lede sent-to">
                  <span>{t('Check your email at')}</span>{' '}
                  <b id="sent">{email.trim()}</b>{' '}
                  <button type="button" className="link" disabled={verifying} onClick={() => showStep(2)}>{t("Change")}</button>
                </p>
                <p className="lede"><Link to="/login">{t('Already registered? Sign in')}</Link></p>

                <div className="form">
                  <span className="label" id="ol">{t("6-digit code")}</span>
                  <div className={`otp${otpErr ? ' err' : ''}`} id="otp" role="group" aria-labelledby="ol">
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        inputMode="numeric"
                        autoComplete={i === 0 ? 'one-time-code' : 'off'}
                        maxLength={1}
                        aria-label={t("Digit {0}", { "0": i + 1 })}
                        value={digit}
                        disabled={verifying}
                        onChange={(e) => handleOtpInput(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        onPaste={handleOtpPaste}
                      />
                    ))}
                  </div>
                  <p className={`msg${otpErr ? ' show' : ''}`} id="oe" role="alert">
                    <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                    <span>
                      {t(otpErr)}{' '}
                      {otpConflict && (
                        <Link to="/login" style={{ marginLeft: '4px', fontWeight: 600 }}>{t("Sign in instead")}</Link>
                      )}
                    </span>
                  </p>
                  <p className={`verifying${verifying ? ' show' : ''}`} id="vf" role="status">
                    <span className="spin" />{t("Checking the code")}</p>
                  <div className="resend">
                    {resendSecs > 0 ? (
                      <span>{t("Resend in")}{' '}
                          <span className="t">{resendSecs}s</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="link"
                         disabled={verifying}
                         onClick={async () => {
                           setVerifying(true);
                           try {
                             await sendRegistrationEmail();
                           } catch (error) {
                             setOtpErr(error.response?.data?.error?.message || error.message || 'Could not send a new code.');
                           } finally {
                             setVerifying(false);
                           }
                        }}
                      >{t("Send a new code")}</button>
                    )}
                  </div>
                </div>
              </section>

              {/* Step 5 · Done */}
              <section className={`screen${step === 5 ? ' on' : ''}`} id="r5" aria-labelledby="t5">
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
                <h2 className="title" id="t5">
                  <span id="bname">{businessName.trim() || t("Your business")}</span>{' '}{t("is ready")}</h2>
                {pendingSession?.registrationInvoice && (
                  <div
                    style={{
                      marginBottom: '16px',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: '1px solid #d5e1d7',
                      background: '#f4f8f5',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '13.5px', color: '#09362b' }}>
                        {pendingSession.registrationInvoice.gstEnabled ? t("Tax Invoice") : t("Registration Bill")}{' '}
                        · {pendingSession.registrationInvoice.invoiceNumber}
                      </strong>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: '#e6f5ef',
                          color: '#0d6e52',
                        }}
                      >
                        ₹{((pendingSession.registrationInvoice.totalPaise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '12px', color: '#42554f' }}>
                      {pendingSession.registrationInvoice.emailedTo &&
                      pendingSession.registrationInvoice.emailStatus === 'SENT'
                        ? `Bill generated and sent to ${pendingSession.registrationInvoice.emailedTo}.`
                        : pendingSession.registrationInvoice.emailedTo
                          ? `Bill generated for ${pendingSession.registrationInvoice.emailedTo}. Live email sending requires SMTP credentials in apps/api/.env — download your bill below.`
                          : 'Your registration bill is ready to download.'}
                    </p>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={handleDownloadRegistrationBill}
                      disabled={downloadingBill}
                      style={{ alignSelf: 'flex-start', padding: '8px 14px', fontSize: '12.5px' }}
                    >
                      <span>{downloadingBill ? t("Preparing PDF...") : t("Download Bill (PDF)")}</span>
                    </button>
                  </div>
                )}
                {pendingSession?.user?.businesses?.length > 1 ? (
                  <>
                    <p className="lede">
                      {t("Both your Hotel and Restro Café panels are created under this single login. Switch anytime from Profile -> Switch Account.")}
                    </p>
                    <ul className="sum">
                      {pendingSession.user.businesses.map((biz) => (
                        <li key={biz.id}>
                          <img
                            src={
                              String(biz.category || '').toUpperCase().includes('HOTEL')
                                ? '/assets/icons/duotone/cat-stay.svg'
                                : '/assets/icons/duotone/cat-cafe.svg'
                            }
                            alt=""
                          />
                          <span>
                            <strong>{biz.name}</strong>
                            {biz.businessCode ? ` · ID ${biz.businessCode}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="btn" onClick={handleOpenCounter}>
                      <span>{t("Open Hotel & Restro Panel")}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <p className="lede">{t("Three quick things will get your counter set up. You can do them in any order.")}</p>
                    <ul className="sum">
                      <li>
                        <img src="/assets/icons/duotone/ui-list.svg" alt="" />
                        <span>{t("Add your menu or items")}</span>
                      </li>
                      <li>
                        <img src="/assets/icons/duotone/ui-document.svg" alt="" />
                        <span>{t("Add your GSTIN to issue tax invoices")}</span>
                      </li>
                      <li>
                        <img src="/assets/icons/duotone/ui-place.svg" alt="" />
                        <span>{t("Check how your place looks on Lane Map")}</span>
                      </li>
                    </ul>
                    <button type="button" className="btn" onClick={handleOpenCounter}>
                      <span>{t("Open your counter")}</span>
                    </button>
                  </>
                )}
              </section>
            </div>
          </div>

          <nav className="legal signin-foot" aria-label={t("Legal and help")}>
            <Link to="/terms-of-service">{t("Terms")}</Link>
            <Link to="/privacy-policy">{t("Privacy")}</Link>
            <button
              type="button"
              className="legal-btn"
              onClick={() => showToast('Need help? Call 1800-HEYLANE or email support@heylane.in.')}
            >{t("Help")}</button>
          </nav>
        </main>
      </div>

      <div className={`toast${toastVisible ? ' show' : ''}`} id="toast" role="status" aria-live="polite">
        {t(toastMsg)}
      </div>
    </div>
  );
}
