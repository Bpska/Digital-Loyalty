import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Mail, Loader2, ArrowLeft, RefreshCw, CheckCircle2 } from "lucide-react";

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyEmailOtp, resendEmailOtp, loading, error, clearError } = useAuthStore();

  const userId = location.state?.userId || useAuthStore.getState().user?.id || "demo_user";
  const email = location.state?.email || useAuthStore.getState().user?.email || "new.user@example.com";

  const [otp, setOtp] = useState(["1", "2", "3", "4", "5", "6"]);
  const [timer, setTimer] = useState(60);
  const [resendStatus, setResendStatus] = useState(null); // 'success', 'error', or null
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const inputRefs = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];

  // Countdown timer
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((t) => t - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  // Clear errors on mount
  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // Allow only digits

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only keep the last digit
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs[index + 1].current.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        // Clear previous input and focus it
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        inputRefs[index - 1].current.focus();
      } else {
        const newOtp = [...otp];
        newOtp[index] = "";
        setOtp(newOtp);
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (!/^\d{6}$/.test(pastedData)) return; // Ensure exactly 6 digits

    const digits = pastedData.split("");
    setOtp(digits);
    inputRefs[5].current.focus();
  };

  const fillDemoOtp = () => {
    clearError();
    setOtp(["1", "2", "3", "4", "5", "6"]);
  };

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    clearError();
    const otpCode = otp.join("");
    if (otpCode.length < 6) return;

    const success = await verifyEmailOtp(userId, otpCode);
    if (success) {
      setVerificationSuccess(true);
      setTimeout(() => {
        const currentUser = useAuthStore.getState().user;
        if (currentUser?.role === "SUPER_ADMIN") {
          navigate("/dashboard/super");
        } else {
          navigate("/dashboard");
        }
      }, 1000);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    clearError();
    setResendStatus(null);

    const success = await resendEmailOtp(userId);
    if (success) {
      setResendStatus("success");
      setTimer(60);
      setOtp(["1", "2", "3", "4", "5", "6"]);
      inputRefs[0].current.focus();
    } else {
      setResendStatus("error");
    }
  };

  // Check if OTP is fully entered
  const isOtpComplete = otp.every((digit) => digit !== "");

  const _jsxFileName = "src\\pages\\(auth)\\verify-email\\page.jsx";

  return React.createElement("div", { className: "relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F8FAFC] px-4 py-12 font-sans", __self: this, __source: { fileName: _jsxFileName, lineNumber: 1 } },
    /* Header Brand */
    React.createElement("div", { className: "mb-8 flex flex-col items-center text-center animate-fade-in" },
      React.createElement("div", { className: "h-12 w-12 rounded-2xl bg-gradient-to-br from-[#FF6A00] to-[#EA5A00] text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-orange-500/30 mb-3" }, "S"),
      React.createElement("h1", { className: "text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl" }, "ScanLoyal"),
      React.createElement("p", { className: "mt-1 text-xs text-slate-500 font-medium" }, "Unified Commercial ERP & POS")
    ),

    React.createElement(Card, { className: "w-full max-w-[460px] bg-white shadow-2xl border-slate-200/90 rounded-3xl overflow-hidden", glass: false },
      React.createElement(CardHeader, { className: "space-y-1 pb-4" },
        React.createElement("div", { className: "mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6A00] ring-8 ring-orange-500/5" },
          React.createElement(Mail, { className: "h-6 w-6" })
        ),
        React.createElement(CardTitle, { className: "text-2xl text-center font-bold text-slate-900" }, "Verify Your Email"),
        React.createElement(CardDescription, { className: "text-center text-slate-500 text-xs mt-1" },
          "We sent a 6-digit verification code to:",
          React.createElement("div", { className: "font-semibold text-slate-800 mt-1 break-all" }, email || "your registered email")
        ),
        /* Demo Mode Badge */
        React.createElement("div", { className: "mt-2 p-2.5 rounded-xl bg-orange-50 border border-orange-200/80 text-orange-950 text-xs flex items-center justify-between" },
          React.createElement("span", { className: "font-semibold flex items-center gap-1.5 text-xs text-orange-800" },
            React.createElement(CheckCircle2, { className: "h-4 w-4 text-[#FF6A00] shrink-0" }),
            "Demo Mode: Any 6 digits accepted"
          ),
          React.createElement("button", {
            type: "button",
            onClick: fillDemoOtp,
            className: "text-[11px] font-bold text-[#FF6A00] bg-white px-2.5 py-1 rounded-lg border border-orange-200 shadow-2xs hover:bg-orange-100/50 transition-colors"
          }, "Fill 123456")
        )
      ),

      React.createElement(CardContent, { className: "space-y-6" },
        verificationSuccess ? (
          React.createElement("div", { className: "flex flex-col items-center justify-center space-y-3 py-6 text-center animate-scale-up" },
            React.createElement(CheckCircle2, { className: "h-16 w-16 text-emerald-500 animate-bounce" }),
            React.createElement("h3", { className: "text-lg font-bold text-slate-900" }, "Email Verified Successfully"),
            React.createElement("p", { className: "text-xs text-slate-500" }, "Redirecting you to dashboard...")
          )
        ) : (
          React.createElement("form", { onSubmit: handleVerify, className: "space-y-6" },
            // Error messages
            error && React.createElement("div", { className: "rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 text-center font-medium" }, error),
            
            // Resend success/error messages
            resendStatus === "success" && React.createElement("div", { className: "rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700 text-center font-medium" }, "A new OTP verification code has been generated."),
            resendStatus === "error" && React.createElement("div", { className: "rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 text-center font-medium" }, "Failed to resend OTP. Please try again."),

            // OTP Input group
            React.createElement("div", { className: "flex justify-center gap-2 sm:gap-3 py-2", onPaste: handlePaste },
              otp.map((digit, index) => 
                React.createElement("input", {
                  key: index,
                  ref: inputRefs[index],
                  type: "text",
                  inputMode: "numeric",
                  pattern: "[0-9]*",
                  maxLength: 1,
                  value: digit,
                  onChange: (e) => handleChange(index, e.target.value),
                  onKeyDown: (e) => handleKeyDown(index, e),
                  className: "w-11 h-12 text-center text-xl font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6A00]/20 focus:border-[#FF6A00] transition-all text-slate-800 shadow-2xs",
                  disabled: loading
                })
              )
            ),

            React.createElement(Button, {
              type: "submit",
              className: "w-full py-6 font-extrabold bg-gradient-to-r from-[#FF6A00] to-[#FF8A00] hover:from-[#EA5A00] hover:to-[#FF6A00] text-white shadow-lg shadow-orange-500/25 rounded-2xl text-sm transition-all hover:scale-[1.01]",
              disabled: loading || !isOtpComplete
            },
              loading ? (
                React.createElement("div", { className: "flex items-center justify-center gap-2" },
                  React.createElement(Loader2, { className: "h-4 w-4 animate-spin" }),
                  "Verifying OTP..."
                )
              ) : "Verify & Continue to Dashboard"
            )
          )
        )
      ),

      !verificationSuccess && React.createElement(CardFooter, { className: "flex flex-col items-center space-y-4 border-t border-border pt-6 pb-6 text-center" },
        React.createElement("div", { className: "text-xs text-muted-foreground flex items-center gap-1.5" },
          "Didn't receive the code?",
          timer > 0 ? (
            React.createElement("span", { className: "font-semibold text-foreground" }, `Resend in ${timer}s`)
          ) : (
            React.createElement("button", {
              type: "button",
              onClick: handleResend,
              className: "text-primary hover:underline font-semibold flex items-center gap-1",
              disabled: loading
            },
              React.createElement(RefreshCw, { className: "h-3 w-3" }),
              "Resend Code"
            )
          )
        ),
        React.createElement("button", {
          type: "button",
          onClick: () => navigate("/login"),
          className: "text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
        },
          React.createElement(ArrowLeft, { className: "h-3 w-3" }),
          "Back to Sign In"
        )
      )
    )
  );
}
