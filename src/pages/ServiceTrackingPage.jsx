import { useCallback, useEffect, useMemo, useState } from "react"
import { motion , AnimatePresence } from "framer-motion"
import {
  BriefcaseBusiness,
  FileText,
  CheckCircle2,
  Clock3,
  Sparkles,
  AlertTriangle,
  Download,
  ExternalLink,
  ArrowRight
} from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { apiClient } from "@/lib/apiClient"
import { Button } from "@/components/ui/button"
import { toast } from "react-hot-toast"
import { useNavigate } from "react-router-dom"


const LOADING_TIPS =[
  "Our AI is analyzing your profile 🧠...",
  "Searching for the perfect job matches 🎯...",
  "Calibrating your resume for ATS systems 📄...",
  "Setting up your personalized dashboard ⚙️...",
  "Matching with top-tier companies 🏢...",
  "Almost there, finalizing details ✨...",
]

const METRIC_ICONS = {
  jobsMatched: BriefcaseBusiness,
  applicationsSubmitted: CheckCircle2,
  resumeUpdates: FileText,
}

const STATUS_LABELS = {
  active: "active",
  trialing: "trialing",
  past_due: "past due",
  incomplete: "payment incomplete",
  unpaid: "unpaid",
  paused: "paused",
  canceled: "canceled",
  incomplete_expired: "incomplete expired",
}

const formatDate = (value) => {
  if (!value) return "Not available"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(parsed)
}

const formatDateWithTime = (value) => {
  if (!value) return "Not available"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed)
}

const formatCycleRange = (startsAt, endsAt) => `${formatDate(startsAt)} - ${formatDate(endsAt)}`
const formatCycleTypeLabel = (cycleType) =>
  String(cycleType || "").toLowerCase() === "trial" ? "Trial Cycle" : "Regular Cycle"

const EMPTY_TRACKING = {
  cycleLabel: "Current Billing Cycle",
  cycleType: "regular",
  lastUpdated: null,
  metrics: [],
  limits: [],
  entitlements: [],
  resumeHistory: [],
  adminUpdates: [],
  historyCycles: [],
  onboarding: {
    startedAt: null,
    requirementsMessage: "",
    profileCompletionAtStart: 0,
  },
}

const DEFAULT_JOB_MATCH_REQUEST_CONFIG = {
  perRunCap: 0,
  remainingCapacity: 0,
  allowedMax: 0,
  defaultRequestedCount: 0,
  requestedThisRun: 0,
}

const normalizeRequestedCount = (value, fallbackValue, maxValue) => {
  const max = Math.max(0, Number(maxValue || 0) || 0)
  if (max <= 0) return 0
  const fallback = Math.max(1, Math.min(max, Number(fallbackValue || max) || max))
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return Math.min(max, Math.max(1, Math.round(parsed)))
}

const ServiceTrackingPage = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
   const [loadingTipIndex, setLoadingTipIndex] = useState(0)
  const [subscriptionStatus, setSubscriptionStatus] = useState("")
  const [statusCategory, setStatusCategory] = useState("")
  const [isCheckingAccess, setIsCheckingAccess] = useState(true)
  const [isOpeningManage, setIsOpeningManage] = useState(false)
  const [tracking, setTracking] = useState(EMPTY_TRACKING)
  const [onboardingRequired, setOnboardingRequired] = useState(false)
  const [profileReadiness, setProfileReadiness] = useState({
    isReady: true,
    missingItems: [],
    profileCompletion: 0,
  })
  const [requirementsMessage, setRequirementsMessage] = useState("")
const[showStartupModal, setShowStartupModal] = useState(false)
  const [startupProgress, setStartupProgress] = useState(0)
  const [startupStatus, setStartupStatus] = useState("idle") // 'idle', 'loading', 'success', 'error'
  const [startupMessage, setStartupMessage] = useState("")
  const[hasJobMatches, setHasJobMatches] = useState(false)
  const [downloadingResumeIndex, setDownloadingResumeIndex] = useState(null)
  const [showRematchModal, setShowRematchModal] = useState(false)
  const [rematchStatus, setRematchStatus] = useState("idle")
  const [rematchProgress, setRematchProgress] = useState(0)
  const [rematchMessage, setRematchMessage] = useState("")
  const [rematchAcknowledge, setRematchAcknowledge] = useState(false)
  const [jobMatchRequestConfig, setJobMatchRequestConfig] = useState(DEFAULT_JOB_MATCH_REQUEST_CONFIG)
  const [requestedStartupMatches, setRequestedStartupMatches] = useState(0)
  const [requestedRematchMatches, setRequestedRematchMatches] = useState(0)

