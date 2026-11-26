import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';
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
  { id: 'grocery', label: 'Grocery & Kirana', icon: '/assets/icons/duotone/cat-grocery.svg', canonical: 'KIRANA' },
  { id: 'pharmacy', label: 'Pharmacy', icon: '/assets/icons/duotone/cat-pharmacy.svg', canonical: 'PHARMACY' },
  { id: 'salon', label: 'Salon', icon: '/assets/icons/duotone/cat-salon.svg', canonical: 'SALON' },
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

export default function RegisterBusinessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { registerBusiness, setAuth, clearError } = useAuthStore();
  const { setRole, setBusinessCategory } = useMockSessionStore();

  // Language & Toast
  const [lang, setLang] = useState('en');
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  // Step: 1..5
  const [step, setStep] = useState(1);

  // Step 1: Business
  const [cat, setCat] = useState('cafe');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [locating, setLocating] = useState(false);
  const [bnErr, setBnErr] = useState(false);

  // Step 2: Owner (no phone validation)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(() => String(location.state?.phone || ''));
  const [email, setEmail] = useState('');
  const [referralCode, setReferralCode] = useState('');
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
  const [verifying, setVerifying] = useState(false);
  const [resendSecs, setResendSecs] = useState(30);

  // Step 5: Pending deferred session commit
  const [pendingSession, setPendingSession] = useState(null);

  // Field refs
  const bnRef = useRef(null);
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
      } catch (_) {}
    }, 30);
  }, []);

  // Validation helpers (note: NO phone format/length regex validation)
  const validBn = (v) => v.trim().length >= 2;
  const validNm = (v) => v.trim().length >= 2;
  const validPh = (v) => v.trim().length > 0;
  const validEm = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
  const validPw = (v) => v.length >= 8;
  const validPw2 = (v) => v === password && v.length > 0;

  const handleUseLocation = () => {
    if (locating) return;
    if (!navigator.geolocation) {
      setAddress('Near Master Canteen, Bhubaneswar');
      showToast('Location filled in. Edit it if it is not right.');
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
          setAddress(data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        } catch {
          setAddress(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        }
        setLocating(false);
        showToast('Location filled in. Edit it if it is not right.');
      },
      () => {
        setAddress('Near Master Canteen, Bhubaneswar');
        setLocating(false);
        showToast('Location filled in. Edit it if it is not right.');
      },
      { timeout: 6000 }
    );
  };

  // Step 1 submit
  const handleStep1Submit = (e) => {
    e.preventDefault();
    const ok = validBn(businessName);
    setBnErr(!ok);
    if (!ok) {
      bnRef.current?.focus();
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
    window.setTimeout(() => {
      setCreatingStep3(false);
      setOtpDigits(['', '', '', '', '', '']);
      setOtpErr('');
      setOtpConflict(false);
      setResendSecs(30);
      showStep(4);
    }, 450);
  };

  const canonicalCategory =
    CATEGORIES.find((c) => c.id === cat)?.canonical || 'CAFE';

  // Step 4 OTP verify + live backend registration
  const runVerifyAndRegister = useCallback(
    async (code) => {
      if (verifying) return;
      setVerifying(true);
      setOtpErr('');
      setOtpConflict(false);
      clearError();

      try {
        if (code !== '123456') {
          await new Promise((r) => setTimeout(r, 350));
          setOtpErr("That code doesn't match. Check the WhatsApp message and try again.");
          setOtpDigits(['', '', '', '', '', '']);
          window.setTimeout(() => otpRefs.current[0]?.focus(), 20);
          return;
        }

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
          { deferStoreCommit: true }
        );

        if (result && result.ok) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('klyro_business_category', canonicalCategory);
            try {
              localStorage.setItem('hl_biz_intro_seen', '1');
            } catch (_) {}
          }
          setPendingSession({
            user: result.user,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            category: canonicalCategory,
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
      name,
      navigate,
      password,
      phone,
      referralCode,
      registerBusiness,
      showStep,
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

  const handleOpenCounter = () => {
    const targetCategory = pendingSession?.category || canonicalCategory;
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
    navigate(getCategoryLandingRoute(targetCategory), { replace: true });
  };

  const handleSelectLang = (nextLang) => {
    setLang(nextLang);
    if (nextLang === 'or') {
      showToast('Odia text arrives with the translation pass.');
    }
  };

  const pwStrength = getPasswordStrength(password);

  return (
    <div className="hl-auth hl-auth-register">
      <div className="page">
        <HeyLaneAuthBrand
          headline="Open your counter on HeyLane."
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
                aria-label="Progress"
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
                <p className="stepname">Step 1 of 4 · Your business</p>
                <h2 className="title" id="t1">What do you run?</h2>
                <form className="form" id="f1" onSubmit={handleStep1Submit} noValidate style={{ marginTop: '20px' }}>
                  <fieldset className="cats" aria-label="Business type" style={{ marginBottom: '22px' }}>
                    {CATEGORIES.map((c) => (
                      <label key={c.id} className="cat">
                        <input
                          type="radio"
                          name="cat"
                          value={c.id}
                          checked={cat === c.id}
                          onChange={() => setCat(c.id)}
                        />
                        <span className="cat-box">
                          <img src={c.icon} alt="" />
                          <span>{c.label}</span>
                        </span>
                      </label>
                    ))}
                    <label className="cat">
                      <input type="radio" name="cat" value="clinic" disabled />
                      <span className="cat-box">
                        <img src="/assets/icons/duotone/cat-clinic.svg" alt="" />
                        <span>Clinic</span>
                        <span
                          className="soon"
                          style={{
                            boxShadow: 'none',
                            marginLeft: '2px',
                            padding: '0 8px',
                            background: 'var(--hl-gold-tint)',
                          }}
                        >
                          SOON
                        </span>
                      </span>
                    </label>
                  </fieldset>

                  <div className="fld">
                    <label htmlFor="bn">Business name</label>
                    <div className={`field${bnErr ? ' err' : ''}`} id="bn-f">
                      <input
                        ref={bnRef}
                        id="bn"
                        autoComplete="organization"
                        placeholder="As customers know it"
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
                      <span>Enter your business name.</span>
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="ad">
                      Area or address <span className="opt">(optional)</span>
                    </label>
                    <div className="field">
                      <input
                        id="ad"
                        autoComplete="street-address"
                        placeholder="Street and area, Bhubaneswar"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>
                    <button type="button" className="loc" id="loc" onClick={handleUseLocation}>
                      <img src="/assets/icons/duotone/ui-locate.svg" alt="" />
                      <span>{locating ? 'Locating...' : 'Use my current location'}</span>
                    </button>
                  </div>

                  <div className="btns one">
                    <button className="btn" type="submit">
                      <span>Continue</span>
                    </button>
                  </div>

                  <p className="foot-new">
                    <span>Already have a business?</span>
                    <Link to="/login" className="link">Sign in</Link>
                  </p>
                </form>
              </section>

              {/* Step 2 · You */}
              <section className={`screen${step === 2 ? ' on' : ''}`} id="r2" aria-labelledby="t2">
                <button type="button" className="back" onClick={() => showStep(1)}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />
                  Back
                </button>
                <p className="stepname">Step 2 of 4 · About you</p>
                <h2 className="title" id="t2">Who is the owner?</h2>
                <form className="form" id="f2" onSubmit={handleStep2Submit} noValidate style={{ marginTop: '20px' }}>
                  <div className="fld">
                    <label htmlFor="nm">Your name</label>
                    <div className={`field${nmErr ? ' err' : ''}`} id="nm-f">
                      <input
                        ref={nmRef}
                        id="nm"
                        autoComplete="name"
                        placeholder="Full name"
                        value={name}
                        onBlur={() => {
                          if (name || touched.nm) setNmErr(!validNm(name));
                        }}
                        onChange={(e) => {
                          setTouched((t) => ({ ...t, nm: true }));
                          setName(e.target.value);
                          if (validNm(e.target.value)) setNmErr(false);
                        }}
                        aria-describedby="nm-e"
                      />
                    </div>
                    <p className={`msg${nmErr ? ' show' : ''}`} id="nm-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>Enter your name.</span>
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="ph">Mobile number</label>
                    <div className={`field${phErr ? ' err' : ''}`} id="ph-f">
                      <span className="cc"><i>IN</i>+91</span>
                      <input
                        ref={phRef}
                        id="ph"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        maxLength={20}
                        placeholder="00000 00000"
                        value={phone}
                        onBlur={() => {
                          if (phone || touched.ph) setPhErr(!validPh(phone));
                        }}
                        onChange={(e) => {
                          setTouched((t) => ({ ...t, ph: true }));
                          setPhone(e.target.value);
                          if (validPh(e.target.value)) setPhErr(false);
                        }}
                        aria-describedby="ph-h ph-e"
                      />
                    </div>
                    <p className={`msg${phErr ? ' show' : ''}`} id="ph-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>Enter your mobile number.</span>
                    </p>
                    <p className="help" id="ph-h">
                      We&apos;ll check it with a code on WhatsApp. This is your sign-in number.
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="em">Email</label>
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
                          setTouched((t) => ({ ...t, em: true }));
                          setEmail(e.target.value);
                          if (validEm(e.target.value)) setEmErr(false);
                        }}
                        aria-describedby="em-e"
                      />
                    </div>
                    <p className={`msg${emErr ? ' show' : ''}`} id="em-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>Enter an email like name@yourbusiness.in.</span>
                    </p>
                  </div>

                  <details className="demo ref-link" style={{ border: 0, marginTop: '6px' }}>
                    <summary style={{ minHeight: '44px' }}>
                      <span className="lab link" style={{ textDecoration: 'none' }}>
                        Have a referral code?
                      </span>
                    </summary>
                    <div className="fld" style={{ marginTop: '4px' }}>
                      <label htmlFor="rf">
                        Referral code <span className="opt">(optional)</span>
                      </label>
                      <div className="field">
                        <input
                          id="rf"
                          autoComplete="off"
                          placeholder="Code"
                          value={referralCode}
                          onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                          style={{ textTransform: 'uppercase' }}
                        />
                      </div>
                    </div>
                  </details>

                  <div className="btns">
                    <button className="btn ghost" type="button" onClick={() => showStep(1)}>
                      <span>Back</span>
                    </button>
                    <button className="btn" type="submit">
                      <span>Continue</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Step 3 · Password */}
              <section className={`screen${step === 3 ? ' on' : ''}`} id="r3" aria-labelledby="t3">
                <button type="button" className="back" onClick={() => showStep(2)}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />
                  Back
                </button>
                <p className="stepname">Step 3 of 4 · Backup sign-in</p>
                <h2 className="title" id="t3">Set a password</h2>
                <p className="lede">
                  You&apos;ll usually sign in with a WhatsApp code. The password is your backup, for email sign-in.
                </p>
                <form className="form" id="f3" onSubmit={handleStep3Submit} noValidate style={{ marginTop: '20px' }}>
                  <div className="fld">
                    <label htmlFor="pw">Password</label>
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
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPw((v) => !v)}
                      >
                        {showPw ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <div className="meter" id="meter" data-s={pwStrength.score} aria-live="polite">
                      <span className="bars">
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <b id="mlabel">{pwStrength.label}</b>
                    </div>
                    <p className="help" id="pw-h">
                      At least 8 characters. Add a capital letter, a number and a symbol to make it stronger.
                    </p>
                    <p className={`msg${pwErr ? ' show' : ''}`} id="pw-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>Use at least 8 characters.</span>
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="pw2">Confirm password</label>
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
                        aria-label={showPw2 ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPw2((v) => !v)}
                      >
                        {showPw2 ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <p className={`msg${pw2Err ? ' show' : ''}`} id="pw2-e" role="alert">
                      <img src="/assets/icons/duotone/ui-info.svg" alt="" />
                      <span>The two passwords don&apos;t match.</span>
                    </p>
                  </div>

                  <div className="btns">
                    <button className="btn ghost" type="button" onClick={() => showStep(2)}>
                      <span>Back</span>
                    </button>
                    <button className="btn" type="submit" id="create" disabled={creatingStep3}>
                      {creatingStep3 ? (
                        <>
                          <span className="spin" />
                          <span>Creating account</span>
                        </>
                      ) : (
                        <span>Create account</span>
                      )}
                    </button>
                  </div>

                  <p className="fine">
                    By continuing you agree to the <Link to="/terms-of-service">Terms</Link> and{' '}
                    <Link to="/privacy-policy">Privacy Policy</Link>.
                  </p>
                </form>
              </section>

              {/* Step 4 · Verify */}
              <section className={`screen${step === 4 ? ' on' : ''}`} id="r4" aria-labelledby="t4">
                <button type="button" className="back" onClick={() => showStep(3)}>
                  <img src="/assets/icons/duotone/ui-back.svg" alt="" />
                  Back
                </button>
                <p className="stepname">Step 4 of 4 · Verify</p>
                <h2 className="title" id="t4">Enter the code</h2>
                <p className="lede sent-to">
                  <span>Sent on WhatsApp to</span>{' '}
                  <b id="sent">{formatSentPhone(phone)}</b>{' '}
                  <button type="button" className="link" onClick={() => showStep(2)}>
                    Change
                  </button>
                </p>

                <div className="form">
                  <span className="label" id="ol">6-digit code</span>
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
                        aria-label={`Digit ${i + 1}`}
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
                      {otpErr}{' '}
                      {otpConflict && (
                        <Link to="/login" style={{ marginLeft: '4px', fontWeight: 600 }}>
                          Sign in instead
                        </Link>
                      )}
                    </span>
                  </p>
                  <p className={`verifying${verifying ? ' show' : ''}`} id="vf" role="status">
                    <span className="spin" />
                    Checking the code
                  </p>
                  <div className="resend">
                    {resendSecs > 0 ? (
                      <span>
                        Resend in{' '}
                        <span className="t">0:{String(resendSecs).padStart(2, '0')}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setResendSecs(30);
                          showToast('New code sent on WhatsApp');
                        }}
                      >
                        Send a new code
                      </button>
                    )}
                  </div>
                  <div className="alt" style={{ justifyContent: 'flex-start' }}>
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setResendSecs(30);
                        showToast('Code sent by SMS to the same number');
                      }}
                    >
                      Get the code by SMS instead
                    </button>
                  </div>
                  <p className="help" style={{ marginTop: '12px' }}>Verification code: 123456</p>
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
                  <span id="bname">{businessName.trim() || 'Your business'}</span> is ready
                </h2>
                <p className="lede">
                  Three quick things will get your counter set up. You can do them in any order.
                </p>
                <ul className="sum">
                  <li>
                    <img src="/assets/icons/duotone/ui-list.svg" alt="" />
                    <span>Add your menu or items</span>
                  </li>
                  <li>
                    <img src="/assets/icons/duotone/ui-document.svg" alt="" />
                    <span>Add your GSTIN to issue tax invoices</span>
                  </li>
                  <li>
                    <img src="/assets/icons/duotone/ui-place.svg" alt="" />
                    <span>Check how your place looks on Lane Map</span>
                  </li>
                </ul>
                <button type="button" className="btn" onClick={handleOpenCounter}>
                  <span>Open your counter</span>
                </button>
              </section>
            </div>
          </div>

          <nav className="legal signin-foot" aria-label="Legal and help">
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
