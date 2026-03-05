import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import {
  BriefcaseBusiness,
  FileText,
  CheckCircle2,
  Clock3,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Download,
  ExternalLink,
} from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { apiClient } from "@/lib/apiClient"
import { Button } from "@/components/ui/button"
import { toast } from "react-hot-toast"
import { useNavigate } from "react-router-dom"

const METRIC_ICONS = {
  jobsMatched: BriefcaseBusiness,
  applicationsSubmitted: CheckCircle2,
  resumeUpdates: FileText,
}

const STATUS_STYLES = {
  completed: "border-emerald-300/40 bg-emerald-500/15 text-emerald-100",
  in_progress: "border-amber-300/40 bg-amber-500/15 text-amber-100",
  pending: "border-sky-300/40 bg-sky-500/15 text-sky-100",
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

const ServiceTrackingPage = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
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
  const [isStartingServices, setIsStartingServices] = useState(false)
  const [downloadingResumeIndex, setDownloadingResumeIndex] = useState(null)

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

  useEffect(() => {
    let isDisposed = false

    const loadServicesState = async () => {
      try {
        setIsCheckingAccess(true)

        const featureAccess = await apiClient.get("/api/subscription/feature-access", { auth: true })
        if (featureAccess.response.ok && featureAccess.data?.success) {
          if (isDisposed) return
          setSubscriptionStatus("active")
          setStatusCategory("active")

          const trackingResponse = await apiClient.get("/api/services/tracking", { auth: true })
          if (!trackingResponse.response.ok || !trackingResponse.data?.success) {
            throw new Error(trackingResponse.data?.message || "Unable to load services tracking")
          }
          if (isDisposed) return

          setOnboardingRequired(Boolean(trackingResponse.data.onboardingRequired))
          setProfileReadiness(
            trackingResponse.data.profileReadiness || { isReady: true, missingItems: [], profileCompletion: 0 }
          )
          if (trackingResponse.data.tracking) {
            setTracking(trackingResponse.data.tracking)
            setRequirementsMessage(trackingResponse.data.tracking?.onboarding?.requirementsMessage || "")
            console.log(trackingResponse.data.tracking)
          } else {
            setTracking(EMPTY_TRACKING)
            setRequirementsMessage("")
          }
          return
        }

        if (featureAccess.response.status === 402) {
          if (isDisposed) return
          setSubscriptionStatus(String(featureAccess.data?.subscriptionStatus || "").toLowerCase())
          setStatusCategory(String(featureAccess.data?.statusCategory || "inactive"))
          return
        }

        const fallback = await apiClient.get("/api/subscription/current", { auth: true })
        if (!fallback.response.ok || !fallback.data?.success) {
          throw new Error(fallback.data?.message || "Unable to verify subscription access")
        }
        if (isDisposed) return
        setSubscriptionStatus(
          String(fallback.data?.statusMeta?.normalizedStatus || fallback.data?.subscription?.status || "").toLowerCase()
        )
        setStatusCategory(String(fallback.data?.statusMeta?.statusCategory || "inactive"))
      } catch (error) {
        if (isDisposed) return
        console.error("Service access check error:", error)
        toast.error(error.message || "Unable to verify service access")
        setSubscriptionStatus("")
        setStatusCategory("inactive")
      } finally {
        if (!isDisposed) setIsCheckingAccess(false)
      }
    }

    loadServicesState()
    return () => {
      isDisposed = true
    }
  }, [])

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
      setIsStartingServices(true)
      const { response, data } = await apiClient.post(
        "/api/services/start",
        {
          requirementsMessage: requirementsMessage.trim(),
          useProfileSnapshot: true,
        },
        { auth: true }
      )

      if (!response.ok || !data?.success) {
        if (data?.profileReadiness) {
          setProfileReadiness(data.profileReadiness)
        }
        throw new Error(data?.message || "Unable to start services")
      }

      setTracking(data.tracking || EMPTY_TRACKING)
      setOnboardingRequired(false)
      toast.success("Services started. Your fulfillment dashboard is now active.")
    } catch (error) {
      console.error("Start services error:", error)
      toast.error(error.message || "Unable to start services")
    } finally {
      setIsStartingServices(false)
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
                  disabled={isStartingServices}
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                >
                  {isStartingServices ? "Starting..." : "Start Services"}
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

        <section className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <aside className="rounded-2xl border border-white/10 bg-white/5 p-5 h-[21rem] flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-violet-300" />
              <h2 className="text-lg font-semibold text-white">Entitlements</h2>
            </div>
            <ul className="space-y-3 flex-1 min-h-0 overflow-y-auto -mr-5 pr-5 [scrollbar-width:thin] [scrollbar-color:rgba(167,139,250,0.55)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-violet-300/50 hover:[&::-webkit-scrollbar-thumb]:bg-violet-300/70">
              {(tracking.entitlements || []).map((item) => (
                <li key={item.id} className="rounded-xl border border-white/10 bg-gray-900/30 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-white">{item.title}</p>
                    <span className={`text-[11px] px-2 py-1 rounded-full border ${STATUS_STYLES[item.status] || STATUS_STYLES.pending}`}>
                      {String(item.status || "pending").replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{item.note}</p>
                </li>
              ))}
            </ul>
          </aside>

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
    </div>
  )
}

export default ServiceTrackingPage
