import { useState, useEffect } from "react";
import "./Authpage.css";

// Icon mắt
const EyeIcon = ({ open }) =>
  open ? (
    <svg
      width="18"
      height="18"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
      />
    </svg>
  ) : (
    <svg
      width="18"
      height="18"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
      />
    </svg>
  );

export default function AuthPage({ onAuthSuccess, onForgotPassword }) {
  const [tab, setTab] = useState("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
    remember: false,
  });

  const [registerForm, setRegisterForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [forgotForm, setForgotForm] = useState({
    email: "",
  });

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

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setError("");
    setSuccessMsg("");
    setShowPwd(false);
    setShowConfirmPwd(false);
  };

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
      });
    } catch (err) {
      setError(err?.response?.data?.message || "Email hoặc mật khẩu không đúng.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!registerForm.firstName || !registerForm.email || !registerForm.password) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsLoading(true);
    try {
      const name = `${registerForm.firstName} ${registerForm.lastName}`.trim();

      await onAuthSuccess("register", {
        name,
        email: registerForm.email,
        password: registerForm.password,
      });

      setSuccessMsg("Đăng ký thành công! Hãy đăng nhập.");
      setTab("login");
      setRegisterForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError(err?.response?.data?.message || "Đăng ký thất bại, vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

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
      if (onForgotPassword) {
        await onForgotPassword({ email: forgotForm.email });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      setSuccessMsg("Nếu email tồn tại, hướng dẫn khôi phục mật khẩu đã được gửi.");
      setForgotForm({ email: "" });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Không thể gửi yêu cầu khôi phục mật khẩu."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const leftContent = {
    login: {
      title: "Chào mừng trở lại!",
      sub: "Đăng nhập để tiếp tục trò chuyện cùng bạn bè và đồng nghiệp.",
    },
    register: {
      title: "Tạo tài khoản mới",
      sub: "Đăng ký miễn phí và bắt đầu kết nối ngay hôm nay.",
    },
    forgot: {
      title: "Quên mật khẩu?",
      sub: "Nhập email đã đăng ký, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu cho bạn.",
    },
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-left">
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
                <path
                  d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
                  fill="#1558c0"
                />
              </svg>
            </div>
            <span className="auth-brand-text">ChatApp</span>
          </div>

          <div className="auth-left-title">{leftContent[tab].title}</div>
          <div className="auth-left-sub">{leftContent[tab].sub}</div>

          <div className="auth-dots">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`auth-dot ${
                  i === (tab === "login" ? 0 : tab === "register" ? 1 : 2)
                    ? "active"
                    : ""
                }`}
              />
            ))}
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-tabs">
            <button
              onClick={() => switchTab("login")}
              className={`auth-tab-btn ${tab === "login" ? "active" : ""}`}
              type="button"
            >
              Đăng nhập
            </button>
            <button
              onClick={() => switchTab("register")}
              className={`auth-tab-btn ${tab === "register" ? "active" : ""}`}
              type="button"
            >
              Đăng ký
            </button>
            {tab === "forgot" && (
              <button
                className="auth-tab-btn active"
                type="button"
              >
                Quên mật khẩu
              </button>
            )}
          </div>

          <div className="auth-alert-wrap">
            {(error || successMsg) && (
              <div className={`auth-alert ${error ? "error" : "success"}`}>
                <span>{error || successMsg}</span>
                <button
                  onClick={() => {
                    setError("");
                    setSuccessMsg("");
                  }}
                  className="auth-alert-close"
                  type="button"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {tab === "login" && (
            <form onSubmit={handleLogin} className="auth-form">
              <FormField label="Email">
                <FormInput
                  type="email"
                  placeholder="example@email.com"
                  value={loginForm.email}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, email: e.target.value })
                  }
                />
              </FormField>

              <FormField label="Mật khẩu">
                <PasswordInput
                  placeholder="••••••••"
                  value={loginForm.password}
                  show={showPwd}
                  onToggle={() => setShowPwd(!showPwd)}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, password: e.target.value })
                  }
                />
              </FormField>

              <div className="auth-login-actions">
                <label className="auth-checkbox-label">
                  <input
                    type="checkbox"
                    className="auth-checkbox"
                    checked={loginForm.remember}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, remember: e.target.checked })
                    }
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>

                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => switchTab("forgot")}
                >
                  Quên mật khẩu?
                </button>
              </div>

              <SubmitBtn loading={isLoading}>Đăng nhập</SubmitBtn>

              <div className="auth-bottom-text">
                Chưa có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => switchTab("register")}
                  className="auth-switch-btn"
                >
                  Đăng ký ngay
                </button>
              </div>
            </form>
          )}

          {tab === "register" && (
            <form onSubmit={handleRegister} className="auth-form">
              <div className="auth-name-row">
                <FormField label="Họ" style={{ flex: 1 }}>
                  <FormInput
                    type="text"
                    placeholder="Nguyễn"
                    value={registerForm.firstName}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        firstName: e.target.value,
                      })
                    }
                  />
                </FormField>

                <FormField label="Tên" style={{ flex: 1 }}>
                  <FormInput
                    type="text"
                    placeholder="Văn A"
                    value={registerForm.lastName}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        lastName: e.target.value,
                      })
                    }
                  />
                </FormField>
              </div>

              <FormField label="Email">
                <FormInput
                  type="email"
                  placeholder="example@email.com"
                  value={registerForm.email}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, email: e.target.value })
                  }
                />
              </FormField>

              <FormField label="Mật khẩu">
                <PasswordInput
                  placeholder="Ít nhất 8 ký tự"
                  value={registerForm.password}
                  show={showPwd}
                  onToggle={() => setShowPwd(!showPwd)}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      password: e.target.value,
                    })
                  }
                />
              </FormField>

              <FormField label="Xác nhận mật khẩu">
                <PasswordInput
                  placeholder="••••••••"
                  value={registerForm.confirmPassword}
                  show={showConfirmPwd}
                  onToggle={() => setShowConfirmPwd(!showConfirmPwd)}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      confirmPassword: e.target.value,
                    })
                  }
                />
              </FormField>

              <SubmitBtn loading={isLoading}>Tạo tài khoản</SubmitBtn>

              <div className="auth-bottom-text">
                Đã có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => switchTab("login")}
                  className="auth-switch-btn"
                >
                  Đăng nhập
                </button>
              </div>
            </form>
          )}

          {tab === "forgot" && (
            <form onSubmit={handleForgotPassword} className="auth-form">
              <div className="auth-forgot-intro">
              </div>

              <FormField label="Email khôi phục">
                <FormInput
                  type="email"
                  placeholder="example@email.com"
                  value={forgotForm.email}
                  onChange={(e) =>
                    setForgotForm({ email: e.target.value })
                  }
                />
              </FormField>

              <SubmitBtn loading={isLoading}>Gửi liên kết đặt lại</SubmitBtn>

              <div className="auth-bottom-text">
                Nhớ lại mật khẩu?{" "}
                <button
                  type="button"
                  onClick={() => switchTab("login")}
                  className="auth-switch-btn"
                >
                  Quay lại đăng nhập
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function FormField({ label, children, style = {} }) {
  return (
    <div className="auth-field" style={style}>
      <label className="auth-label">{label}</label>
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

function SubmitBtn({ children, loading }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={`auth-submit-btn ${loading ? "loading" : ""}`}
    >
      {loading ? "Đang xử lý..." : children}
    </button>
  );
}