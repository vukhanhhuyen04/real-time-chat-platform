import { useState, useEffect } from "react";
import "./Authpage.css";
import { authAPI } from "../services/api.services";

// ── Watercolor SVG blobs (left panel background) ──
const WatercolorBlobs = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 260 560"
    style={{
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: 0,
    }}
  >
    <defs>
      <filter id="wc1" x="-60%" y="-60%" width="220%" height="220%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="6" seed="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="38" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="wc2" x="-60%" y="-60%" width="220%" height="220%">
        <feTurbulence type="fractalNoise" baseFrequency="0.016 0.012" numOctaves="6" seed="11" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="30" xChannelSelector="G" yChannelSelector="R" />
      </filter>
      <filter id="wc3" x="-60%" y="-60%" width="220%" height="220%">
        <feTurbulence type="fractalNoise" baseFrequency="0.010 0.015" numOctaves="7" seed="22" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="42" xChannelSelector="R" yChannelSelector="B" />
      </filter>
      <filter id="b24"><feGaussianBlur stdDeviation="24" /></filter>
      <filter id="b16"><feGaussianBlur stdDeviation="16" /></filter>
      <filter id="b30"><feGaussianBlur stdDeviation="30" /></filter>
    </defs>

    {/* Gold top-right bleed */}
    <g filter="url(#wc1)">
      <ellipse cx="215" cy="70" rx="95" ry="80" fill="rgba(245,200,0,0.36)" filter="url(#b24)" />
    </g>
    <g filter="url(#wc2)">
      <ellipse cx="190" cy="40" rx="50" ry="35" fill="rgba(255,228,0,0.20)" filter="url(#b16)" />
    </g>

    {/* Lime green mid-left spread */}
    <g filter="url(#wc3)">
      <ellipse cx="60" cy="290" rx="110" ry="120" fill="rgba(100,200,60,0.18)" filter="url(#b30)" />
    </g>
    <g filter="url(#wc1)">
      <ellipse cx="20" cy="340" rx="70" ry="80" fill="rgba(80,190,50,0.13)" filter="url(#b24)" />
    </g>

    {/* Lime bottom-right spread */}
    <g filter="url(#wc2)">
      <ellipse cx="205" cy="495" rx="105" ry="85" fill="rgba(150,212,0,0.26)" filter="url(#b30)" />
    </g>

    {/* Soft white paper highlight center */}
    <g filter="url(#wc1)">
      <ellipse cx="130" cy="195" rx="70" ry="55" fill="rgba(255,255,255,0.12)" filter="url(#b24)" />
    </g>

    {/* Warm gold streak mid */}
    <g filter="url(#wc3)">
      <ellipse cx="160" cy="410" rx="55" ry="35" fill="rgba(232,192,0,0.18)" filter="url(#b16)" />
    </g>
  </svg>
);

// ── Coupe cocktail glass logo (white, for dark green background) ──
const CocktailLogo = ({ size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Coupe bowl */}
    <path
      d="M4 4 Q3.5 13 12 16 Q20.5 13 20 4 Z"
      fill="rgba(255,255,255,0.18)"
      stroke="rgba(255,255,255,0.90)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {/* Liquid fill inside bowl */}
    <path
      d="M6 7 Q5.8 13 12 15 Q18.2 13 18 7 Z"
      fill="rgba(255,255,255,0.22)"
    />
    {/* Stem */}
    <line
      x1="12" y1="16"
      x2="12" y2="20"
      stroke="rgba(255,255,255,0.90)"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Base */}
    <line
      x1="8.5" y1="20"
      x2="15.5" y2="20"
      stroke="rgba(255,255,255,0.90)"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Cherry garnish */}
    <circle cx="13" cy="11" r="2" fill="#f5c800" />
    {/* Cherry stem */}
    <path
      d="M13 9 Q15 6.5 17 7"
      fill="none"
      stroke="rgba(255,255,255,0.75)"
      strokeWidth="1"
      strokeLinecap="round"
    />
    {/* Straw */}
    <line
      x1="8.5" y1="4.5"
      x2="10" y2="14"
      stroke="#c8e000"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.85"
    />
  </svg>
);