useEffect(() => {
    let interval
    if (startupStatus === "loading") {
      setLoadingTipIndex(0)
      interval = setInterval(() => {
        setLoadingTipIndex((prev) => (prev + 1) % LOADING_TIPS.length)
      }, 3000)
    }
    return () => clearInterval(interval)
  }, [startupStatus])

  const progressRows = useMemo(() => {
    return (tracking.limits || []).map((item) => {
      const limitValue = Number(item.limit || 0)
      const usedValue = Number(item.used || 0)
      const progress = limitValue > 0 ? Math.min(100, Math.round((usedValue / limitValue) * 100)) : 0
      return { ...item, progress }
    })
  }, [tracking.limits])
  const profileCompletionValue = Number(profileReadiness.profileCompletion || 0)
  const canStartServices = profileReadiness.isReady && profileCompletionValue >= 100
  const startRequestMax = Number(jobMatchRequestConfig.allowedMax || 0)
  const startupDefaultRequestCount = Number(jobMatchRequestConfig.defaultRequestedCount || startRequestMax || 0)
  const jobMatchesUsage = useMemo(() => {
    const item = (progressRows || []).find((row) => row.key === "jobsMatched")
    const used = Number(item?.used || 0)
    const limit = Number(item?.limit || 0)
    return {
      used,
      limit,
      remaining: Math.max(0, limit - used),
    }
  }, [progressRows])

  const loadServicesState = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setIsCheckingAccess(true)

      const featureAccess = await apiClient.get("/api/subscription/feature-access", { auth: true })
      if (featureAccess.response.ok && featureAccess.data?.success) {
        setSubscriptionStatus("active")
        setStatusCategory("active")

        const trackingResponse = await apiClient.get("/api/services/tracking", { auth: true })
        if (!trackingResponse.response.ok || !trackingResponse.data?.success) {
          throw new Error(trackingResponse.data?.message || "Unable to load services tracking")
        }

        setOnboardingRequired(Boolean(trackingResponse.data.onboardingRequired))
        setProfileReadiness(
          trackingResponse.data.profileReadiness || { isReady: true, missingItems: [], profileCompletion: 0 }
        )
        setJobMatchRequestConfig(trackingResponse.data.jobMatchRequestConfig || DEFAULT_JOB_MATCH_REQUEST_CONFIG)
        if (trackingResponse.data.tracking) {
          setTracking(trackingResponse.data.tracking)
          setRequirementsMessage(trackingResponse.data.tracking?.onboarding?.requirementsMessage || "")
          setHasJobMatches(
            Number(trackingResponse.data.tracking?.metrics?.find((item) => item.key === "jobsMatched")?.value || 0) > 0
          )
        } else {
          setTracking(EMPTY_TRACKING)
          setRequirementsMessage("")
          setHasJobMatches(false)
        }
        return
      }

      if (featureAccess.response.status === 402) {
        setSubscriptionStatus(String(featureAccess.data?.subscriptionStatus || "").toLowerCase())
        setStatusCategory(String(featureAccess.data?.statusCategory || "inactive"))
        return
      }

      const fallback = await apiClient.get("/api/subscription/current", { auth: true })
      if (!fallback.response.ok || !fallback.data?.success) {
        throw new Error(fallback.data?.message || "Unable to verify subscription access")
      }
      setSubscriptionStatus(
        String(fallback.data?.statusMeta?.normalizedStatus || fallback.data?.subscription?.status || "").toLowerCase()
      )
      setStatusCategory(String(fallback.data?.statusMeta?.statusCategory || "inactive"))
    } catch (error) {
      console.error("Service access check error:", error)
      if (!silent) {
        toast.error(error.message || "Unable to verify service access")
      }
      setSubscriptionStatus("")
      setStatusCategory("inactive")
    } finally {
      if (!silent) setIsCheckingAccess(false)
    }
  }, [])

  useEffect(() => {
    loadServicesState()
  }, [loadServicesState])

  useEffect(() => {
    setRequestedStartupMatches(
      normalizeRequestedCount(
        requestedStartupMatches,
        startupDefaultRequestCount,
        startRequestMax,
      ),
    )
  }, [requestedStartupMatches, startRequestMax, startupDefaultRequestCount])

  const handleManageSubscription = async () => {
    try {
      setIsOpeningManage(true)
      const { response, data } = await apiClient.post("/api/subscription/manage-session", {}, { auth: true })
      if (!response.ok || !data?.success || !data?.url) {
        throw new Error(data?.message || "Unable to open subscription management")
      }
      window.location.href = data.url
    } catch (error) {
      console.error("Open manage subscription error:", error)
      toast.error(error.message || "Unable to open subscription management")
    } finally {
      setIsOpeningManage(false)
    }
  }
