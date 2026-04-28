import { useCallback, useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { toast } from "react-hot-toast"
import {
  BriefcaseBusiness,
  Building2,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  UserRound,
  X,
} from "lucide-react"

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: "", label: "Any employment type" },
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "temporary", label: "Temporary" },
]

const SENIORITY_OPTIONS = [
  { value: "", label: "Any seniority" },
  { value: "junior", label: "Junior" },
  { value: "mid_level", label: "Mid-level" },
  { value: "senior", label: "Senior" },
  { value: "staff", label: "Staff" },
  { value: "c_level", label: "C-level" },
]

const createInitialFilters = () => ({
  jobTitleOr: "",
  jobCountryCodeOr: "",
  jobLocationPatternOr: "",
  employmentStatusesOr: "",
  jobTechnologySlugOr: "",
  jobSeniorityOr: "",
  postedAtMaxAgeDays: "14",
  remoteMode: "all",
})

const createEmptyMatchState = () => ({
  isOpen: false,
  job: null,
  userSearch: "",
  users: [],
  isLoadingUsers: false,
  selectedUserId: "",
  selectedUserStats: null,
  statsError: "",
  isMatching: false,
  fitScore: "",
})

const splitInput = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

const buildSearchPayload = (filters, page = 0) => ({
  page,
  postedAtMaxAgeDays: Number(filters.postedAtMaxAgeDays || 14) || 14,
  remoteMode: filters.remoteMode,
  jobTitleOr: splitInput(filters.jobTitleOr),
  jobCountryCodeOr: splitInput(filters.jobCountryCodeOr),
  jobLocationPatternOr: splitInput(filters.jobLocationPatternOr),
  employmentStatusesOr: filters.employmentStatusesOr ? [filters.employmentStatusesOr] : [],
  jobTechnologySlugOr: splitInput(filters.jobTechnologySlugOr),
  jobSeniorityOr: filters.jobSeniorityOr ? [filters.jobSeniorityOr] : [],
})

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

const formatCompactCurrency = (value) => {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) return ""
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
  }).format(numeric)
}

const formatSalary = (job) => {
  if (job.salaryRange) return job.salaryRange
  const parts = []
  if (Number(job.minAnnualSalaryUsd) > 0) parts.push(`Min ${formatCompactCurrency(job.minAnnualSalaryUsd)}`)
  if (Number(job.maxAnnualSalaryUsd) > 0) parts.push(`Max ${formatCompactCurrency(job.maxAnnualSalaryUsd)}`)
  if (Number(job.avgAnnualSalaryUsd) > 0) parts.push(`Avg ${formatCompactCurrency(job.avgAnnualSalaryUsd)}`)
  return parts.join(" | ") || "Not available"
}

const getJobsUsage = (stats) => {
  const usage = Array.isArray(stats?.usage) ? stats.usage : []
  const jobs = usage.find((item) => String(item?.key || "") === "jobsMatched")
  const used = Number(jobs?.used || 0)
  const limit = Number(jobs?.limit || 0)
  return { used, limit, remaining: Math.max(0, limit - used) }
}

