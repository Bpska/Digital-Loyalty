import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { creatorsApi } from '../api/creatorsApi';

export function useCreatorAuth() {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [agreed, setAgreed] = useState(false);

  // Social Links
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  // Social platform visibility toggles
  const [showInstagram, setShowInstagram] = useState(true);
  const [showFacebook, setShowFacebook] = useState(false);
  const [showLinkedIn, setShowLinkedIn] = useState(false);
  const [showYouTube, setShowYouTube] = useState(false);

  // OTP Verification
  const [showOtp, setShowOtp] = useState(false);
  const [otpVal, setOtpVal] = useState('');
  const [otpEmail, setOtpEmail] = useState('');

  // Pending State
  const [isPending, setIsPending] = useState(false);
  const [creatorName, setCreatorName] = useState('');

  const register = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    if (!agreed) {
      setErrorMsg('You must agree to the Terms & Conditions');
      return;
    }
    if (!showInstagram && !showFacebook && !showLinkedIn && !showYouTube) {
      setErrorMsg('Please select at least one social media platform and provide its profile link.');
      return;
    }

    setLoading(true);
    try {
      await creatorsApi.register({
        name,
        email,
        password,
        phone,
        instagramUrl: showInstagram ? instagramUrl : '',
        facebookUrl: showFacebook ? facebookUrl : '',
        linkedinUrl: showLinkedIn ? linkedinUrl : '',
        youtubeUrl: showYouTube ? youtubeUrl : '',
        location,
        city: '',
        state: '',
        country: '',
      });
      setOtpEmail(email);
      setShowOtp(true);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to register creator');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await creatorsApi.verifyOtp({
        email: otpEmail,
        otp: otpVal,
      });
      setIsPending(true);
      setShowOtp(false);
    } catch (err) {
      setErrorMsg(err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const login = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await creatorsApi.login({ email, password });
      const data = res?.data ?? res;

      if (data.requiresVerification) {
        setOtpEmail(data.email);
        setShowOtp(true);
        setIsRegister(false);
      } else if (data.status === 'PENDING' || data.status === 'REJECTED') {
        setCreatorName(data.name || '');
        setIsPending(true);
      } else if (data.token) {
        localStorage.setItem('creatorToken', data.token);
        localStorage.setItem('creatorName', data.name);
        navigate('/dashboard/creator');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  return {
    isRegister,
    setIsRegister,
    loading,
    errorMsg,
    setErrorMsg,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    phone,
    setPhone,
    location,
    setLocation,
    agreed,
    setAgreed,
    instagramUrl,
    setInstagramUrl,
    facebookUrl,
    setFacebookUrl,
    linkedinUrl,
    setLinkedinUrl,
    youtubeUrl,
    setYoutubeUrl,
    showInstagram,
    setShowInstagram,
    showFacebook,
    setShowFacebook,
    showLinkedIn,
    setShowLinkedIn,
    showYouTube,
    setShowYouTube,
    showOtp,
    setShowOtp,
    otpVal,
    setOtpVal,
    otpEmail,
    isPending,
    creatorName,
    register,
    verifyOtp,
    login,
  };
}