const handleStartServices = async () => {
    try {
      setShowStartupModal(true)
      setStartupStatus("loading")
      setStartupProgress(0)

      // Simulate a realistic progressive loading bar
      const progressInterval = setInterval(() => {
        setStartupProgress((prev) => {
          if (prev >= 90) return prev
          return prev + Math.floor(Math.random() * 10) + 5
        })
      }, 600)

      const requestedMatchCount = normalizeRequestedCount(
        requestedStartupMatches,
        startupDefaultRequestCount,
        startRequestMax,
      )
      const { response, data } = await apiClient.post(
        "/api/services/start",
        {
          requirementsMessage: requirementsMessage.trim(),
          useProfileSnapshot: true,
          requestedMatchCount,
        },
        { auth: true }
      )

      clearInterval(progressInterval)

      if (!response.ok || !data?.success) {
        if (data?.profileReadiness) {
          setProfileReadiness(data.profileReadiness)
        }
        throw new Error(data?.message || "Unable to start services")
      }

      // Finish progress bar
      setStartupProgress(100)
      setTracking(data.tracking || EMPTY_TRACKING)
      setJobMatchRequestConfig(data.jobMatchRequestConfig || DEFAULT_JOB_MATCH_REQUEST_CONFIG)
      console.log("Updated tracking after starting services:", data.tracking)
      const matchedJobsCount = data.tracking?.metrics?.find(m => m.key === 'jobsMatched')?.value || 0;
      setHasJobMatches(matchedJobsCount > 0)

      // Delay slightly so user sees the progress bar hit 100%
      setTimeout(() => {
        setStartupStatus("success")
        setStartupMessage(
          matchedJobsCount > 0
            ? `Success! We've immediately found ${matchedJobsCount} job matches for your profile.`
            : "Success! Your services have started. Our system is now scanning for your perfect job matches. It will reach you very soon."
        )
      }, 600)

    } catch (error) {
      console.error("Start services error:", error)
      setStartupStatus("error")
      setStartupMessage(error.message || "Something went wrong while starting your services.")
    }
  }

  const handleCloseStartupModal = () => {
    setShowStartupModal(false)
    if (startupStatus === "success") {
      setOnboardingRequired(false) // Only clear onboarding if they succeed and close it
    }
  }

  const handleOpenRematchModal = () => {
    setShowRematchModal(true)
    setRematchStatus("idle")
    setRematchProgress(0)
    setRematchMessage("")
    setRematchAcknowledge(false)
    setRequestedRematchMatches(
      normalizeRequestedCount(
        requestedRematchMatches,
        jobMatchRequestConfig.defaultRequestedCount || jobMatchesUsage.remaining,
        jobMatchRequestConfig.allowedMax || jobMatchesUsage.remaining,
      ),
    )
  }

  const handleCloseRematchModal = () => {
    if (rematchStatus === "loading") return
    setShowRematchModal(false)
  }

  const handleRefreshMatches = async () => {
    try {
      setRematchStatus("loading")
      setRematchProgress(0)
      setRematchMessage("")

      const progressInterval = setInterval(() => {
        setRematchProgress((prev) => {
          if (prev >= 90) return prev
          return prev + Math.floor(Math.random() * 10) + 5
        })
      }, 600)

      const requestedMatchCount = normalizeRequestedCount(
        requestedRematchMatches,
        jobMatchRequestConfig.defaultRequestedCount || jobMatchesUsage.remaining,
        jobMatchRequestConfig.allowedMax || jobMatchesUsage.remaining,
      )
      const { response, data } = await apiClient.post(
        "/api/services/job-matches/refresh",
        { requestedMatchCount },
        { auth: true }
      )
      clearInterval(progressInterval)

      if (!response.ok || !data?.success) {
        if (data?.profileReadiness) {
          setProfileReadiness(data.profileReadiness)
        }
        if (data?.tracking) {
          setTracking(data.tracking)
        }
        if (data?.jobMatchRequestConfig) {
          setJobMatchRequestConfig(data.jobMatchRequestConfig)
        }
        throw new Error(data?.message || "Unable to refresh job matches")
      }

      setRematchProgress(100)
      if (data?.tracking) {
        setTracking(data.tracking)
      }
      if (data?.jobMatchRequestConfig) {
        setJobMatchRequestConfig(data.jobMatchRequestConfig)
      }
      setHasJobMatches(Number(data?.summary?.total || 0) > 0)

      setTimeout(() => {
        setRematchStatus("success")
        setRematchMessage(data?.message || "New job matches have been added.")
      }, 400)
    } catch (error) {
      console.error("Refresh job matches error:", error)
      setRematchStatus("error")
      setRematchMessage(error.message || "Something went wrong while refreshing matches.")
    }
  }

  const handleDownloadServiceResume = async (entry, entryIndex) => {
    if (!entry?.resumeUrl) {
      toast.error("No resume file is attached to this update")
      return
    }

    try {
      setDownloadingResumeIndex(entryIndex)
      const { response, data } = await apiClient.get(`/api/services/resume-history/${entryIndex}/download`, {
        auth: true,
        parseAs: "blob",
      })

      if (!response.ok) {
        throw new Error("Unable to download resume")
      }

      const objectUrl = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = entry.resumeFileName || `updated-resume-${entryIndex + 1}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
    } catch (error) {
      console.error("Service resume download error:", error)
      toast.error(error.message || "Unable to download resume right now")
    } finally {
      setDownloadingResumeIndex(null)
    }
  }

  const readableStatus = STATUS_LABELS[subscriptionStatus] || (subscriptionStatus ? subscriptionStatus.replaceAll("_", " ") : "inactive")

  if (isCheckingAccess) {
    return (

      <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
        <div className="absolute inset-0">
          <div className="absolute top-12 right-8 w-72 h-72 bg-violet-500/12 rounded-full blur-3xl" />
          <div className="absolute bottom-8 left-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="h-8 w-80 bg-white/10 rounded-lg" />
            <div className="h-4 w-full max-w-2xl bg-white/10 rounded mt-4" />
            <div className="h-3 w-56 bg-white/10 rounded mt-3" />
          </div>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="h-32 bg-white/5 border border-white/10 rounded-2xl" />
            <div className="h-32 bg-white/5 border border-white/10 rounded-2xl" />
            <div className="h-32 bg-white/5 border border-white/10 rounded-2xl" />
          </div>
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-72 bg-white/5 border border-white/10 rounded-2xl" />
            <div className="h-72 bg-white/5 border border-white/10 rounded-2xl" />
          </div>
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-white/5 border border-white/10 rounded-2xl" />
            <div className="h-64 bg-white/5 border border-white/10 rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (statusCategory !== "active") {
    const isManageOnly = statusCategory === "manage_only"
    return (
      <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
        <div className="absolute inset-0">
          <div className="absolute top-12 right-8 w-72 h-72 bg-violet-500/12 rounded-full blur-3xl" />
          <div className="absolute bottom-8 left-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
            <h1 className="text-3xl font-bold text-white">Service Panel Access</h1>
            <p className="text-gray-300 mt-3">
              Your current subscription status is <span className="text-violet-300 font-medium">{readableStatus}</span>.
            </p>
            <p className="text-gray-400 mt-2">
              {isManageOnly
                ? "Please resolve billing/subscription actions to unlock service fulfillment tracking."
                : "You need an active or trialing subscription to view service fulfillment tracking."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {isManageOnly ? (
                <Button
                  type="button"
                  onClick={handleManageSubscription}
                  disabled={isOpeningManage}
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                >
                  {isOpeningManage ? "Opening..." : "Manage Subscription"}
                </Button>
              ) : null}
              <Button
                type="button"
                onClick={() => navigate("/subscription")}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
              >
                Go to Subscription Plans
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (onboardingRequired) {
    return (
      <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
       <AnimatePresence>
          {showStartupModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-md px-4"
            >
              {/* Background glows for the modal reacting to state */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-[100px] transition-colors duration-700 ${startupStatus === 'success' ? 'bg-emerald-500/20' : startupStatus === 'error' ? 'bg-red-500/20' : 'bg-violet-500/20'}`} />
              </div>

              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-gray-900/95 p-8 shadow-[0_0_40px_-10px_rgba(0,0,0,0.5)] text-center flex flex-col items-center overflow-hidden"
              >
                {startupStatus === "loading" && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center w-full">
                    {/* Spinning Animation */}
                    <div className="relative w-24 h-24 mb-6">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-0 rounded-full border-t-2 border-r-2 border-violet-500/80"
                      />
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-2 rounded-full border-b-2 border-l-2 border-indigo-400/60"
                      />
                      <motion.div
                        animate={{ scale: [1, 1.2, 1], opacity:[0.7, 1, 0.7] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <Sparkles className="w-10 h-10 text-violet-400" />
                      </motion.div>
                    </div>

                    <h3 className="text-2xl font-bold text-white mb-2">Initializing Services</h3>

                    {/* Rotating Tips */}
                    <div className="h-8 mb-8 overflow-hidden relative w-full">
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={loadingTipIndex}
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -20, opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          className="text-sm font-medium text-violet-200 absolute inset-0 flex items-center justify-center"
                        >
                          {LOADING_TIPS[loadingTipIndex]}
                        </motion.p>
                      </AnimatePresence>
                    </div>

                    {/* Real Progressive Loading Bar */}
                    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden relative">
                      <motion.div
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-violet-500 to-indigo-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${startupProgress}%` }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-3">{startupProgress}% Complete</p>
                  </motion.div>
                )}

                {startupStatus === "success" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center w-full"
                  >
                    <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 border border-emerald-500/30">
                      <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">You&apos;re All Set!</h3>
                    <p className="text-gray-300 mb-8 text-sm px-2">
                      {startupMessage}
                    </p>

                    <div className="flex flex-col w-full gap-3">
                      {hasJobMatches ? (
                        <Button
                          onClick={() => navigate("/services/job-matches")}
                          className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-0"
                        >
                          View Job Matches <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      ) : null}
                      <Button
                        onClick={handleCloseStartupModal}
                        variant={hasJobMatches ? "outline" : "default"}
                        className={`w-full ${hasJobMatches ? 'border-white/20 text-black hover:bg-white/10' : 'bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white border-0'}`}
                      >
                        Go to Fulfillment Dashboard
                      </Button>
                    </div>
                  </motion.div>
                )}

                {startupStatus === "error" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center w-full"
                  >
                    <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6 border border-red-500/30">
                      <AlertTriangle className="w-10 h-10 text-red-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">Oops!</h3>
                    <p className="text-red-200 mb-8 text-sm px-2">
                      {startupMessage}
                    </p>

                    <div className="flex w-full gap-3">
                      <Button
                        onClick={handleCloseStartupModal}
                        className="w-full bg-white/10 hover:bg-white/20 text-white border-0"
                      >
                        Close
                      </Button>
                      <Button
                        onClick={handleStartServices}
                        className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white border-0"
                      >
                        Try Again
                      </Button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0">
          <div className="absolute top-12 right-8 w-72 h-72 bg-violet-500/12 rounded-full blur-3xl" />
          <div className="absolute bottom-8 left-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
            <h1 className="text-3xl font-bold text-white">Start Your Services</h1>
            <p className="text-gray-300 mt-2">
              We are ready to begin fulfillment for your plan. Confirm profile details and share any extra requirements.
            </p>

            <div className="mt-5 rounded-xl border border-white/10 bg-gray-900/40 p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-gray-200">Profile readiness</p>
                <p className="text-sm text-violet-300">{profileCompletionValue}%</p>
              </div>
              {!canStartServices ? (
                <div className="mt-3 rounded-lg border border-amber-300/30 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-gray-300" />
                    <p className="text-sm text-amber-100">
                      Complete your profile to 100% before starting services.
                    </p>
                  </div>
                  {Array.isArray(profileReadiness.missingItems) && profileReadiness.missingItems.length > 0 ? (
                    <p className="text-xs text-gray-300 mt-2">
                      Missing: {profileReadiness.missingItems.join(", ")}
                    </p>
                  ) : (
                    <p className="text-xs text-gray-300 mt-2">
                      Profile completion is currently {profileCompletionValue}%. Fill required profile fields to reach
                      100%.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-emerald-200 mt-3">Your profile is ready for service onboarding.</p>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className="block text-sm text-gray-200 mb-2">How many matches should we look for right now?</label>
                  <input
                    type="number"
                    min={startRequestMax > 0 ? 1 : 0}
                    max={startRequestMax > 0 ? startRequestMax : 0}
                    value={startRequestMax > 0 ? requestedStartupMatches : 0}
                    onChange={(event) =>
                      setRequestedStartupMatches(
                        normalizeRequestedCount(
                          event.target.value,
                          startupDefaultRequestCount,
                          startRequestMax,
                        ),
                      )
                    }
                    disabled={startRequestMax <= 0}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors disabled:opacity-60"
                  />
                </div>
                <div className="sm:max-w-xs">
                  <p className="text-xs text-violet-200">
                    This run can request up to {startRequestMax || 0} match{startRequestMax === 1 ? "" : "es"}.
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    You can always request more matches later from the dashboard.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm text-gray-300 mb-2">Additional Requirements (Optional)</label>
              <textarea
                value={requirementsMessage}
                onChange={(e) => setRequirementsMessage(e.target.value)}
                maxLength={2000}
                className="w-full min-h-[120px] px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
                placeholder="Share role preferences, company priorities, timelines, or any extra notes for the admin team..."
              />
              <p className="text-xs text-gray-500 mt-1">{requirementsMessage.length}/2000</p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {!canStartServices ? (
                <Button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
                >
                  Complete Profile First
                </Button>
              ) : (
               <Button
  type="button"
  onClick={handleStartServices}
  disabled={startupStatus === "loading"}
  className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
>
  {startupStatus === "loading" ? "Starting..." : "Start Services"}
</Button>
              )}
              <Button
                type="button"
                onClick={() => navigate("/profile")}
                className="bg-white/10 hover:bg-white/20 text-white"
              >
                Review Profile
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
      <div className="absolute inset-0">
        <div className="absolute top-12 right-8 w-72 h-72 bg-violet-500/12 rounded-full blur-3xl" />
        <div className="absolute bottom-8 left-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
      </div>
      <div
        className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
        style={{ backgroundSize: "50px 50px" }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white">Service Fulfillment Tracking</h1>
              <p className="text-gray-300 mt-2">
                Track what our team has delivered under your current plan.
              </p>
              <p className="text-xs text-gray-500 mt-2">Candidate: {user?.name || user?.email || "User"}</p>
            </div>
            <div className="flex flex-col items-start lg:items-end gap-3">
              <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-4 py-3">
                <p className="text-xs text-violet-200">{tracking.cycleLabel || "Current Billing Cycle"}</p>
                <p className="text-[11px] text-violet-100 mt-1">
                  {formatCycleTypeLabel(tracking.cycleType)}
                </p>
                <p className="text-[11px] text-violet-300/90 mt-1">
                  Last updated: {formatDateWithTime(tracking.lastUpdated)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => navigate("/services/applications")}
                  className="h-8 px-3 text-xs bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-300/30"
                >
                  View Applications
                </Button>
                <Button
                  type="button"
                  onClick={() => navigate("/services/job-matches")}
                  className="h-8 px-3 text-xs bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-300/30"
                >
                  View Job Matches
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

        <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {(tracking.metrics || []).map((metric, index) => {
            const Icon = METRIC_ICONS[metric.key] || BriefcaseBusiness
            return (
              <motion.article
                key={metric.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.07 }}
                className="rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-300">{metric.label}</p>
                  <Icon className="w-5 h-5 text-violet-300" />
                </div>
                <p className="text-3xl font-bold text-white mt-3">{Number(metric.value || 0)}</p>
              </motion.article>
            )
          })}
        </section>

        {jobMatchesUsage.limit > 0 ? (
          <section className="mt-6">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">Need More Matches?</p>
                  <p className="text-sm text-gray-300 mt-1">
                    You have {jobMatchesUsage.remaining} of {jobMatchesUsage.limit} job match slots remaining in this cycle.
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    We&apos;ll use your latest profile, avoid duplicates, and only add up to your remaining limit.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {jobMatchesUsage.remaining > 0 ? (
                    <Button
                      type="button"
                      onClick={handleOpenRematchModal}
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                    >
                      Find More Matches
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled
                      className="bg-white/10 text-gray-400"
                    >
                      Match Limit Reached
                    </Button>
                  )}
                  <Button
                    type="button"
                    onClick={() => navigate("/profile")}
                    className="bg-white/10 hover:bg-white/20 text-white"
                  >
                    Update Profile
                  </Button>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        <section className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-violet-300" />
              <h2 className="text-xl font-semibold text-white">Plan Usage</h2>
            </div>
            <div className="space-y-4">
              {progressRows.map((row) => (
                <div key={row.key}>
                  <div className="flex items-center justify-between text-sm">
                    <p className="text-gray-200">{row.label}</p>
                    <p className="text-gray-300">{row.used} / {row.limit}</p>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-300"
                      style={{ width: `${row.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 h-[21rem] flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-5 h-5 text-violet-300" />
              <h2 className="text-lg font-semibold text-white">Admin Updates</h2>
            </div>
            <ul className="space-y-3 flex-1 min-h-0 overflow-y-auto -mr-5 pr-5 [scrollbar-width:thin] [scrollbar-color:rgba(167,139,250,0.55)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-violet-300/50 hover:[&::-webkit-scrollbar-thumb]:bg-violet-300/70">
              {(tracking.adminUpdates || []).map((update, idx) => (
                <li key={`${update.text}-${idx}`} className="rounded-xl border border-white/10 bg-gray-900/30 p-3">
                  <p className="text-sm text-gray-200">{update.text}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatDate(update.date)}</p>
                  {Array.isArray(update.links) && update.links.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {update.links.map((link, linkIdx) => (
                        <a
                          key={`${link.url}-${linkIdx}`}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-violet-300/35 bg-violet-500/10 px-2.5 py-1 text-xs text-violet-100 hover:bg-violet-500/20"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {link.label || "Open link"}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
              {(!tracking.adminUpdates || tracking.adminUpdates.length === 0) && (
                <li className="text-sm text-gray-400">No admin updates yet.</li>
              )}
            </ul>
          </div>
        </section>

        <section className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Clock3 className="w-5 h-5 text-violet-300" />
              <h2 className="text-lg font-semibold text-white">Resume Update History</h2>
            </div>
            <ul className="space-y-3 max-h-[22rem] overflow-y-auto pr-1">
              {(tracking.resumeHistory || []).map((entry, idx) => (
                <li key={`${entry.action}-${idx}`} className="rounded-xl border border-white/10 bg-gray-900/30 p-3">
                  <p className="text-sm text-white">{entry.action}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDate(entry.date)} - {entry.by}</p>
                  {entry.resumeUrl ? (
                    <div className="mt-3">
                      <Button
                        type="button"
                        onClick={() => handleDownloadServiceResume(entry, idx)}
                        disabled={downloadingResumeIndex === idx}
                        className="h-8 px-3 text-xs bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-300/30"
                      >
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                        {downloadingResumeIndex === idx ? "Downloading..." : "Download Resume"}
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
              {(!tracking.resumeHistory || tracking.resumeHistory.length === 0) && (
                <li className="text-sm text-gray-400">No resume updates yet.</li>
              )}
            </ul>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock3 className="w-5 h-5 text-violet-300" />
            <h2 className="text-lg font-semibold text-white">Previous Cycles</h2>
          </div>
          {(tracking.historyCycles || []).length === 0 ? (
            <p className="text-sm text-gray-400">No previous cycles yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[28rem] overflow-y-auto pr-1">
              {(tracking.historyCycles || []).map((cycle, idx) => (
                <article key={`${cycle.cycleKey || "cycle"}-${idx}`} className="rounded-xl border border-white/10 bg-gray-900/30 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-white">{cycle.planName || "Plan"}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] px-2 py-1 rounded-full border border-violet-300/30 text-violet-200 bg-violet-500/10">
                        {cycle.cycleKey || "Cycle"}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-1 rounded-full border ${
                          String(cycle.cycleType || "").toLowerCase() === "trial"
                            ? "border-indigo-300/35 text-indigo-100 bg-indigo-500/10"
                            : "border-emerald-300/35 text-emerald-100 bg-emerald-500/10"
                        }`}
                      >
                        {formatCycleTypeLabel(cycle.cycleType)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{formatCycleRange(cycle.startsAt, cycle.endsAt)}</p>
                  <div className="mt-3 space-y-2">
                    {(cycle.metrics || []).map((metric) => (
                      <div key={metric.key} className="flex items-center justify-between text-xs">
                        <span className="text-gray-300">{metric.label}</span>
                        <span className="text-gray-200">{Number(metric.value || 0)}</span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <AnimatePresence>
        {showRematchModal ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-md px-4"
          >
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-[100px] transition-colors duration-700 ${rematchStatus === "success" ? "bg-emerald-500/20" : rematchStatus === "error" ? "bg-red-500/20" : "bg-violet-500/20"}`} />
            </div>
            <motion.div
              initial={{ scale: 0.94, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative z-10 w-full max-w-xl rounded-3xl border border-white/10 bg-gray-900/95 p-8 shadow-[0_0_40px_-10px_rgba(0,0,0,0.5)]"
            >
              {rematchStatus === "idle" ? (
                <div>
                  <h3 className="text-2xl font-bold text-white">Find More Job Matches</h3>
                  <p className="text-sm text-gray-300 mt-3">
                    We&apos;ll run another automatic search using your latest profile and add only new matches to this cycle.
                  </p>
                  <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 space-y-3 text-sm">
                    <p className="text-gray-200">Profile completion: <span className="text-violet-200">{profileCompletionValue}%</span></p>
                    <p className="text-gray-200">Remaining match slots: <span className="text-violet-200">{jobMatchesUsage.remaining}</span></p>
                    <p className="text-gray-200">Maximum request this run: <span className="text-violet-200">{jobMatchRequestConfig.allowedMax || jobMatchesUsage.remaining || 0}</span></p>
                    <div>
                      <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">Matches to request now</label>
                      <input
                        type="number"
                        min={jobMatchRequestConfig.allowedMax > 0 ? 1 : 0}
                        max={jobMatchRequestConfig.allowedMax > 0 ? jobMatchRequestConfig.allowedMax : 0}
                        value={jobMatchRequestConfig.allowedMax > 0 ? requestedRematchMatches : 0}
                        onChange={(event) =>
                          setRequestedRematchMatches(
                            normalizeRequestedCount(
                              event.target.value,
                              jobMatchRequestConfig.defaultRequestedCount || jobMatchesUsage.remaining,
                              jobMatchRequestConfig.allowedMax || jobMatchesUsage.remaining,
                            ),
                          )
                        }
                        disabled={jobMatchRequestConfig.allowedMax <= 0}
                        className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors disabled:opacity-60"
                      />
                    </div>
                    <p className="text-gray-400">Keeping your profile updated helps us find stronger role, skill, and location matches.</p>
                  </div>
                  <label className="mt-5 flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rematchAcknowledge}
                      onChange={(event) => setRematchAcknowledge(event.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent"
                    />
                    <span className="text-sm text-gray-200">
                      I understand that new job matches will be added to my current cycle only up to my remaining limit, and duplicate jobs will not be added.
                    </span>
                  </label>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                      type="button"
                      onClick={handleRefreshMatches}
                      disabled={!rematchAcknowledge || (jobMatchRequestConfig.allowedMax || 0) <= 0 || profileCompletionValue < 100}
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                    >
                      Run Auto Matching Again
                    </Button>
                    <Button type="button" onClick={() => navigate("/profile")} className="bg-white/10 hover:bg-white/20 text-white">
                      Update Profile
                    </Button>
                    <Button type="button" onClick={handleCloseRematchModal} className="bg-white/10 hover:bg-white/20 text-white">
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : null}

              {rematchStatus === "loading" ? (
                <div className="flex flex-col items-center text-center">
                  <div className="relative w-24 h-24 mb-6">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 rounded-full border-t-2 border-r-2 border-violet-500/80"
                    />
                    <motion.div
                      animate={{ rotate: -360 }}
                      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-2 rounded-full border-b-2 border-l-2 border-indigo-400/60"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <Sparkles className="w-10 h-10 text-violet-400" />
                    </motion.div>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Finding New Matches</h3>
                  <p className="text-sm text-violet-200 mb-6">Checking fresh opportunities against your profile and current plan availability.</p>
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-violet-500 to-indigo-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${rematchProgress}%` }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-3">{rematchProgress}% Complete</p>
                </div>
              ) : null}

              {rematchStatus === "success" ? (
                <div className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 border border-emerald-500/30">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Matches Updated</h3>
                  <p className="text-gray-300 mb-8 text-sm px-2">{rematchMessage}</p>
                  <div className="flex flex-wrap gap-3">
                    <Button type="button" onClick={() => navigate("/services/job-matches")} className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white">
                      View Job Matches
                    </Button>
                    <Button type="button" onClick={handleCloseRematchModal} className="bg-white/10 hover:bg-white/20 text-white">
                      Stay on Dashboard
                    </Button>
                  </div>
                </div>
              ) : null}

              {rematchStatus === "error" ? (
                <div className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6 border border-red-500/30">
                    <AlertTriangle className="w-10 h-10 text-red-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Couldn&apos;t Refresh Matches</h3>
                  <p className="text-red-200 mb-8 text-sm px-2">{rematchMessage}</p>
                  <div className="flex flex-wrap gap-3">
                    <Button type="button" onClick={handleRefreshMatches} className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white">
                      Try Again
                    </Button>
                    <Button type="button" onClick={handleCloseRematchModal} className="bg-white/10 hover:bg-white/20 text-white">
                      Close
                    </Button>
                  </div>
                </div>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

    </div>
  )
}

export default ServiceTrackingPage