export default function AdminTheirstackSearchSection() {
  const [filters, setFilters] = useState(createInitialFilters())
  const [submittedFilters, setSubmittedFilters] = useState(null)
  const [results, setResults] = useState([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [expandedDescriptions, setExpandedDescriptions] = useState({})
  const [matchState, setMatchState] = useState(createEmptyMatchState())

  const selectedUserStatsUsage = useMemo(() => getJobsUsage(matchState.selectedUserStats), [matchState.selectedUserStats])

  const runSearch = useCallback(async (payload, { append = false } = {}) => {
    try {
      append ? setIsLoadingMore(true) : setIsSearching(true)
      const { response, data } = await apiClient.post("/api/admin/theirstack/jobs/search", payload, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to search jobs")
      }
      const nextItems = Array.isArray(data.items) ? data.items : []
      setPreviewMode(Boolean(data.previewMode))
      setHasMore(Boolean(data.hasMore))
      setPage(Number(data.page || 0))
      setResults((prev) => (append ? [...prev, ...nextItems] : nextItems))
      setHasSearched(true)
      if (!append) setSubmittedFilters(payload)
    } catch (error) {
      console.error("Admin TheirStack search error:", error)
      toast.error(error.message || "Unable to search jobs")
    } finally {
      setIsSearching(false)
      setIsLoadingMore(false)
    }
  }, [])

  const handleSearch = async () => {
    const payload = buildSearchPayload(filters, 0)
    await runSearch(payload, { append: false })
  }

  const handleLoadMore = async () => {
    if (!submittedFilters) return
    await runSearch({ ...submittedFilters, page: page + 1 }, { append: true })
  }

  const loadUsers = useCallback(async (searchValue = "") => {
    try {
      setMatchState((prev) => ({ ...prev, isLoadingUsers: true }))
      // Fetch up to 100 users so we don't silently miss anyone
      const params = new URLSearchParams({ page: "1", limit: "100", role: "user" })
      if (searchValue.trim()) params.set("search", searchValue.trim())
      const { response, data } = await apiClient.get(`/api/admin/users?${params.toString()}`, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load users")
      }
      // Exclude users with no subscription plan or whose service hasn't started yet
      const eligible = (Array.isArray(data.users) ? data.users : []).filter((u) => {
        const hasPlan = Boolean(u?.subscription?.planName)
        const serviceStatus = String(u?.serviceSummary?.status || "pending_start").toLowerCase()
        return hasPlan && serviceStatus !== "pending_start"
      })
      setMatchState((prev) => ({ ...prev, users: eligible, isLoadingUsers: false }))
    } catch (error) {
      console.error("Admin user search error:", error)
      toast.error(error.message || "Unable to load users")
      setMatchState((prev) => ({ ...prev, isLoadingUsers: false }))
    }
  }, [])

  const loadUserStats = useCallback(async (userId) => {
    try {
      const { response, data } = await apiClient.get(`/api/admin/services/user/${userId}/stats`, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load user service stats")
      }
      setMatchState((prev) => ({ ...prev, selectedUserStats: data.stats || null, statsError: "" }))
    } catch (error) {
      console.error("Admin user service stats error:", error)
      setMatchState((prev) => ({ ...prev, selectedUserStats: null, statsError: error.message || "Unable to load user service stats" }))
    }
  }, [])

  useEffect(() => {
    if (!matchState.isOpen) return undefined
    const timeout = setTimeout(() => {
      loadUsers(matchState.userSearch)
    }, 250)
    return () => clearTimeout(timeout)
  }, [matchState.isOpen, matchState.userSearch, loadUsers])

  useEffect(() => {
    if (!matchState.selectedUserId) return
    loadUserStats(matchState.selectedUserId)
  }, [matchState.selectedUserId, loadUserStats])

  const openMatchModal = (job) => {
    setMatchState({ ...createEmptyMatchState(), isOpen: true, job })
  }

  const closeMatchModal = () => {
    if (matchState.isMatching) return
    setMatchState(createEmptyMatchState())
  }

  const handleMatchToUser = async () => {
    try {
      if (!matchState.job || !matchState.selectedUserId) {
        toast.error("Select a user first")
        return
      }
      if (selectedUserStatsUsage.limit <= 0) {
        toast.error("This user does not have job-match allowance in the current cycle")
        return
      }
      if (selectedUserStatsUsage.remaining <= 0) {
        toast.error("This user has no job-match slots remaining")
        return
      }
      setMatchState((prev) => ({ ...prev, isMatching: true }))
      const job = matchState.job
      const { response, data } = await apiClient.post(
        "/api/admin/services/job-matches",
        {
          userIds: [matchState.selectedUserId],
          roleTitle: job.roleTitle || "",
          companyName: job.companyName || "",
          externalJobId: job.externalJobId || "",
          location: job.location || "",
          jobType: job.jobType || "",
          workMode: job.workMode || "",
          isRemote: Boolean(job.isRemote),
          isHybrid: Boolean(job.isHybrid),
          easyApply: Boolean(job.easyApply),
          source: "Admin TheirStack Search",
          matchStatus: "shared",
          seniority: job.seniority || "",
          salaryRange: job.salaryRange || "",
          salaryCurrency: job.salaryCurrency || "USD",
          minAnnualSalaryUsd: job.minAnnualSalaryUsd,
          maxAnnualSalaryUsd: job.maxAnnualSalaryUsd,
          postedAt: job.postedAt,
          description: job.description || "",
          notes: previewMode ? "Curated by admin from preview-mode job search." : "Curated by admin from job search.",
          links: Array.isArray(job.links) ? job.links : [],
          timelineText: "Opportunity curated and shared by the Innovent team.",
          fitScore: matchState.fitScore ? Number(matchState.fitScore) : null,
          keywordSlugs: Array.isArray(job.keywordSlugs) ? job.keywordSlugs : [],
          technologySlugs: Array.isArray(job.technologySlugs) ? job.technologySlugs : [],
          hiringTeam: Array.isArray(job.hiringTeam) ? job.hiringTeam : [],
          companyDetails: job.companyDetails || {},
          companyDomain: job.companyDomain || "",
          hasBlurredData: Boolean(job.hasBlurredData),
        },
        { auth: true },
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to match job to user")
      }
      toast.success(data?.message || "Job matched to user successfully")
      closeMatchModal()
    } catch (error) {
      console.error("Admin match to user error:", error)
      toast.error(error.message || "Unable to match job to user")
      setMatchState((prev) => ({ ...prev, isMatching: false }))
    }
  }

  return (
    <TabsContent value="jobSearch">
      <div className="space-y-6">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">TheirStack Job Search</h2>
              <p className="text-sm text-gray-300 mt-1">Search jobs manually, review details, and match a curated role directly to a user.</p>
            </div>
            {previewMode ? <div className="rounded-xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">Preview mode is active. Upstream data may be blurred while you test.</div> : null}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
            <input value={filters.jobTitleOr} onChange={(e) => setFilters((prev) => ({ ...prev, jobTitleOr: e.target.value }))} placeholder="Job titles (comma-separated)" className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" />
            <input value={filters.jobCountryCodeOr} onChange={(e) => setFilters((prev) => ({ ...prev, jobCountryCodeOr: e.target.value }))} placeholder="Country codes (US, IN)" className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" />
            <input value={filters.jobLocationPatternOr} onChange={(e) => setFilters((prev) => ({ ...prev, jobLocationPatternOr: e.target.value }))} placeholder="Locations" className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" />
            <input value={filters.jobTechnologySlugOr} onChange={(e) => setFilters((prev) => ({ ...prev, jobTechnologySlugOr: e.target.value }))} placeholder="Technologies" className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" />
            <select value={filters.employmentStatusesOr} onChange={(e) => setFilters((prev) => ({ ...prev, employmentStatusesOr: e.target.value }))} className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60">{EMPLOYMENT_STATUS_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>
            <select value={filters.jobSeniorityOr} onChange={(e) => setFilters((prev) => ({ ...prev, jobSeniorityOr: e.target.value }))} className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60">{SENIORITY_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>
            <input value={filters.postedAtMaxAgeDays} onChange={(e) => setFilters((prev) => ({ ...prev, postedAtMaxAgeDays: e.target.value }))} placeholder="Posted within days" className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" />
            <select value={filters.remoteMode} onChange={(e) => setFilters((prev) => ({ ...prev, remoteMode: e.target.value }))} className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"><option value="all">Any work mode</option><option value="remote">Remote only</option><option value="onsite">Non-remote only</option></select>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSearch} disabled={isSearching} className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white">{isSearching ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Searching...</> : <><Search className="w-4 h-4 mr-2" /> Search Jobs</>}</Button>
            <Button onClick={() => setFilters(createInitialFilters())} className="bg-white/10 hover:bg-white/20 text-white">Reset Filters</Button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div><h3 className="text-lg font-semibold text-white">Search Results</h3><p className="text-sm text-gray-400">10 results per page. Load more only when needed.</p></div>
            {hasSearched ? <p className="text-xs text-gray-400">Showing {results.length} result{results.length === 1 ? "" : "s"}</p> : null}
          </div>
          {!hasSearched ? <div className="rounded-xl border border-dashed border-white/10 bg-gray-900/30 px-4 py-10 text-center text-sm text-gray-400">Run a search to pull jobs from TheirStack.</div> : results.length === 0 ? <div className="rounded-xl border border-dashed border-white/10 bg-gray-900/30 px-4 py-10 text-center text-sm text-gray-400">No jobs returned for this search.</div> : (
            <div className="space-y-4">
              {results.map((job, index) => {
                const key = job.externalJobId || `${job.roleTitle}-${index}`
                const isExpanded = Boolean(expandedDescriptions[key])
                const description = String(job.description || "")
                return (
                  <motion.article key={`${key}-${index}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-white/10 bg-gray-900/35 p-4 space-y-4">
                    <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-white">{job.roleTitle || "Role"}</p>
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-300">
                          <span className="inline-flex items-center gap-1.5"><Building2 className="w-4 h-4 text-violet-300" /> {job.companyName || "Company"}</span>
                          <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4 text-violet-300" /> {job.location || "Location not available"}</span>
                          <span className="inline-flex items-center gap-1.5"><BriefcaseBusiness className="w-4 h-4 text-violet-300" /> {job.jobType || "Job type not listed"}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button onClick={() => openMatchModal(job)} className="bg-emerald-500 hover:bg-emerald-600 text-white"><UserRound className="w-4 h-4 mr-2" /> Match To User</Button>
                        {Array.isArray(job.links) && job.links[0]?.url ? <a href={job.links[0].url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/20"><ExternalLink className="w-4 h-4" /> Open Job</a> : null}
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3 text-sm">
                      <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-gray-300"><span className="text-gray-500">Work mode:</span> {job.workMode || "N/A"}</div>
                      <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-gray-300"><span className="text-gray-500">Posted:</span> {formatDate(job.postedAt)}</div>
                      <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-gray-300"><span className="text-gray-500">Salary:</span> {formatSalary(job)}</div>
                      <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-gray-300"><span className="text-gray-500">Seniority:</span> {job.seniority || "N/A"}</div>
                    </div>
                    {description ? <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Description</p><p className="text-sm text-gray-300 whitespace-pre-line">{isExpanded || description.length <= 420 ? description : `${description.slice(0, 420).trim()}...`}</p>{description.length > 420 ? <button type="button" onClick={() => setExpandedDescriptions((prev) => ({ ...prev, [key]: !prev[key] }))} className="mt-2 text-xs text-violet-200 underline underline-offset-4 hover:text-violet-100">{isExpanded ? "Show less" : "Read full description"}</button> : null}</div> : null}
                    <div className="grid xl:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Technologies</p><div className="flex flex-wrap gap-2">{(Array.isArray(job.technologySlugs) ? job.technologySlugs.slice(0, 12) : []).map((item) => <span key={`${key}-${item}`} className="text-[11px] px-2 py-1 rounded-full border border-violet-300/25 bg-violet-500/10 text-violet-100">{item}</span>)}{(!Array.isArray(job.technologySlugs) || job.technologySlugs.length === 0) ? <span className="text-xs text-gray-500">No technologies listed</span> : null}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Company Snapshot</p><div className="space-y-1 text-sm text-gray-300"><p><span className="text-gray-500">Industry:</span> {job.companyDetails?.industry || "N/A"}</p><p><span className="text-gray-500">Domain:</span> {job.companyDetails?.domain || job.companyDomain || "N/A"}</p><p><span className="text-gray-500">Country:</span> {job.companyDetails?.country || job.country || "N/A"}</p><p><span className="text-gray-500">Employees:</span> {job.companyDetails?.employeeCountRange || "N/A"}</p></div></div>
                    </div>
                  </motion.article>
                )
              })}
              {hasMore ? <div className="pt-2 flex justify-center"><Button onClick={handleLoadMore} disabled={isLoadingMore} className="bg-white/10 hover:bg-white/20 text-white border border-white/20">{isLoadingMore ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading more...</> : "Load More Results"}</Button></div> : null}
            </div>
          )}
        </div>
      </div>

      {matchState.isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-4xl rounded-2xl border border-white/10 bg-gray-900 p-5">
            <div className="flex items-start justify-between gap-4"><div><h3 className="text-xl font-semibold text-white">Match Job To User</h3><p className="text-sm text-gray-300 mt-1">{matchState.job?.roleTitle || "Role"} at {matchState.job?.companyName || "Company"}</p></div><button type="button" onClick={closeMatchModal} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button></div>
            <div className="mt-5 grid lg:grid-cols-[1.15fr,0.85fr] gap-5">
              <div className="space-y-4">
                <input value={matchState.userSearch} onChange={(e) => setMatchState((prev) => ({ ...prev, userSearch: e.target.value }))} placeholder="Search users by name or email" className="h-10 w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" />
                <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">{matchState.isLoadingUsers ? <div className="rounded-lg border border-white/10 bg-gray-900/35 px-4 py-8 text-center text-sm text-gray-400">Loading users...</div> : matchState.users.map((user) => { const active = String(matchState.selectedUserId || "") === String(user._id || ""); const planName = user?.subscription?.planName || ""; const serviceStatus = String(user?.serviceSummary?.status || "").replace(/_/g, " "); return <button key={user._id} type="button" onClick={() => setMatchState((prev) => ({ ...prev, selectedUserId: user._id }))} className={`w-full rounded-lg border px-4 py-3 text-left transition ${active ? "border-emerald-300/40 bg-emerald-500/10" : "border-white/10 bg-gray-900/35 hover:bg-white/5"}`}><p className="text-sm font-medium text-white">{user.name || "Unnamed User"}</p><p className="text-xs text-gray-400 mt-0.5">{user.email || "No email"}</p><div className="flex flex-wrap gap-1.5 mt-1.5">{planName ? <span className="text-[10px] px-2 py-0.5 rounded-full border border-violet-300/25 bg-violet-500/10 text-violet-200">{planName}</span> : null}{serviceStatus ? <span className="text-[10px] px-2 py-0.5 rounded-full border border-emerald-300/20 bg-emerald-500/10 text-emerald-200 capitalize">{serviceStatus}</span> : null}</div></button> })}{!matchState.isLoadingUsers && matchState.users.length === 0 ? <div className="rounded-lg border border-white/10 bg-gray-900/35 px-4 py-8 text-center text-sm text-gray-400">No eligible users found. Only users with an active plan and started service are shown.</div> : null}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <h4 className="text-lg font-semibold text-white">Selected User Service Capacity</h4>
                {!matchState.selectedUserId ? <p className="text-sm text-gray-400">Select a user to inspect remaining job match slots.</p> : matchState.statsError ? <div className="rounded-lg border border-rose-300/30 bg-rose-500/10 px-3 py-3 text-sm text-rose-100">{matchState.statsError}</div> : matchState.selectedUserStats ? <><div className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-1 text-sm text-gray-300"><p><span className="text-gray-500">Plan:</span> {matchState.selectedUserStats.planName || "N/A"}</p><p><span className="text-gray-500">Cycle:</span> {matchState.selectedUserStats.cycleKey || "N/A"}</p><p><span className="text-gray-500">Status:</span> {matchState.selectedUserStats.status || "N/A"}</p></div><div className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 p-4"><p className="text-xs uppercase tracking-wide text-emerald-100">Job Match Usage</p><p className="text-lg font-semibold text-white mt-1">{selectedUserStatsUsage.used} / {selectedUserStatsUsage.limit}</p><p className="text-sm text-emerald-100 mt-1">Remaining slots: {selectedUserStatsUsage.remaining}</p></div><input type="number" min="0" max="100" value={matchState.fitScore} onChange={(e) => setMatchState(prev => ({ ...prev, fitScore: e.target.value }))} placeholder="Fit Score (0-100)" className="h-10 w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60" /><Button onClick={handleMatchToUser} disabled={matchState.isMatching || selectedUserStatsUsage.remaining <= 0 || selectedUserStatsUsage.limit <= 0} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white">{matchState.isMatching ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Matching...</> : "Match Job To Selected User"}</Button></> : <p className="text-sm text-gray-400">Loading user service capacity...</p>}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </TabsContent>
  )
}