// ── Eye icon ──
const EyeIcon = ({ open }) =>
  open ? (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  ) : (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  );

// ── Main component ──
export default function AuthPage({ onAuthSuccess }) {
  const [tab, setTab] = useState("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // ── State thêm cho OTP đăng ký ──
  const [registerStep, setRegisterStep] = useState("form"); // "form" | "otp"
  const [otpCode, setOtpCode] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);

  const [loginForm, setLoginForm] = useState({ email: "", password: "", remember: false });
  const [registerForm, setRegisterForm] = useState({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "" });
  const [forgotForm, setForgotForm] = useState({ email: "" });
  
  //stage cho otp quên mật khẩu
  const [forgotStep, setForgotStep] = useState("email");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotPwd, setShowForgotPwd] = useState(false);
  const [showForgotConfirmPwd, setShowForgotConfirmPwd] = useState(false);
  const [forgotOtpVerified, setForgotOtpVerified] = useState(false);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 5000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(""), 5000);
    return () => clearTimeout(t);
  }, [successMsg]);

  // Đếm ngược nút gửi lại OTP
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const t = setInterval(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [resendCountdown]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setRegisterStep("form");
    setOtpCode("");
    setResendCountdown(0);
    setError("");
    setSuccessMsg("");
    setShowPwd(false);
    setShowConfirmPwd(false);
    setForgotStep("email");
    setForgotOtp("");
    setForgotNewPassword("");
    setForgotConfirmPassword("");
    setShowForgotPwd(false);
    setShowForgotConfirmPwd(false);
    setForgotOtpVerified(false);
  };

  //--Mật khẩu phải khó--
  const passwordChecks = {
    minLength: registerForm.password.length >= 8,
    hasUpper: /[A-Z]/.test(registerForm.password),
    hasLower: /[a-z]/.test(registerForm.password),
    hasNumber: /\d/.test(registerForm.password),
    hasSpecial: /[^A-Za-z\d]/.test(registerForm.password),
  };

  const isStrongPassword = Object.values(passwordChecks).every(Boolean);
  const forgotPasswordChecks = {
    minLength: forgotNewPassword.length >= 8,
    hasUpper: /[A-Z]/.test(forgotNewPassword),
    hasLower: /[a-z]/.test(forgotNewPassword),
    hasNumber: /\d/.test(forgotNewPassword),
    hasSpecial: /[^A-Za-z\d]/.test(forgotNewPassword),
  };

  const isStrongForgotPassword = Object.values(forgotPasswordChecks).every(Boolean);
  // ── Login ──
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!loginForm.email || !loginForm.password) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    setIsLoading(true);
    try {
      await onAuthSuccess("login", {
        email: loginForm.email,
        password: loginForm.password,
        remember: loginForm.remember,
      });
    } catch (err) {
      setError(err?.response?.data?.message || "Email hoặc mật khẩu không đúng.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Đăng ký bước 1: validate form rồi gửi OTP ──
  const handleRegisterSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!registerForm.firstName || !registerForm.email || !registerForm.password) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }
    if (registerForm.password !== registerForm.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (registerForm.password.length < 8) {
      setError("Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }
    setIsLoading(true);
    try {
      await authAPI.registerSendOtp(registerForm.email);
      setRegisterStep("otp");
      setOtpCode("");
      setSuccessMsg(`Mã OTP đã gửi tới ${registerForm.email}`);
      setResendCountdown(60);
    } catch (err) {
      setError(err?.response?.data?.message || "Không thể gửi OTP, thử lại sau.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Đăng ký bước 2: xác minh OTP + tạo tài khoản ──
  const handleRegisterVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!otpCode || otpCode.length !== 6) {
      setError("Vui lòng nhập mã OTP 6 chữ số.");
      return;
    }
    setIsLoading(true);
    try {
      const name = `${registerForm.firstName} ${registerForm.lastName}`.trim();
      await authAPI.registerVerifyOtp(name, registerForm.email, registerForm.password, otpCode);
      setSuccessMsg("Đăng ký thành công! Hãy đăng nhập.");
      setTab("login");
      setRegisterStep("form");
      setOtpCode("");
      setRegisterForm({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "" });
    } catch (err) {
      setError(err?.response?.data?.message || "Đăng ký thất bại, vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Gửi lại OTP ──
  const handleResendOtp = async () => {
    if (resendCountdown > 0) return;
    setError("");
    setIsLoading(true);
    try {
      await authAPI.registerSendOtp(registerForm.email);
      setSuccessMsg("Đã gửi lại mã OTP.");
      setResendCountdown(60);
      setOtpCode("");
    } catch (err) {
      setError(err?.response?.data?.message || "Không thể gửi lại OTP.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Forgot password ──
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!forgotForm.email) {
      setError("Vui lòng nhập email để khôi phục mật khẩu.");
      return;
    }

    setIsLoading(true);
    try {
      await authAPI.forgotPasswordSendOtp(forgotForm.email);
      setSuccessMsg("Mã OTP đã được gửi tới email của bạn.");
      setForgotStep("otp");
    } catch (err) {
      setError(err?.response?.data?.message || "Không thể gửi OTP.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyForgotOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!forgotForm.email || !forgotOtp) {
      setError("Vui lòng nhập email và mã OTP.");
      return;
    }

    if (forgotOtp.length !== 6) {
      setError("Vui lòng nhập mã OTP 6 chữ số.");
      return;
    }

    setIsLoading(true);
    try {
      await authAPI.verifyForgotOtp(forgotForm.email, forgotOtp);
      setSuccessMsg("Xác minh OTP thành công.");
      setForgotOtpVerified(true);
      setForgotStep("newPassword");
    } catch (err) {
      setError(err?.response?.data?.message || "OTP không hợp lệ hoặc đã hết hạn.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!forgotOtpVerified) {
      setError("Bạn cần xác minh OTP trước.");
      return;
    }

    if (!forgotForm.email || !forgotNewPassword || !forgotConfirmPassword) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    if (forgotNewPassword !== forgotConfirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    if (!isStrongForgotPassword) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.");
      return;
    }

    setIsLoading(true);
    try {
      await authAPI.resetPasswordAfterVerifiedOtp(
        forgotForm.email,
        forgotNewPassword,
        forgotConfirmPassword
      );

      setSuccessMsg("Đặt lại mật khẩu thành công. Hãy đăng nhập lại.");
      setForgotForm({ email: "" });
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setForgotOtpVerified(false);
      setForgotStep("email");
      setTab("login");
    } catch (err) {
      setError(err?.response?.data?.message || "Không thể đặt lại mật khẩu.");
    } finally {
      setIsLoading(false);
    }
  };

  const leftContent = {
    login: {
      title: "Chào mừng trở lại!",
      sub: "Đăng nhập để tiếp tục trò chuyện cùng bạn bè và đồng nghiệp.",
    },
    register:
      registerStep === "otp"
        ? {
            title: "Xác nhận email",
            sub: `Nhập mã 6 chữ số đã gửi tới ${registerForm.email}`,
          }
        : {
            title: "Tạo tài khoản mới",
            sub: "Đăng ký miễn phí và bắt đầu kết nối ngay hôm nay.",
          },
    forgot:
      forgotStep === "otp"
        ? {
            title: "Xác minh OTP",
            sub: `Nhập mã 6 chữ số đã gửi tới ${forgotForm.email}`,
          }
        : forgotStep === "newPassword"
        ? {
            title: "Đặt mật khẩu mới",
            sub: "Nhập mật khẩu mới để hoàn tất khôi phục tài khoản.",
          }
        : {
            title: "Quên mật khẩu?",
            sub: "Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP để xác minh.",
          },
  };

  const dotIndex = tab === "login" ? 0 : tab === "register" ? 1 : 2;

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="auth-left">
          <WatercolorBlobs />

          <div className="auth-brand">
            <div className="auth-brand-icon">
              <CocktailLogo size={22} />
            </div>
            <span
              className="auth-brand-text"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 20, fontWeight: 600, letterSpacing: 0.3 }}
            >
              Cocktails
            </span>
          </div>

          <div className="auth-left-title">{leftContent[tab].title}</div>
          <div className="auth-left-sub">{leftContent[tab].sub}</div>

          <div className="auth-dots">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`auth-dot ${i === dotIndex ? "active" : ""}`} />
            ))}
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-tabs">
            <button onClick={() => switchTab("login")} className={`auth-tab-btn ${tab === "login" ? "active" : ""}`} type="button">
              Đăng nhập
            </button>
            <button onClick={() => switchTab("register")} className={`auth-tab-btn ${tab === "register" ? "active" : ""}`} type="button">
              Đăng ký
            </button>
            {tab === "forgot" && (
              <button className="auth-tab-btn active" type="button">Quên mật khẩu</button>
            )}
          </div>

          <div className="auth-alert-wrap">
            {(error || successMsg) && (
              <div className={`auth-alert ${error ? "error" : "success"}`}>
                <span>{error || successMsg}</span>
                <button onClick={() => { setError(""); setSuccessMsg(""); }} className="auth-alert-close" type="button">✕</button>
              </div>
            )}
          </div>

          {/* ── LOGIN ── */}
          {tab === "login" && (
            <form onSubmit={handleLogin} className="auth-form">
              <FormField label="Email">
                <FormInput type="email" placeholder="example@email.com" value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
              </FormField>

              <FormField label="Mật khẩu">
                <PasswordInput placeholder="••••••••" value={loginForm.password}
                  show={showPwd} onToggle={() => setShowPwd(!showPwd)}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
              </FormField>

              <div className="auth-login-actions">
                <label className="auth-checkbox-label">
                  <input type="checkbox" className="auth-checkbox" checked={loginForm.remember}
                    onChange={(e) => setLoginForm({ ...loginForm, remember: e.target.checked })} />
                  <span>Ghi nhớ đăng nhập</span>
                </label>
                <button type="button" className="auth-link-btn" onClick={() => switchTab("forgot")}>
                  Quên mật khẩu?
                </button>
              </div>

              <SubmitBtn loading={isLoading}>Đăng nhập</SubmitBtn>

              <div className="auth-bottom-text">
                Chưa có tài khoản?{" "}
                <button type="button" onClick={() => switchTab("register")} className="auth-switch-btn">Đăng ký ngay</button>
              </div>
            </form>
          )}

          {/* ── REGISTER bước 1: điền form ── */}
          {tab === "register" && registerStep === "form" && (
            <form onSubmit={handleRegisterSendOtp} className="auth-form">
              <div className="auth-name-row">
                <FormField label="Họ" style={{ flex: 1 }}>
                  <FormInput type="text" placeholder="Nguyễn" value={registerForm.firstName}
                    onChange={(e) => setRegisterForm({ ...registerForm, firstName: e.target.value })} />
                </FormField>
                <FormField label="Tên" style={{ flex: 1 }}>
                  <FormInput type="text" placeholder="Văn A" value={registerForm.lastName}
                    onChange={(e) => setRegisterForm({ ...registerForm, lastName: e.target.value })} />
                </FormField>
              </div>

              <FormField label="Email">
                <FormInput type="email" placeholder="example@email.com" value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} />
              </FormField>

              <FormField label="Mật khẩu">
                <PasswordInput
                  placeholder="Tối thiểu 8 ký tự, có hoa, thường, số, ký tự đặc biệt"
                  value={registerForm.password}
                  show={showPwd}
                  onToggle={() => setShowPwd(!showPwd)}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, password: e.target.value })
                  }
                />

                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                  <PasswordRule
                    ok={passwordChecks.minLength}
                    text="Ít nhất 8 ký tự"
                  />
                  <PasswordRule
                    ok={passwordChecks.hasUpper}
                    text="Có ít nhất 1 chữ hoa"
                  />
                  <PasswordRule
                    ok={passwordChecks.hasLower}
                    text="Có ít nhất 1 chữ thường"
                  />
                  <PasswordRule
                    ok={passwordChecks.hasNumber}
                    text="Có ít nhất 1 chữ số"
                  />
                  <PasswordRule
                    ok={passwordChecks.hasSpecial}
                    text="Có ít nhất 1 ký tự đặc biệt"
                  />
                </div>
              </FormField>

              <FormField label="Xác nhận mật khẩu">
                <PasswordInput placeholder="••••••••" value={registerForm.confirmPassword}
                  show={showConfirmPwd} onToggle={() => setShowConfirmPwd(!showConfirmPwd)}
                  onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })} />
              </FormField>

              <SubmitBtn
                loading={isLoading}
                disabled={
                  !registerForm.firstName ||
                  !registerForm.email ||
                  !registerForm.password ||
                  !registerForm.confirmPassword ||
                  registerForm.password !== registerForm.confirmPassword ||
                  !isStrongPassword
                }
              >
                Tiếp theo
              </SubmitBtn>

              <div className="auth-bottom-text">
                Đã có tài khoản?{" "}
                <button type="button" onClick={() => switchTab("login")} className="auth-switch-btn">Đăng nhập</button>
              </div>
            </form>
          )}

          {/* ── REGISTER bước 2: nhập OTP ── */}
          {tab === "register" && registerStep === "otp" && (
            <form onSubmit={handleRegisterVerifyOtp} className="auth-form">
              <FormField label="Mã xác nhận (OTP)">
                <input
                  className="auth-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  style={{ letterSpacing: "8px", fontSize: "20px", textAlign: "center" }}
                />
              </FormField>

              <div className="auth-login-actions">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setRegisterStep("form");
                    setOtpCode("");
                    setError("");
                    setSuccessMsg("");
                  }}
                >
                  ← Quay lại
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={handleResendOtp}
                  disabled={resendCountdown > 0 || isLoading}
                  style={{ opacity: resendCountdown > 0 ? 0.45 : 1, cursor: resendCountdown > 0 ? "default" : "pointer" }}
                >
                  {resendCountdown > 0 ? `Gửi lại (${resendCountdown}s)` : "Gửi lại mã"}
                </button>
              </div>

              <SubmitBtn loading={isLoading}>Xác nhận & Tạo tài khoản</SubmitBtn>

              <div className="auth-bottom-text">
                Đã có tài khoản?{" "}
                <button type="button" onClick={() => switchTab("login")} className="auth-switch-btn">Đăng nhập</button>
              </div>
            </form>
          )}

          {/* ── FORGOT PASSWORD ── */}
          {tab === "forgot" && forgotStep === "email" && (
            <form onSubmit={handleForgotPassword} className="auth-form">
              <FormField label="Email khôi phục">
                <FormInput
                  type="email"
                  placeholder="example@email.com"
                  value={forgotForm.email}
                  onChange={(e) => setForgotForm({ email: e.target.value })}
                />
              </FormField>

              <SubmitBtn loading={isLoading}>Gửi OTP</SubmitBtn>

              <div className="auth-bottom-text">
                Nhớ lại mật khẩu?{" "}
                <button type="button" onClick={() => switchTab("login")} className="auth-switch-btn">
                  Quay lại đăng nhập
                </button>
              </div>
            </form>
          )}

          {tab === "forgot" && forgotStep === "otp" && (
            <form onSubmit={handleVerifyForgotOtp} className="auth-form">
              <FormField label="Email">
                <input
                  className="auth-input"
                  type="email"
                  value={forgotForm.email}
                  readOnly
                  style={{
                    background: "#f8fafc",
                    color: "#64748b",
                    cursor: "not-allowed",
                  }}
                />
              </FormField>

              <FormField label="Mã OTP">
                <input
                  className="auth-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  style={{ letterSpacing: "8px", fontSize: "20px", textAlign: "center" }}
                />
              </FormField>

              <div className="auth-login-actions">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setForgotStep("email");
                    setForgotOtp("");
                    setError("");
                    setSuccessMsg("");
                  }}
                >
                  ← Quay lại
                </button>
              </div>

              <SubmitBtn loading={isLoading}>Xác minh OTP</SubmitBtn>
            </form>
          )}

          {tab === "forgot" && forgotStep === "newPassword" && (
            <form onSubmit={handleResetPassword} className="auth-form">
              <FormField label="Mật khẩu mới">
                <PasswordInput
                  placeholder="Tối thiểu 8 ký tự, có hoa, thường, số, ký tự đặc biệt"
                  value={forgotNewPassword}
                  show={showForgotPwd}
                  onToggle={() => setShowForgotPwd(!showForgotPwd)}
                  onChange={(e) => setForgotNewPassword(e.target.value)}
                />

                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                  <PasswordRule ok={forgotPasswordChecks.minLength} text="Ít nhất 8 ký tự" />
                  <PasswordRule ok={forgotPasswordChecks.hasUpper} text="Có ít nhất 1 chữ hoa" />
                  <PasswordRule ok={forgotPasswordChecks.hasLower} text="Có ít nhất 1 chữ thường" />
                  <PasswordRule ok={forgotPasswordChecks.hasNumber} text="Có ít nhất 1 chữ số" />
                  <PasswordRule ok={forgotPasswordChecks.hasSpecial} text="Có ít nhất 1 ký tự đặc biệt" />
                </div>
              </FormField>

              <FormField label="Xác nhận mật khẩu mới">
                <PasswordInput
                  placeholder="••••••••"
                  value={forgotConfirmPassword}
                  show={showForgotConfirmPwd}
                  onToggle={() => setShowForgotConfirmPwd(!showForgotConfirmPwd)}
                  onChange={(e) => setForgotConfirmPassword(e.target.value)}
                />
              </FormField>

              <div className="auth-login-actions">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setForgotStep("otp");
                    setForgotNewPassword("");
                    setForgotConfirmPassword("");
                    setError("");
                    setSuccessMsg("");
                  }}
                >
                  ← Quay lại
                </button>
              </div>

              <SubmitBtn
                loading={isLoading}
                disabled={
                  !forgotNewPassword ||
                  !forgotConfirmPassword ||
                  forgotNewPassword !== forgotConfirmPassword ||
                  !isStrongForgotPassword
                }
              >
                Đổi mật khẩu
              </SubmitBtn>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──

function FormField({ label, children, style = {} }) {
  return (
    <div className="auth-field" style={style}>
      <div className="auth-label">{label}</div>
      {children}
    </div>
  );
}

function FormInput(props) {
  return <input {...props} className="auth-input" />;
}

function PasswordInput({ value, onChange, placeholder, show, onToggle }) {
  return (
    <div className="auth-password-wrap">
      <input
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="auth-input auth-password-input"
      />
      <button type="button" onClick={onToggle} className="auth-eye-btn">
        <EyeIcon open={show} />
      </button>
    </div>
  );
}

function SubmitBtn({ children, loading, disabled = false }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className={`auth-submit-btn ${loading ? "loading" : ""}`}
    >
      {loading ? "Đang xử lý..." : children}
    </button>
  );
}

function PasswordRule({ ok, text }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontSize: 12,
        color: ok ? "#16a34a" : "#8ab898",
      }}
    >
      <span
        style={{
          width: 16,
          height: 16,
          borderRadius: 4,
          border: `1.5px solid ${ok ? "#16a34a" : "#b7d7c2"}`,
          background: ok ? "#f0fdf4" : "#fff",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        {ok ? "✓" : ""}
      </span>
      <span>{text}</span>
    </div>
  );
}