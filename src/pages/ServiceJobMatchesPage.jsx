import { useEffect, useMemo, useState } from "react"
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
  const [consentModal, setConsentModal] = useState({
    isOpen: false,
    matchId: "",
    roleTitle: "",
    companyName: "",
  })
  const [consentNote, setConsentNote] = useState("")
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false)

  const currentMatches = useMemo(
    () => (Array.isArray(currentCycle?.jobMatches) ? currentCycle.jobMatches : []),
    [currentCycle]
  )

  useEffect(() => {
    let isDisposed = false

    const loadData = async () => {
      try {
        setIsLoading(true)
        const { response, data } = await apiClient.get("/api/services/job-matches", { auth: true })
        if (!response.ok || !data?.success) {
          throw new Error(data?.message || "Unable to load job matches")
        }
        if (isDisposed) return
        setOnboardingRequired(Boolean(data.onboardingRequired))
        setProfileReadiness(data.profileReadiness || { isReady: true, missingItems: [], profileCompletion: 0 })
        setCurrentCycle(data.currentCycle || null)
        setHistoryCycles(Array.isArray(data.historyCycles) ? data.historyCycles : [])
        setSummary(data.summary || {
          total: 0,
          matched: 0,
          shared: 0,
          shortlisted: 0,
          approvedByCandidate: 0,
          rejectedByCandidate: 0,
        })
      } catch (error) {
        if (isDisposed) return
        console.error("Load service job matches error:", error)
        toast.error(error.message || "Unable to load job matches")
      } finally {
        if (!isDisposed) setIsLoading(false)
      }
    }

    loadData()
    return () => {
      isDisposed = true
    }
  }, [])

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
            </div>
            <div className="flex flex-wrap gap-2">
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
              <p className="text-sm text-gray-300">Matched</p>
              <Target className="w-5 h-5 text-sky-300" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{Number(summary.matched || 0)}</p>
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

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 text-xs">
                    <p className="text-gray-300"><span className="text-gray-500">Location:</span> {match.location || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Job Type:</span> {match.jobType || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Work Mode:</span> {match.workMode || "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Fit Score:</span> {Number.isFinite(match.fitScore) ? `${match.fitScore}%` : "N/A"}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Shared:</span> {formatDate(match.sharedAt)}</p>
                    <p className="text-gray-300"><span className="text-gray-500">Posted:</span> {formatDate(match.postedAt)}</p>
                    <p className="text-gray-300 sm:col-span-2"><span className="text-gray-500">Salary:</span> {match.salaryRange || "N/A"}</p>
                    <p className="text-gray-300 sm:col-span-2"><span className="text-gray-500">Source:</span> {match.source || "N/A"}</p>
                  </div>

                  {match.notes ? <p className="text-sm text-gray-300 mt-3">{match.notes}</p> : null}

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
    </div>
  )
}

export default ServiceJobMatchesPage
