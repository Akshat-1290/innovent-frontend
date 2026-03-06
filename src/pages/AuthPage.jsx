import { motion } from "framer-motion"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { toast } from "react-hot-toast"
import { useAuth } from "@/hooks/useAuth"
import { apiClient } from "@/lib/apiClient"
import { Eye, EyeOff } from "lucide-react"

export default function AuthPage() {
  const navigate = useNavigate()
  const { mode } = useParams()
  const [searchParams] = useSearchParams()
  const { isAuthenticated, isAuthChecking, setSession, suspension, setSuspendedState, clearSuspension } = useAuth()
  const backendUrl = String(import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "")
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [activeOauthProvider, setActiveOauthProvider] = useState("")
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
    rememberMe: true,
  })
  const [loginErrors, setLoginErrors] = useState({})
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [isSigningUp, setIsSigningUp] = useState(false)
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false)
  const [isVerifyingSignupCode, setIsVerifyingSignupCode] = useState(false)
  const [isResendingSignupCode, setIsResendingSignupCode] = useState(false)
  const [signupStep, setSignupStep] = useState("register")
  const [signupForm, setSignupForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
    verificationCode: "",
  })
  const [signupErrors, setSignupErrors] = useState({})
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false)
  const [forgotPasswordStep, setForgotPasswordStep] = useState("request")
  const [forgotForm, setForgotForm] = useState({
    email: "",
    code: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [forgotErrors, setForgotErrors] = useState({})
  const [isSendingResetCode, setIsSendingResetCode] = useState(false)
  const [isVerifyingResetCode, setIsVerifyingResetCode] = useState(false)
  const [isResettingPassword, setIsResettingPassword] = useState(false)

  useEffect(() => {
    if (mode !== "login" && mode !== "sign-up") {
      navigate("/auth/sign-up", { replace: true })
    }
  }, [mode, navigate])

  useEffect(() => {
    if (!isAuthChecking && isAuthenticated) {
      navigate("/", { replace: true })
    }
  }, [isAuthenticated, isAuthChecking, navigate])

  useEffect(() => {
    let isDisposed = false
    const oauthProvider = String(searchParams.get("oauth") || "").toLowerCase()
    if (oauthProvider !== "google" && oauthProvider !== "linkedin") return undefined

    const oauthToken = String(searchParams.get("oauthToken") || "")
    const oauthDone = String(searchParams.get("oauthDone") || "")
    const oauthError = String(searchParams.get("oauthError") || "")
    const oauthMessage = String(searchParams.get("oauthMessage") || "")

    const handleOauthFlow = async () => {
      if (oauthError) {
        if (oauthError === "SUSPENDED_ACCOUNT") {
          setSuspendedState({
            message: oauthMessage || "Your account has been suspended by admin",
            suspension: {
              reason: String(searchParams.get("suspensionReason") || ""),
              suspendedAt: searchParams.get("suspendedAt") || null,
            },
          })
        }
        toast.error(oauthMessage || "Google authentication failed")
        navigate("/auth/login", { replace: true })
        return
      }

      if (!oauthToken && oauthDone !== "1") return

      try {
        setActiveOauthProvider(oauthProvider)
        const { response, data } = await apiClient.get("/api/auth/me", { auth: true })

        if (!response.ok || !data?.success || !data?.user) {
          throw new Error(data?.message || "Unable to complete Google login")
        }

        if (isDisposed) return
        setSession({ token: oauthToken || null, user: data.user, remember: true })
        toast.success(
          oauthMessage ||
            (oauthProvider === "linkedin" ? "Logged in with LinkedIn" : "Logged in with Google")
        )
        navigate("/", { replace: true })
      } catch (error) {
        if (isDisposed) return
        console.error("Google OAuth completion error:", error)
        toast.error(error.message || "Unable to complete Google login")
        navigate("/auth/login", { replace: true })
      } finally {
        if (!isDisposed) setActiveOauthProvider("")
      }
    }

    handleOauthFlow()
    return () => {
      isDisposed = true
    }
  }, [searchParams, backendUrl, navigate, setSession, setSuspendedState])

  const activeTab = mode === "login" ? "login" : "signup"

  const handleTabChange = (value) => {
    navigate(value === "login" ? "/auth/login" : "/auth/sign-up")
    if (value !== "login") {
      setIsForgotPasswordMode(false)
    }
    if (value !== "signup") {
      setSignupStep("register")
    }
  }

  const toggleAuthMode = () => {
    navigate(activeTab === "login" ? "/auth/sign-up" : "/auth/login")
  }

  const handleGoogleAuthStart = () => {
    if (!backendUrl) {
      toast.error("Backend URL is not configured for Google login")
      return
    }
    window.location.href = `${backendUrl}/api/auth/google`
  }

  const handleLinkedInAuthStart = () => {
    if (!backendUrl) {
      toast.error("Backend URL is not configured for LinkedIn login")
      return
    }
    window.location.href = `${backendUrl}/api/auth/linkedin`
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const getPasswordError = (password) => {
    if (!password) return "Password is required"
    if (password.length < 8) return "Password must be at least 8 characters"
    if (!/[A-Za-z]/.test(password)) return "Password must include at least one letter"
    if (!/\d/.test(password)) return "Password must include at least one number"
    return ""
  }

  const updateLoginField = (field, value) => {
    setLoginForm((prev) => ({ ...prev, [field]: value }))
    setLoginErrors((prev) => ({ ...prev, [field]: "" }))
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    const { email, password } = loginForm
    const nextErrors = {}

    if (!email.trim()) nextErrors.email = "Email is required"
    if (email.trim() && !emailRegex.test(email.trim())) nextErrors.email = "Enter a valid email address"
    if (!password) nextErrors.password = "Password is required"

    if (Object.keys(nextErrors).length > 0) {
      setLoginErrors(nextErrors)
      toast.error("Please fix the login form errors")
      return
    }

    try {
      setIsLoggingIn(true)
      const { response, data } = await apiClient.post("/api/auth/login", {
        email: email.trim(),
        password,
      })

      if (!response.ok || !data.success) {
        if (response.status === 403 && data?.code === "SUSPENDED_ACCOUNT") {
          setSuspendedState(data)
          setLoginErrors({ form: data?.message || "Your account is suspended" })
          throw new Error(data?.message || "Your account is suspended")
        }
        if (data?.code === "OAUTH_ACCOUNT_PASSWORD_LOGIN") {
          setLoginErrors({
            form:
              data?.message ||
              "This account is linked with Google/LinkedIn. Continue with that provider or reset password.",
          })
          throw new Error(
            data?.message ||
              "This account is linked with Google/LinkedIn. Continue with that provider or reset password."
          )
        }
        const message = data.message || "Login failed"
        if (data?.verificationRequired) {
          setSignupForm((prev) => ({ ...prev, email: data.email || email.trim(), verificationCode: "" }))
          setSignupStep("verify")
          navigate("/auth/sign-up")
          toast.error("Please verify your email before logging in")
          return
        }
        if (message.toLowerCase().includes("invalid credentials")) {
          setLoginErrors({
            email: "Email or password is incorrect",
            password: "Email or password is incorrect",
          })
        } else {
          setLoginErrors({ form: message })
        }
        throw new Error(message)
      }

      setSession({ token: data.token, user: data.user, remember: loginForm.rememberMe })
      toast.success("Logged in successfully")
      navigate("/")
    } catch (error) {
      console.error("Login error:", error)
      toast.error(error.message || "Unable to login")
    } finally {
      setIsLoggingIn(false)
    }
  }

  const updateSignupField = (field, value) => {
    setSignupForm((prev) => ({ ...prev, [field]: value }))
    setSignupErrors((prev) => ({ ...prev, [field]: "" }))
  }

  const handleVerifySignupCode = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    const email = signupForm.email.trim()
    const code = signupForm.verificationCode.trim()

    if (!email) nextErrors.email = "Email is required"
    if (email && !emailRegex.test(email)) nextErrors.email = "Enter a valid email address"
    if (!code) nextErrors.verificationCode = "Verification code is required"
    if (code && !/^\d{6}$/.test(code)) nextErrors.verificationCode = "Enter the 6-digit code"

    if (Object.keys(nextErrors).length > 0) {
      setSignupErrors(nextErrors)
      return
    }

    try {
      setIsVerifyingSignupCode(true)
      const { response, data } = await apiClient.post("/api/auth/verify-signup-code", { email, code })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Invalid verification code")
      }

      setSession({ token: data.token, user: data.user, remember: loginForm.rememberMe })
      toast.success("Account verified successfully")
      navigate("/")
    } catch (error) {
      console.error("Signup verification error:", error)
      setSignupErrors((prev) => ({ ...prev, verificationCode: error.message || "Invalid or expired verification code" }))
      toast.error(error.message || "Unable to verify code")
    } finally {
      setIsVerifyingSignupCode(false)
    }
  }

  const handleResendSignupCode = async () => {
    const email = signupForm.email.trim()
    if (!email || !emailRegex.test(email)) {
      setSignupErrors((prev) => ({ ...prev, email: "Enter a valid email address" }))
      return
    }

    try {
      setIsResendingSignupCode(true)
      const { response, data } = await apiClient.post("/api/auth/resend-signup-code", { email })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to resend verification code")
      }
      toast.success("Verification code resent")
    } catch (error) {
      console.error("Resend signup code error:", error)
      toast.error(error.message || "Unable to resend verification code")
    } finally {
      setIsResendingSignupCode(false)
    }
  }

  const openForgotPassword = () => {
    setIsForgotPasswordMode(true)
    setForgotPasswordStep("request")
    setForgotForm({
      email: loginForm.email || "",
      code: "",
      newPassword: "",
      confirmPassword: "",
    })
    setForgotErrors({})
  }

  const closeForgotPassword = () => {
    setIsForgotPasswordMode(false)
    setForgotPasswordStep("request")
    setForgotForm({
      email: "",
      code: "",
      newPassword: "",
      confirmPassword: "",
    })
    setForgotErrors({})
  }

  const updateForgotField = (field, value) => {
    setForgotForm((prev) => ({ ...prev, [field]: value }))
    setForgotErrors((prev) => ({ ...prev, [field]: "" }))
  }

  const handleSendResetCode = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    const email = forgotForm.email.trim()

    if (!email) nextErrors.email = "Email is required"
    if (email && !emailRegex.test(email)) nextErrors.email = "Enter a valid email address"

    if (Object.keys(nextErrors).length > 0) {
      setForgotErrors(nextErrors)
      return
    }

    try {
      setIsSendingResetCode(true)
      const { response, data } = await apiClient.post("/api/auth/forgot-password", { email })
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send code")
      }

      setForgotPasswordStep("verify")
      toast.success("If the email exists, a reset code has been sent")
    } catch (error) {
      console.error("Forgot password send code error:", error)
      setForgotErrors({ form: error.message || "Unable to send reset code" })
      toast.error(error.message || "Unable to send reset code")
    } finally {
      setIsSendingResetCode(false)
    }
  }

  const handleVerifyResetCode = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    const code = forgotForm.code.trim()
    const email = forgotForm.email.trim()

    if (!email) nextErrors.email = "Email is required"
    if (email && !emailRegex.test(email)) nextErrors.email = "Enter a valid email address"
    if (!code) nextErrors.code = "Code is required"
    if (code && !/^\d{6}$/.test(code)) nextErrors.code = "Enter the 6-digit code"

    if (Object.keys(nextErrors).length > 0) {
      setForgotErrors(nextErrors)
      return
    }

    try {
      setIsVerifyingResetCode(true)
      const { response, data } = await apiClient.post("/api/auth/verify-reset-code", { email, code })
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Invalid code")
      }

      setForgotPasswordStep("reset")
      toast.success("Code verified. Set your new password.")
    } catch (error) {
      console.error("Verify reset code error:", error)
      setForgotErrors({ code: error.message || "Invalid or expired reset code" })
      toast.error(error.message || "Invalid or expired reset code")
    } finally {
      setIsVerifyingResetCode(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    const email = forgotForm.email.trim()
    const code = forgotForm.code.trim()

    if (!email) nextErrors.email = "Email is required"
    if (email && !emailRegex.test(email)) nextErrors.email = "Enter a valid email address"
    if (!code) nextErrors.code = "Code is required"
    if (code && !/^\d{6}$/.test(code)) nextErrors.code = "Enter the 6-digit code"

    const newPasswordError = getPasswordError(forgotForm.newPassword)
    if (newPasswordError) nextErrors.newPassword = newPasswordError
    if (!forgotForm.confirmPassword) nextErrors.confirmPassword = "Please confirm your new password"
    if (
      forgotForm.newPassword &&
      forgotForm.confirmPassword &&
      forgotForm.newPassword !== forgotForm.confirmPassword
    ) {
      nextErrors.confirmPassword = "Passwords do not match"
    }

    if (Object.keys(nextErrors).length > 0) {
      setForgotErrors(nextErrors)
      return
    }

    try {
      setIsResettingPassword(true)
      const { response, data } = await apiClient.post("/api/auth/reset-password", {
        email,
        code,
        newPassword: forgotForm.newPassword,
      })
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to reset password")
      }

      toast.success("Password reset successful. Please log in.")
      setLoginForm((prev) => ({ ...prev, email, password: "" }))
      closeForgotPassword()
    } catch (error) {
      console.error("Reset password error:", error)
      setForgotErrors({ form: error.message || "Unable to reset password" })
      toast.error(error.message || "Unable to reset password")
    } finally {
      setIsResettingPassword(false)
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()

    const { name, email, password, confirmPassword, acceptedTerms } = signupForm
    const nextErrors = {}

    if (!name.trim()) nextErrors.name = "Full name is required"
    if (!email.trim()) nextErrors.email = "Email is required"
    if (email.trim() && !emailRegex.test(email.trim())) nextErrors.email = "Enter a valid email address"
    const passwordError = getPasswordError(password)
    if (passwordError) nextErrors.password = passwordError
    if (!confirmPassword) nextErrors.confirmPassword = "Confirm your password"
    if (password && confirmPassword && password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match"
    }
    if (!acceptedTerms) nextErrors.acceptedTerms = "You must accept Terms and Privacy Policy"

    if (Object.keys(nextErrors).length > 0) {
      setSignupErrors(nextErrors)
      toast.error("Please fix the sign-up form errors")
      return
    }

    try {
      setIsSigningUp(true)
      const { response, data } = await apiClient.post("/api/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password,
      })

      if (!response.ok || !data.success) {
        const message = data.message || "Sign up failed"
        if (message.toLowerCase().includes("already exists")) {
          setSignupErrors({ email: "An account with this email already exists" })
        } else {
          setSignupErrors({ form: message })
        }
        throw new Error(message)
      }

      setSignupStep("verify")
      setSignupForm((prev) => ({ ...prev, verificationCode: "" }))
      toast.success("Verification code sent to your email")
    } catch (error) {
      console.error("Signup error:", error)
      toast.error(error.message || "Unable to create account")
    } finally {
      setIsSigningUp(false)
    }
  }

  const inputClasses = "w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
  const labelClasses = "block text-sm font-medium text-gray-300 mb-2"
  const inputErrorClasses = "w-full px-4 py-2 bg-gray-800 border border-red-500 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-colors"
  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-20 pb-20">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div
          className="absolute top-20 right-10 w-48 md:w-72 h-48 md:h-72 bg-gradient-to-r from-violet-500/10 to-transparent rounded-full blur-3xl animate-pulse"
        />
        <div
          className="absolute bottom-20 left-10 w-64 md:w-96 h-64 md:h-96 bg-gradient-to-r from-indigo-500/10 to-transparent rounded-full blur-3xl animate-float"
        />
      </div>

      {/* Subtle grid pattern */}
      <div
        className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
        style={{ backgroundSize: '50px 50px' }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-md mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <div className="text-center mb-8 mt-5">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              Welcome to
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                Innovent Systems
              </span>
            </h1>
            <p className="text-gray-400 mt-4">
              Sign in to your account or create a new one
            </p>
          </div>

          {/* Auth Form */}
          <div className="bg-gray-800/50 backdrop-blur-xl border border-gray-700 rounded-xl p-8">
            {suspension?.isSuspended ? (
              <div className="mb-5 rounded-lg border border-red-300/35 bg-red-500/10 p-4">
                <p className="text-sm font-semibold text-red-100">Account Disabled</p>
                <p className="text-xs text-red-100/90 mt-1">{suspension.message || "Your account is currently disabled by admin."}</p>
                {suspension.reason ? (
                  <p className="text-xs text-red-100/90 mt-2">Reason: {suspension.reason}</p>
                ) : null}
                {suspension.suspendedAt ? (
                  <p className="text-xs text-red-100/80 mt-1">Disabled on: {new Date(suspension.suspendedAt).toLocaleString()}</p>
                ) : null}
                <button
                  type="button"
                  onClick={clearSuspension}
                  className="mt-3 text-xs text-red-200 underline underline-offset-2 hover:text-red-100"
                >
                  Dismiss
                </button>
              </div>
            ) : null}
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              {/* Tabs Header */}
              <TabsList className="grid w-full grid-cols-2 bg-gray-700 p-1 rounded-lg mb-6">
                <TabsTrigger
                  value="login"
                  className="py-2 px-4 rounded-md text-sm font-medium transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white text-gray-400 hover:text-white"
                >
                  Log In
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="py-2 px-4 rounded-md text-sm font-medium transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white text-gray-400 hover:text-white"
                >
                  Sign Up
                </TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login" className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  {!isForgotPasswordMode && (
                    <form onSubmit={handleLogin} className="space-y-4">
                      {loginErrors.form && <p className="text-xs text-red-400">{loginErrors.form}</p>}
                      {/* Email Input */}
                      <div>
                        <label htmlFor="login-email" className={labelClasses}>
                          Email Address
                        </label>
                        <input
                          id="login-email"
                          type="email"
                          placeholder="Enter your email"
                          value={loginForm.email}
                          onChange={(e) => updateLoginField("email", e.target.value)}
                          className={loginErrors.email ? inputErrorClasses : inputClasses}
                        />
                        {loginErrors.email && <p className="mt-1 text-xs text-red-400">{loginErrors.email}</p>}
                      </div>

                      {/* Password Input */}
                      <div>
                        <label htmlFor="login-password" className={labelClasses}>
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="login-password"
                            type={showLoginPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={loginForm.password}
                            onChange={(e) => updateLoginField("password", e.target.value)}
                            className={`${loginErrors.password ? inputErrorClasses : inputClasses} pr-12`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-200"
                            aria-label={showLoginPassword ? "Hide password" : "Show password"}
                          >
                            {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {loginErrors.password && <p className="mt-1 text-xs text-red-400">{loginErrors.password}</p>}
                      </div>

                      {/* Remember Me & Forgot Password */}
                      <div className="flex items-center justify-between">
                        <label className="flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={loginForm.rememberMe}
                            onChange={(e) => updateLoginField("rememberMe", e.target.checked)}
                            className="w-4 h-4 bg-gray-700 border border-gray-600 rounded cursor-pointer accent-violet-500"
                          />
                          <span className="ml-2 text-sm text-gray-400">Remember me</span>
                        </label>
                        <button
                          type="button"
                          onClick={openForgotPassword}
                          className="text-sm text-violet-400 hover:text-violet-300 transition-colors"
                        >
                          Forgot password?
                        </button>
                      </div>

                      {/* Login Button */}
                      <Button
                        type="submit"
                        disabled={isLoggingIn}
                        className="w-full mt-6 bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-semibold py-2 rounded-lg transition-all transform hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isLoggingIn ? "Logging in..." : "Log In"}
                      </Button>
                    </form>
                  )}

                  {isForgotPasswordMode && (
                    <div className="space-y-4 rounded-lg border border-violet-500/40 bg-gray-900/50 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-300">
                          {forgotPasswordStep === "request" && "Step 1: Enter your email to receive a reset code."}
                          {forgotPasswordStep === "verify" && "Step 2: Enter the 6-digit code sent to your email."}
                          {forgotPasswordStep === "reset" && "Step 3: Set your new password."}
                        </p>
                        <button
                          type="button"
                          onClick={closeForgotPassword}
                          className="text-xs text-violet-300 hover:text-violet-200"
                        >
                          Back to login
                        </button>
                      </div>

                      {forgotErrors.form && <p className="text-xs text-red-400">{forgotErrors.form}</p>}

                      {forgotPasswordStep === "request" && (
                        <form onSubmit={handleSendResetCode} className="space-y-4">
                          <div>
                            <label htmlFor="forgot-email" className={labelClasses}>
                              Account Email
                            </label>
                            <input
                              id="forgot-email"
                              type="email"
                              placeholder="Enter your account email"
                              value={forgotForm.email}
                              onChange={(e) => updateForgotField("email", e.target.value)}
                              className={forgotErrors.email ? inputErrorClasses : inputClasses}
                            />
                            {forgotErrors.email && <p className="mt-1 text-xs text-red-400">{forgotErrors.email}</p>}
                          </div>
                          <Button
                            type="submit"
                            disabled={isSendingResetCode}
                            className="w-full mt-2 bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-semibold py-2 rounded-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {isSendingResetCode ? "Sending code..." : "Send Reset Code"}
                          </Button>
                        </form>
                      )}

                      {forgotPasswordStep === "verify" && (
                        <form onSubmit={handleVerifyResetCode} className="space-y-4">
                          <div>
                            <label htmlFor="verify-email" className={labelClasses}>
                              Account Email
                            </label>
                            <input
                              id="verify-email"
                              type="email"
                              placeholder="Enter your account email"
                              value={forgotForm.email}
                              onChange={(e) => updateForgotField("email", e.target.value)}
                              className={forgotErrors.email ? inputErrorClasses : inputClasses}
                            />
                            {forgotErrors.email && <p className="mt-1 text-xs text-red-400">{forgotErrors.email}</p>}
                          </div>
                          <div>
                            <label htmlFor="verify-code" className={labelClasses}>
                              6-digit Code
                            </label>
                            <input
                              id="verify-code"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="Enter verification code"
                              value={forgotForm.code}
                              onChange={(e) => updateForgotField("code", e.target.value.replace(/\D/g, ""))}
                              className={forgotErrors.code ? inputErrorClasses : inputClasses}
                            />
                            {forgotErrors.code && <p className="mt-1 text-xs text-red-400">{forgotErrors.code}</p>}
                          </div>
                          <div className="flex gap-3">
                            <Button
                              type="button"
                              onClick={() => setForgotPasswordStep("request")}
                              className="w-1/2 bg-gray-700 hover:bg-gray-600 text-white"
                            >
                              Resend
                            </Button>
                            <Button
                              type="submit"
                              disabled={isVerifyingResetCode}
                              className="w-1/2 bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {isVerifyingResetCode ? "Verifying..." : "Verify Code"}
                            </Button>
                          </div>
                        </form>
                      )}

                      {forgotPasswordStep === "reset" && (
                        <form onSubmit={handleResetPassword} className="space-y-4">
                          <div>
                            <label htmlFor="reset-code" className={labelClasses}>
                              Verification Code
                            </label>
                            <input
                              id="reset-code"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={forgotForm.code}
                              onChange={(e) => updateForgotField("code", e.target.value.replace(/\D/g, ""))}
                              className={forgotErrors.code ? inputErrorClasses : inputClasses}
                            />
                            {forgotErrors.code && <p className="mt-1 text-xs text-red-400">{forgotErrors.code}</p>}
                          </div>
                          <div>
                            <label htmlFor="reset-password" className={labelClasses}>
                              New Password
                            </label>
                            <input
                              id="reset-password"
                              type="password"
                              placeholder="Enter new password"
                              value={forgotForm.newPassword}
                              onChange={(e) => updateForgotField("newPassword", e.target.value)}
                              className={forgotErrors.newPassword ? inputErrorClasses : inputClasses}
                            />
                            {forgotErrors.newPassword && (
                              <p className="mt-1 text-xs text-red-400">{forgotErrors.newPassword}</p>
                            )}
                          </div>
                          <div>
                            <label htmlFor="reset-confirm-password" className={labelClasses}>
                              Confirm New Password
                            </label>
                            <input
                              id="reset-confirm-password"
                              type="password"
                              placeholder="Confirm new password"
                              value={forgotForm.confirmPassword}
                              onChange={(e) => updateForgotField("confirmPassword", e.target.value)}
                              className={forgotErrors.confirmPassword ? inputErrorClasses : inputClasses}
                            />
                            {forgotErrors.confirmPassword && (
                              <p className="mt-1 text-xs text-red-400">{forgotErrors.confirmPassword}</p>
                            )}
                          </div>
                          <Button
                            type="submit"
                            disabled={isResettingPassword}
                            className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {isResettingPassword ? "Resetting..." : "Reset Password"}
                          </Button>
                        </form>
                      )}
                    </div>
                  )}
                </motion.div>
              </TabsContent>

              {/* Sign Up Tab */}
              <TabsContent value="signup" className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  {signupStep === "register" && (
                    <form onSubmit={handleSignup} className="space-y-4">
                    {signupErrors.form && <p className="text-xs text-red-400">{signupErrors.form}</p>}
                    {/* Full Name Input */}
                    <div>
                      <label htmlFor="signup-name" className={labelClasses}>
                        Full Name
                      </label>
                      <input
                        id="signup-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={signupForm.name}
                        onChange={(e) => updateSignupField("name", e.target.value)}
                        className={signupErrors.name ? inputErrorClasses : inputClasses}
                      />
                      {signupErrors.name && <p className="mt-1 text-xs text-red-400">{signupErrors.name}</p>}
                    </div>

                    {/* Email Input */}
                    <div>
                      <label htmlFor="signup-email" className={labelClasses}>
                        Email Address
                      </label>
                      <input
                        id="signup-email"
                        type="email"
                        placeholder="Enter your email"
                        value={signupForm.email}
                        onChange={(e) => updateSignupField("email", e.target.value)}
                        className={signupErrors.email ? inputErrorClasses : inputClasses}
                      />
                      {signupErrors.email && <p className="mt-1 text-xs text-red-400">{signupErrors.email}</p>}
                    </div>

                    {/* Password Input */}
                    <div>
                      <label htmlFor="signup-password" className={labelClasses}>
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="signup-password"
                          type={showSignupPassword ? "text" : "password"}
                          placeholder="Create a password"
                          value={signupForm.password}
                          onChange={(e) => updateSignupField("password", e.target.value)}
                          className={`${signupErrors.password ? inputErrorClasses : inputClasses} pr-12`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-200"
                          aria-label={showSignupPassword ? "Hide password" : "Show password"}
                        >
                          {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {signupErrors.password && <p className="mt-1 text-xs text-red-400">{signupErrors.password}</p>}
                      {!signupErrors.password && (
                        <p className="mt-1 text-xs text-gray-500">Use at least 8 characters with letters and numbers.</p>
                      )}
                    </div>

                    {/* Confirm Password Input */}
                    <div>
                      <label htmlFor="signup-confirm" className={labelClasses}>
                        Confirm Password
                      </label>
                      <div className="relative">
                        <input
                          id="signup-confirm"
                          type={showSignupConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={signupForm.confirmPassword}
                          onChange={(e) => updateSignupField("confirmPassword", e.target.value)}
                          className={`${signupErrors.confirmPassword ? inputErrorClasses : inputClasses} pr-12`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupConfirmPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-200"
                          aria-label={showSignupConfirmPassword ? "Hide password" : "Show password"}
                        >
                          {showSignupConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {signupErrors.confirmPassword && <p className="mt-1 text-xs text-red-400">{signupErrors.confirmPassword}</p>}
                    </div>

                    {/* Terms Checkbox */}
                    <label className="flex items-start cursor-pointer mt-4">
                      <input
                        type="checkbox"
                        checked={signupForm.acceptedTerms}
                        onChange={(e) => updateSignupField("acceptedTerms", e.target.checked)}
                        className="w-4 h-4 bg-gray-700 border border-gray-600 rounded cursor-pointer accent-violet-500 mt-1"
                      />
                      <span className="ml-2 text-sm text-gray-400">
                        I agree to the{" "}
                        <a href="#" className="text-violet-400 hover:text-violet-300 transition-colors">
                          Terms of Service
                        </a>{" "}
                        and{" "}
                        <a href="#" className="text-violet-400 hover:text-violet-300 transition-colors">
                          Privacy Policy
                        </a>
                      </span>
                    </label>
                    {signupErrors.acceptedTerms && <p className="mt-1 text-xs text-red-400">{signupErrors.acceptedTerms}</p>}

                    {/* Sign Up Button */}
                    <Button
                      type="submit"
                      disabled={isSigningUp}
                      className="w-full mt-6 bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-semibold py-2 rounded-lg transition-all transform hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isSigningUp ? "Creating account..." : "Create Account"}
                    </Button>
                    </form>
                  )}

                  {signupStep === "verify" && (
                    <form onSubmit={handleVerifySignupCode} className="space-y-4">
                      <p className="text-sm text-gray-300">
                        Enter the 6-digit verification code sent to <span className="text-violet-300">{signupForm.email}</span>.
                      </p>
                      <div>
                        <label htmlFor="signup-verify-code" className={labelClasses}>
                          Verification Code
                        </label>
                        <input
                          id="signup-verify-code"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter 6-digit code"
                          value={signupForm.verificationCode}
                          onChange={(e) => updateSignupField("verificationCode", e.target.value.replace(/\D/g, ""))}
                          className={signupErrors.verificationCode ? inputErrorClasses : inputClasses}
                        />
                        {signupErrors.verificationCode && (
                          <p className="mt-1 text-xs text-red-400">{signupErrors.verificationCode}</p>
                        )}
                      </div>
                      <div className="flex gap-3">
                        <Button
                          type="button"
                          onClick={() => setSignupStep("register")}
                          className="w-1/2 bg-gray-700 hover:bg-gray-600 text-white"
                        >
                          Edit Details
                        </Button>
                        <Button
                          type="submit"
                          disabled={isVerifyingSignupCode}
                          className="w-1/2 bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {isVerifyingSignupCode ? "Verifying..." : "Verify & Continue"}
                        </Button>
                      </div>
                      <Button
                        type="button"
                        onClick={handleResendSignupCode}
                        disabled={isResendingSignupCode}
                        className="w-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-60"
                      >
                        {isResendingSignupCode ? "Resending..." : "Resend Code"}
                      </Button>
                    </form>
                  )}
                </motion.div>
              </TabsContent>
            </Tabs>

            {/* Social Sign In */}
            <div className="mt-8">
              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-600"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 text-gray-400 bg-gray-800">Or continue with</span>
                </div>
              </div>

              <Button
                type="button"
                onClick={handleGoogleAuthStart}
                disabled={Boolean(activeOauthProvider)}
                className="w-full h-11 bg-white hover:bg-gray-100 text-gray-900 border border-gray-300 rounded-lg shadow-sm transition-all"
              >
                <span className="inline-flex items-center justify-center gap-2.5">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6.1-2.8-6.1-6.2s2.8-6.2 6.1-6.2c1.9 0 3.2.8 3.9 1.5l2.7-2.6C17 2.9 14.7 2 12 2 6.9 2 2.8 6.2 2.8 11.4S6.9 20.8 12 20.8c6.9 0 9.2-4.9 9.2-7.4 0-.5 0-.9-.1-1.2H12z"
                    />
                    <path
                      fill="#34A853"
                      d="M2.8 11.4c0 1.7.4 3.2 1.2 4.6l3.8-2.9c-.3-.6-.5-1.2-.5-1.7s.2-1.2.5-1.7L4 6.8c-.8 1.4-1.2 2.9-1.2 4.6z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M12 20.8c2.7 0 4.9-.9 6.5-2.4l-3.2-2.5c-.9.6-2 .9-3.3.9-2.6 0-4.8-1.8-5.6-4.2l-3.8 2.9c1.6 3.2 4.8 5.3 9.4 5.3z"
                    />
                    <path
                      fill="#4285F4"
                      d="M18.5 18.4c1.9-1.8 2.7-4.4 2.7-7 0-.5 0-.9-.1-1.2H12v3.9h5.5c-.2 1.1-.9 2.8-2.2 3.9l3.2 2.4z"
                    />
                  </svg>
                  <span className="font-medium">
                    {activeOauthProvider === "google" ? "Completing Google sign in..." : "Continue with Google"}
                  </span>
                </span>
              </Button>
              <Button
                type="button"
                onClick={handleLinkedInAuthStart}
                disabled={Boolean(activeOauthProvider)}
                className="w-full h-11 mt-3 bg-[#0A66C2] hover:bg-[#0958a8] text-white border border-[#0A66C2] rounded-lg shadow-sm transition-all"
              >
                <span className="inline-flex items-center justify-center gap-2.5">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.05-1.86-3.05-1.86 0-2.14 1.45-2.14 2.95v5.67H9.33V9h3.42v1.56h.05c.48-.9 1.64-1.86 3.37-1.86 3.6 0 4.27 2.37 4.27 5.46v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77A1.77 1.77 0 0 0 0 1.77v20.46C0 23.21.79 24 1.77 24h20.45A1.77 1.77 0 0 0 24 22.23V1.77A1.77 1.77 0 0 0 22.22 0z"
                    />
                  </svg>
                  <span className="font-medium">
                    {activeOauthProvider === "linkedin"
                      ? "Completing LinkedIn sign in..."
                      : "Continue with LinkedIn"}
                  </span>
                </span>
              </Button>
            </div>
          </div>

          {/* Footer Text */}
          <p className="text-center text-gray-500 text-sm mt-6">
            {activeTab === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={toggleAuthMode}
              className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
            >
              {activeTab === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
