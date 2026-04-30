import { useCallback, useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import {
  BriefcaseBusiness,
  CheckCircle2,
  ExternalLink,
  Building2,
  Clock3,
  AlertTriangle,
  Target,
  ShieldCheck,
  XCircle,
  Sparkles,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { toast } from "react-hot-toast"

const STATUS_STYLES = {
  matched: "border-sky-300/40 bg-sky-500/15 text-sky-100",
  shared: "border-violet-300/40 bg-violet-500/15 text-violet-100",
  shortlisted: "border-emerald-300/40 bg-emerald-500/15 text-emerald-100",
  archived: "border-gray-400/40 bg-gray-500/15 text-gray-200",
}

const DECISION_STYLES = {
  approved: "border-emerald-300/40 bg-emerald-500/15 text-emerald-100",
  rejected: "border-rose-300/40 bg-rose-500/15 text-rose-100",
  pending: "border-gray-400/40 bg-gray-500/15 text-gray-100",
}

const formatDate = (value) => {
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

const getStatusLabel = (value) => String(value || "matched").replaceAll("_", " ")
const getFitScoreTone = (score) => {
  const numeric = Number(score || 0)
  if (numeric >= 80) return "from-emerald-400 to-teal-400"
  if (numeric >= 60) return "from-violet-400 to-indigo-400"
  if (numeric >= 40) return "from-amber-400 to-orange-400"
  return "from-rose-400 to-pink-400"
}
const formatCompactNumber = (value) => {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return "N/A"
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(numeric)
}
const formatSalaryDetails = (match) => {
  if (match.salaryRange && !/\$?0(\.0+)?/i.test(String(match.salaryRange).trim())) return match.salaryRange
  const parts = []
  if (Number.isFinite(match.minAnnualSalaryUsd) && Number(match.minAnnualSalaryUsd) > 0) {
    parts.push(`Min $${formatCompactNumber(match.minAnnualSalaryUsd)}`)
  }
  if (Number.isFinite(match.maxAnnualSalaryUsd) && Number(match.maxAnnualSalaryUsd) > 0) {
    parts.push(`Max $${formatCompactNumber(match.maxAnnualSalaryUsd)}`)
  }
  if (Number.isFinite(match.avgAnnualSalaryUsd) && Number(match.avgAnnualSalaryUsd) > 0) {
    parts.push(`Avg $${formatCompactNumber(match.avgAnnualSalaryUsd)}`)
  }
  return parts.join(" | ") || "Not available"
}
const trimList = (items, count = 8) => (Array.isArray(items) ? items.filter(Boolean).slice(0, count) : [])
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

const ServiceJobMatchesPage = () => {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(true)
  const [onboardingRequired, setOnboardingRequired] = useState(false)
  const [profileReadiness, setProfileReadiness] = useState({
    isReady: true,
    missingItems: [],
    profileCompletion: 0,
  })
  const [currentCycle, setCurrentCycle] = useState(null)
  const [historyCycles, setHistoryCycles] = useState([])
  const [summary, setSummary] = useState({
    total: 0,
    matched: 0,
    shared: 0,
    shortlisted: 0,
    approvedByCandidate: 0,
    rejectedByCandidate: 0,
  })
  const [jobsMatchedUsage, setJobsMatchedUsage] = useState({
    limit: 0,
    used: 0,
    remaining: 0,
  })
  const [jobMatchRequestConfig, setJobMatchRequestConfig] = useState(DEFAULT_JOB_MATCH_REQUEST_CONFIG)
  const [requestedRefreshMatches, setRequestedRefreshMatches] = useState(0)
  const [consentModal, setConsentModal] = useState({
    isOpen: false,
    matchId: "",
    roleTitle: "",
    companyName: "",
  })
  const [consentNote, setConsentNote] = useState("")
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false)
  const [expandedSummaries, setExpandedSummaries] = useState({})
  const [refreshModal, setRefreshModal] = useState({
    isOpen: false,
    status: "idle",
    progress: 0,
    message: "",
    acknowledged: false,
  })

  const currentMatches = useMemo(
    () => (Array.isArray(currentCycle?.jobMatches) ? currentCycle.jobMatches : []),
    [currentCycle]
  )

  const loadData = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setIsLoading(true)
      const { response, data } = await apiClient.get("/api/services/job-matches", { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load job matches")
      }
      setOnboardingRequired(Boolean(data.onboardingRequired))
      setProfileReadiness(data.profileReadiness || { isReady: true, missingItems: [], profileCompletion: 0 })
      setCurrentCycle(data.currentCycle || null)
      setHistoryCycles(Array.isArray(data.historyCycles) ? data.historyCycles : [])
      setJobsMatchedUsage(data.jobsMatchedUsage || { limit: 0, used: 0, remaining: 0 })
      setJobMatchRequestConfig(data.jobMatchRequestConfig || DEFAULT_JOB_MATCH_REQUEST_CONFIG)
      setSummary(data.summary || {
        total: 0,
        matched: 0,
        shared: 0,
        shortlisted: 0,
        approvedByCandidate: 0,
        rejectedByCandidate: 0,
      })
    } catch (error) {
      console.error("Load service job matches error:", error)
      if (!silent) {
        toast.error(error.message || "Unable to load job matches")
      }
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (isLoading) {
    return (
      <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 h-36" />
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="h-24 rounded-2xl border border-white/10 bg-white/5" />
            <div className="h-24 rounded-2xl border border-white/10 bg-white/5" />
            <div className="h-24 rounded-2xl border border-white/10 bg-white/5" />
            <div className="h-24 rounded-2xl border border-white/10 bg-white/5" />
          </div>
          <div className="mt-6 h-[26rem] rounded-2xl border border-white/10 bg-white/5" />
        </div>
      </div>
    )
  }

  if (onboardingRequired) {
    return (
      <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
            <h1 className="text-3xl font-bold text-white">Job Matches Tracking Not Ready</h1>
            <p className="text-gray-300 mt-3">
              Start your services first, then your matched opportunities and fit tracking will appear here.
            </p>
            {!profileReadiness.isReady ? (
              <div className="mt-4 rounded-lg border border-amber-300/30 bg-amber-500/10 p-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-200" />
                  <p className="text-sm text-amber-100">Profile completion is required before service onboarding.</p>
                </div>
                <p className="text-xs text-gray-300 mt-2">Missing: {profileReadiness.missingItems.join(", ")}</p>
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={() => navigate("/services")}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
              >
                Go to Service Dashboard
              </Button>
              <Button type="button" onClick={() => navigate("/profile")} className="bg-white/10 hover:bg-white/20 text-white">
                Go to Profile
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const openConsentModal = (match) => {
    setConsentModal({
      isOpen: true,
      matchId: String(match?.id || ""),
      roleTitle: String(match?.roleTitle || "Role"),
      companyName: String(match?.companyName || "Company"),
    })
    setConsentNote("")
  }

  const closeConsentModal = () => {
    if (isSubmittingDecision) return
    setConsentModal({ isOpen: false, matchId: "", roleTitle: "", companyName: "" })
    setConsentNote("")
  }
  const toggleSummary = (matchId) => {
    setExpandedSummaries((prev) => ({
      ...prev,
      [matchId]: !prev[matchId],
    }))
  }
  const profileCompletionValue = Number(profileReadiness.profileCompletion || 0)
  const openRefreshModal = () => {
    setRequestedRefreshMatches(
      normalizeRequestedCount(
        requestedRefreshMatches,
        jobMatchRequestConfig.defaultRequestedCount || jobsMatchedUsage.remaining,
        jobMatchRequestConfig.allowedMax || jobsMatchedUsage.remaining,
      ),
    )
    setRefreshModal({
      isOpen: true,
      status: "idle",
      progress: 0,
      message: "",
      acknowledged: false,
    })
  }
  const closeRefreshModal = () => {
    if (refreshModal.status === "loading") return
    setRefreshModal((prev) => ({ ...prev, isOpen: false }))
  }
  const runRefreshMatches = async () => {
    try {
      setRefreshModal((prev) => ({
        ...prev,
        status: "loading",
        progress: 0,
        message: "",
      }))
      const progressInterval = setInterval(() => {
        setRefreshModal((prev) => ({
          ...prev,
          progress: prev.progress >= 90 ? prev.progress : prev.progress + Math.floor(Math.random() * 10) + 5,
        }))
      }, 600)

      const requestedMatchCount = normalizeRequestedCount(
        requestedRefreshMatches,
        jobMatchRequestConfig.defaultRequestedCount || jobsMatchedUsage.remaining,
        jobMatchRequestConfig.allowedMax || jobsMatchedUsage.remaining,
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
        if (data?.currentCycle) {
          setCurrentCycle(data.currentCycle)
        }
        if (data?.summary) {
          setSummary(data.summary)
        }
        if (data?.jobsMatchedUsage) {
          setJobsMatchedUsage(data.jobsMatchedUsage)
        }
        if (data?.jobMatchRequestConfig) {
          setJobMatchRequestConfig(data.jobMatchRequestConfig)
        }
        throw new Error(data?.message || "Unable to refresh job matches")
      }

      if (data?.currentCycle) setCurrentCycle(data.currentCycle)
      if (data?.summary) setSummary(data.summary)
      if (data?.jobsMatchedUsage) setJobsMatchedUsage(data.jobsMatchedUsage)
      if (data?.jobMatchRequestConfig) setJobMatchRequestConfig(data.jobMatchRequestConfig)
      setRefreshModal((prev) => ({
        ...prev,
        status: "success",
        progress: 100,
        message: data?.message || "New job matches have been added.",
      }))
    } catch (error) {
      console.error("Refresh job matches error:", error)
      setRefreshModal((prev) => ({
        ...prev,
        status: "error",
        message: error.message || "Something went wrong while refreshing matches.",
      }))
    }
  }

  const submitDecision = async (decision) => {
    try {
      if (!consentModal.matchId) {
        throw new Error("Invalid job match selected")
      }
      setIsSubmittingDecision(true)
      const { response, data } = await apiClient.put(
        `/api/services/job-matches/${encodeURIComponent(consentModal.matchId)}/decision`,
        { decision, consentNote: consentNote.trim() },
        { auth: true }
      )

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to save decision")
      }

      if (data.currentCycle) setCurrentCycle(data.currentCycle)
      if (data.summary) setSummary(data.summary)
      toast.success(data.message || "Decision saved")
      closeConsentModal()
    } catch (error) {
      console.error("Save job match decision error:", error)
      toast.error(error.message || "Unable to save decision")
    } finally {
      setIsSubmittingDecision(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
      <div className="absolute inset-0">
        <div className="absolute top-12 right-8 w-72 h-72 bg-violet-500/12 rounded-full blur-3xl" />
        <div className="absolute bottom-8 left-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white">Job Matches Tracking</h1>
              <p className="text-gray-300 mt-2">
                Detailed view of matched opportunities curated by our team for your profile.
              </p>
              <p className="text-xs text-violet-200 mt-2">
                Cycle: {currentCycle?.planName || "Plan"} ({currentCycle?.cycleKey || "N/A"})
              </p>
              {jobsMatchedUsage.limit > 0 ? (
                <p className="text-xs text-gray-400 mt-2">
                  Slots used: {jobsMatchedUsage.used} / {jobsMatchedUsage.limit} | Remaining: {jobsMatchedUsage.remaining}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {jobsMatchedUsage.remaining > 0 ? (
                <Button type="button" onClick={openRefreshModal} className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white">
                  Find More Matches
                </Button>
              ) : null}
              <Button type="button" onClick={() => navigate("/services/applications")} className="bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-300/30">
                View Applications
              </Button>
              <Button type="button" onClick={() => navigate("/services")} className="bg-white/10 hover:bg-white/20 text-white">
                Back to Services
              </Button>
            </div>
          </div>
        </motion.div>

        <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-300">Total Matches</p>
              <BriefcaseBusiness className="w-5 h-5 text-violet-300" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{Number(summary.total || 0)}</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-300">Archived</p>
              <Target className="w-5 h-5 text-sky-300" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{Number(summary.archived || 0)}</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-300">Shared</p>
              <CheckCircle2 className="w-5 h-5 text-violet-300" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{Number(summary.shared || 0)}</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-300">Shortlisted</p>
              <Clock3 className="w-5 h-5 text-emerald-300" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{Number(summary.shortlisted || 0)}</p>
          </article>
        </section>
        <section className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-300">Approved by You</p>
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
            </div>
            <p className="text-2xl font-bold text-white mt-2">{Number(summary.approvedByCandidate || 0)}</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-300">Declined by You</p>
              <XCircle className="w-5 h-5 text-rose-300" />
            </div>
            <p className="text-2xl font-bold text-white mt-2">{Number(summary.rejectedByCandidate || 0)}</p>
          </article>
        </section>

        {jobsMatchedUsage.limit > 0 ? (
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Need More Matches?</h2>
                <p className="text-sm text-gray-300 mt-1">
                  You still have {jobsMatchedUsage.remaining} job match slot{jobsMatchedUsage.remaining === 1 ? "" : "s"} left in this cycle.
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  We&apos;ll search again using your latest profile, skip duplicates, and only add up to your remaining allowance.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {jobsMatchedUsage.remaining > 0 ? (
                  <Button type="button" onClick={openRefreshModal} className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white">
                    Run Auto Matching Again
                  </Button>
                ) : (
                  <Button type="button" disabled className="bg-white/10 text-gray-400">
                    Match Limit Reached
                  </Button>
                )}
                <Button type="button" onClick={() => navigate("/profile")} className="bg-white/10 hover:bg-white/20 text-white">
                  Update Profile
                </Button>
              </div>
            </div>
          </section>
        ) : null}

        <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-semibold text-white">Current Cycle Job Matches</h2>
            <p className="text-xs text-gray-400">
              {formatDate(currentCycle?.startsAt)} - {formatDate(currentCycle?.endsAt)}
            </p>
          </div>

          {currentMatches.length === 0 ? (
            <p className="text-sm text-gray-400">No job matches yet for this cycle.</p>
          ) : (
            <div className="space-y-4 max-h-[34rem] overflow-y-auto -mr-5 pr-5 [scrollbar-width:thin] [scrollbar-color:rgba(167,139,250,0.55)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-violet-300/50 hover:[&::-webkit-scrollbar-thumb]:bg-violet-300/70">
              {currentMatches.map((match, index) => (
                <article key={`${match.id}-${index}`} className="rounded-xl border border-white/10 bg-gray-900/40 p-4">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-white">{match.roleTitle || "Role"}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        <p className="text-sm text-gray-300">{match.companyName || "Company"}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full border w-fit ${STATUS_STYLES[match.matchStatus] || STATUS_STYLES.matched}`}>
                      {getStatusLabel(match.matchStatus)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] px-2 py-1 rounded-full border ${DECISION_STYLES[String(match.candidateDecision || "pending").toLowerCase()] || DECISION_STYLES.pending}`}>
                      Candidate decision: {String(match.candidateDecision || "pending").replaceAll("_", " ")}
                    </span>
                    {match.candidateConsentAt ? (
                      <span className="text-[11px] text-emerald-200">
                        Consent at: {formatDate(match.candidateConsentAt)}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs uppercase tracking-wide text-gray-400">Fit Score</p>
                      <p className="text-sm font-semibold text-white">
                        {Number.isFinite(match.fitScore) ? `${match.fitScore}%` : "N/A"}
                      </p>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${getFitScoreTone(match.fitScore)}`}
                        style={{ width: `${Math.max(0, Math.min(100, Number(match.fitScore || 0)))}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 text-xs">
                    <p className="text-gray-300"><span className="text-gray-500">Location:</span> {match.location || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Job Type:</span> {match.jobType || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Work Mode:</span> {match.workMode || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Seniority:</span> {match.seniority || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Shared:</span> {formatDate(match.sharedAt)}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Posted:</span> {formatDate(match.postedAt)}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Discovered:</span> {formatDate(match.discoveredAt)}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Easy Apply:</span> {match.easyApply ? "Yes" : "No / Unknown"}</p>
                    <p className="text-gray-300 sm:col-span-2"><span className="text-gray-500">Salary:</span> {formatSalaryDetails(match)}</p>
                  </div>

                  {match.notes ? (
                    <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Why This Match</p>
                      <p className="text-sm text-gray-300">{match.notes}</p>
                    </div>
                  ) : null}

                  {match.description ? (
                    <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Job Summary</p>
                      <p className="text-sm text-gray-300 whitespace-pre-line">
                        {expandedSummaries[match.id] || String(match.description).length <= 320
                          ? match.description
                          : `${String(match.description).slice(0, 320).trim()}...`}
                      </p>
                      {String(match.description).length > 320 ? (
                        <button
                          type="button"
                          onClick={() => toggleSummary(match.id)}
                          className="mt-2 text-xs text-violet-200 hover:text-violet-100 underline underline-offset-4"
                        >
                          {expandedSummaries[match.id] ? "Show less" : "Read full summary"}
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {(trimList(match.technologySlugs).length > 0 || trimList(match.keywordSlugs).length > 0) ? (
                    <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {trimList(match.technologySlugs).length > 0 ? (
                        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                          <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Technologies</p>
                          <div className="flex flex-wrap gap-2">
                            {trimList(match.technologySlugs).map((item) => (
                              <span key={`${match.id}-tech-${item}`} className="text-[11px] px-2 py-1 rounded-full border border-violet-300/25 bg-violet-500/10 text-violet-100">
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {trimList(match.keywordSlugs).length > 0 ? (
                        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                          <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Keywords</p>
                          <div className="flex flex-wrap gap-2">
                            {trimList(match.keywordSlugs).map((item) => (
                              <span key={`${match.id}-keyword-${item}`} className="text-[11px] px-2 py-1 rounded-full border border-sky-300/25 bg-sky-500/10 text-sky-100">
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {match.companyDetails ? (
                    <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Company Snapshot</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 text-xs">
                        <p className="text-gray-300"><span className="text-gray-500">Industry:</span> {match.companyDetails.industry || "N/A"}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Country:</span> {match.companyDetails.country || "N/A"}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Employees:</span> {match.companyDetails.employeeCountRange || formatCompactNumber(match.companyDetails.employeeCount)}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Recruiting Agency:</span> {match.companyDetails.isRecruitingAgency ? "Yes" : "No"}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Jobs Open:</span> {formatCompactNumber(match.companyDetails.numJobs)}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Jobs in 30d:</span> {formatCompactNumber(match.companyDetails.numJobsLast30Days)}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Domain:</span> {match.companyDetails.domain || "N/A"}</p>
                        <p className="text-gray-300"><span className="text-gray-500">Blurred:</span> {match.hasBlurredData ? "Yes" : "No"}</p>
                      </div>
                    </div>
                  ) : null}

                  {trimList(match.hiringTeam, 4).length > 0 ? (
                    <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Hiring Team</p>
                      <div className="space-y-2">
                        {trimList(match.hiringTeam, 4).map((member, memberIndex) => (
                          <div key={`${match.id}-hiring-${member.linkedinUrl || member.fullName || memberIndex}`} className="flex items-center justify-between gap-3 text-xs">
                            <div>
                              <p className="text-gray-200">{member.fullName || member.firstName || "Hiring contact"}</p>
                              <p className="text-gray-500">{member.role || "Role not listed"}</p>
                            </div>
                            {member.linkedinUrl ? (
                              <a
                                href={member.linkedinUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-violet-200 hover:text-violet-100"
                              >
                                View
                              </a>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(match.links || []).map((link, linkIndex) => (
                      <a
                        key={`${link.url}-${linkIndex}`}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-violet-300/35 bg-violet-500/10 px-2.5 py-1 text-xs text-violet-100 hover:bg-violet-500/20"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {link.label || "Open Link"}
                      </a>
                    ))}
                    {String(match.matchStatus || "").toLowerCase() === "shared" ? (
                      <Button
                        type="button"
                        onClick={() => openConsentModal(match)}
                        className="h-8 px-3 text-xs bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-100 border border-emerald-300/30"
                      >
                        Consent to Apply
                      </Button>
                    ) : null}
                  </div>

                  {(match.timeline || []).length > 0 ? (
                    <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-3">
                      <p className="text-xs uppercase tracking-wide text-gray-400 mb-2">Timeline</p>
                      <ul className="space-y-2">
                        {(match.timeline || []).map((entry, entryIndex) => (
                          <li key={`${entry.text}-${entryIndex}`} className="text-xs text-gray-300">
                            {formatDate(entry.date)} - {entry.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Previous Cycles Snapshot</h2>
          {historyCycles.length === 0 ? (
            <p className="text-sm text-gray-400">No previous cycle records yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {historyCycles.map((cycle, idx) => (
                <article key={`${cycle.cycleKey || "cycle"}-${idx}`} className="rounded-xl border border-white/10 bg-gray-900/30 p-4">
                  <p className="text-sm font-semibold text-white">{cycle.planName || "Plan"} ({cycle.cycleKey || "Cycle"})</p>
                  <p className="text-xs text-gray-400 mt-2">{formatDate(cycle.startsAt)} - {formatDate(cycle.endsAt)}</p>
                  <p className="text-xs text-violet-200 mt-2">Matches: {Array.isArray(cycle.jobMatches) ? cycle.jobMatches.length : 0}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      {consentModal.isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-gray-900 p-5">
            <h3 className="text-xl font-semibold text-white">Consent to Apply on Your Behalf</h3>
            <p className="text-sm text-gray-300 mt-2">
              You are approving us to apply for <span className="text-violet-200 font-medium">{consentModal.roleTitle}</span> at{" "}
              <span className="text-violet-200 font-medium">{consentModal.companyName}</span> using your latest profile and resume.
            </p>
            <div className="mt-4">
              <label className="block text-sm text-gray-300 mb-2">Optional note to admin team</label>
              <textarea
                value={consentNote}
                onChange={(event) => setConsentNote(event.target.value)}
                maxLength={1000}
                className="w-full min-h-[110px] px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
                placeholder="Any specific preference before we apply..."
              />
              <p className="text-xs text-gray-500 mt-1">{consentNote.length}/1000</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => submitDecision("approved")}
                disabled={isSubmittingDecision}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSubmittingDecision ? "Saving..." : "Approve & Shortlist"}
              </Button>
              <Button
                type="button"
                onClick={() => submitDecision("rejected")}
                disabled={isSubmittingDecision}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Mark as Not Interested
              </Button>
              <Button
                type="button"
                onClick={closeConsentModal}
                disabled={isSubmittingDecision}
                className="bg-white/10 hover:bg-white/20 text-white"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      {refreshModal.isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-gray-900 p-5">
            {refreshModal.status === "idle" ? (
              <>
                <h3 className="text-xl font-semibold text-white">Find More Job Matches</h3>
                <p className="text-sm text-gray-300 mt-2">
                  We&apos;ll run automatic matching again using your latest profile and add only new opportunities to your current cycle.
                </p>
                <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4 space-y-3 text-sm">
                  <p className="text-gray-200">Profile completion: <span className="text-violet-200">{profileCompletionValue}%</span></p>
                  <p className="text-gray-200">Remaining slots this cycle: <span className="text-violet-200">{jobsMatchedUsage.remaining}</span></p>
                  <p className="text-gray-200">Maximum request this run: <span className="text-violet-200">{jobMatchRequestConfig.allowedMax || jobsMatchedUsage.remaining || 0}</span></p>
                  <div>
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">Matches to request now</label>
                    <input
                      type="number"
                      min={jobMatchRequestConfig.allowedMax > 0 ? 1 : 0}
                      max={jobMatchRequestConfig.allowedMax > 0 ? jobMatchRequestConfig.allowedMax : 0}
                      value={jobMatchRequestConfig.allowedMax > 0 ? requestedRefreshMatches : 0}
                      onChange={(event) =>
                        setRequestedRefreshMatches(
                          normalizeRequestedCount(
                            event.target.value,
                            jobMatchRequestConfig.defaultRequestedCount || jobsMatchedUsage.remaining,
                            jobMatchRequestConfig.allowedMax || jobsMatchedUsage.remaining,
                          ),
                        )
                      }
                      disabled={jobMatchRequestConfig.allowedMax <= 0}
                      className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors disabled:opacity-60"
                    />
                  </div>
                  <p className="text-gray-400">Updating your profile can improve role, location, and skill matching quality before you run this again.</p>
                </div>
                <label className="mt-4 flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={refreshModal.acknowledged}
                    onChange={(event) =>
                      setRefreshModal((prev) => ({ ...prev, acknowledged: event.target.checked }))
                    }
                    className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent"
                  />
                  <span className="text-sm text-gray-200">
                    I understand that only new jobs will be added, duplicates will be skipped, and additions will stop once my remaining job match limit is reached.
                  </span>
                </label>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={runRefreshMatches}
                    disabled={!refreshModal.acknowledged || (jobMatchRequestConfig.allowedMax || 0) <= 0 || profileCompletionValue < 100}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Run Auto Matching Again
                  </Button>
                  <Button type="button" onClick={() => navigate("/profile")} className="bg-white/10 hover:bg-white/20 text-white">
                    Update Profile
                  </Button>
                  <Button type="button" onClick={closeRefreshModal} className="bg-white/10 hover:bg-white/20 text-white">
                    Cancel
                  </Button>
                </div>
              </>
            ) : null}

            {refreshModal.status === "loading" ? (
              <div className="flex flex-col items-center text-center py-6">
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
                <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden mt-4">
                  <motion.div
                    className="h-full bg-gradient-to-r from-violet-500 to-indigo-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${refreshModal.progress}%` }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-3">{refreshModal.progress}% Complete</p>
              </div>
            ) : null}

            {refreshModal.status === "success" ? (
              <div className="text-center py-4">
                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/30">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Matches Updated</h3>
                <p className="text-gray-300 mb-6 text-sm">{refreshModal.message}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button type="button" onClick={closeRefreshModal} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    Continue
                  </Button>
                </div>
              </div>
            ) : null}

            {refreshModal.status === "error" ? (
              <div className="text-center py-4">
                <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/30">
                  <AlertTriangle className="w-10 h-10 text-red-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Couldn&apos;t Refresh Matches</h3>
                <p className="text-red-200 mb-6 text-sm">{refreshModal.message}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button type="button" onClick={runRefreshMatches} className="bg-violet-600 hover:bg-violet-700 text-white">
                    Try Again
                  </Button>
                  <Button type="button" onClick={closeRefreshModal} className="bg-white/10 hover:bg-white/20 text-white">
                    Close
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default ServiceJobMatchesPage
