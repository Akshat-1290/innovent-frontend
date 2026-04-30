import { useCallback, useEffect, useMemo, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { ExternalLink, RefreshCcw, UserRound } from "lucide-react"
import { toast } from "react-hot-toast"

const formatDateTime = (value) => {
  if (!value) return "Not available"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

const statusLabel = (value) => String(value || "").replaceAll("_", " ")

const parseLinksInput = (value) =>
  String(value || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [left, ...rest] = line.split("|")
      if (rest.length === 0) return { label: "Open link", url: left.trim() }
      return { label: left.trim() || "Open link", url: rest.join("|").trim() }
    })
    .filter((item) => item.url)

const statusBadgeClasses = (value) => {
  const status = String(value || "").toLowerCase()
  if (["submitted", "offer", "matched", "shortlisted", "consented"].includes(status)) {
    return "border-emerald-300/30 bg-emerald-500/10 text-emerald-100"
  }
  if (["rejected", "archived"].includes(status)) {
    return "border-rose-300/30 bg-rose-500/10 text-rose-100"
  }
  if (["pending", "pending_submission", "shared", "interview"].includes(status)) {
    return "border-amber-300/30 bg-amber-500/10 text-amber-100"
  }
  return "border-violet-300/30 bg-violet-500/10 text-violet-100"
}

const toDateTimeLocal = (value) => {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 16)
}

const toLinksText = (links) =>
  Array.isArray(links)
    ? links
        .map((item) => (item?.label && item?.url ? `${item.label}|${item.url}` : item?.url || ""))
        .filter(Boolean)
        .join("\n")
    : ""

const createEmptyJobForm = () => ({
  roleTitle: "",
  companyName: "",
  externalJobId: "",
  location: "",
  jobType: "",
  workMode: "",
  isRemote: false,
  isHybrid: false,
  easyApply: false,
  source: "",
  matchStatus: "shared",
  fitScore: "",
  seniority: "",
  salaryRange: "",
  salaryCurrency: "USD",
  minAnnualSalaryUsd: "",
  maxAnnualSalaryUsd: "",
  postedAt: "",
  description: "",
  notes: "",
  links: "",
  timelineText: "",
})

const createEmptyApplicationForm = () => ({
  roleTitle: "",
  companyName: "",
  location: "",
  jobType: "",
  workMode: "",
  source: "",
  applicationStatus: "pending_submission",
  submittedAt: "",
  submittedBy: "Admin Team",
  resumeVersion: "",
  notes: "",
  candidateConsentNote: "",
  timelineNote: "",
  links: "",
  evidenceLinks: "",
})

const createEmptyAdminUpdateForm = () => ({
  text: "",
  links: "",
})

const createEmptyResumeUpdateForm = () => ({
  action: "",
  by: "Admin Team",
  resumeUrl: "",
  resumeFileName: "",
  resumeMimeType: "application/pdf",
  links: "",
})

export default function AdminServicesSection({
  selectedUserId = "",
  navigateToUserProfile,
  navigateToUserServices,
  navigateToUsersList,
}) {
  const [isLoading, setIsLoading] = useState(false)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [overview, setOverview] = useState(null)
  const [jobMatches, setJobMatches] = useState([])
  const [applications, setApplications] = useState([])
  const [updates, setUpdates] = useState([])
  const [userCycleStats, setUserCycleStats] = useState(null)
  const [userDirectory, setUserDirectory] = useState([])
  const [selectedServicesTab, setSelectedServicesTab] = useState("jobMatches")
  const [jobMatchStatus, setJobMatchStatus] = useState("all")
  const [applicationStatus, setApplicationStatus] = useState("all")
  const [updateType, setUpdateType] = useState("all")
  const [applicationMode, setApplicationMode] = useState("create")
  const [applicationUserId, setApplicationUserId] = useState(selectedUserId || "")
  const [selectedApplicationId, setSelectedApplicationId] = useState("")
  const [jobForm, setJobForm] = useState(createEmptyJobForm())
  const [applicationForm, setApplicationForm] = useState(createEmptyApplicationForm())
  const [adminUpdateForm, setAdminUpdateForm] = useState(createEmptyAdminUpdateForm())
  const [resumeUpdateForm, setResumeUpdateForm] = useState(createEmptyResumeUpdateForm())

  const userMapFromActivity = useMemo(() => {
    const map = new Map()
    ;[...jobMatches, ...applications, ...updates].forEach((item) => {
      const user = item?.user
      if (!user?._id || map.has(user._id)) return
      map.set(user._id, {
        _id: user._id,
        name: user.name || "",
        email: user.email || "",
      })
    })
    return map
  }, [jobMatches, applications, updates])

  const userDirectoryOptions = useMemo(() => {
    const map = new Map()
    userDirectory.forEach((user) => {
      if (!user?._id) return
      map.set(user._id, {
        _id: user._id,
        name: user.name || "",
        email: user.email || "",
      })
    })
    userMapFromActivity.forEach((value, key) => {
      if (!map.has(key)) map.set(key, value)
    })
    if (selectedUserId && !map.has(selectedUserId)) {
      map.set(selectedUserId, {
        _id: selectedUserId,
        name: "Selected User",
        email: selectedUserId,
      })
    }
    return Array.from(map.values()).sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email))
  }, [userDirectory, userMapFromActivity, selectedUserId])

  const selectedUserOption = useMemo(
    () => userDirectoryOptions.find((item) => item._id === selectedUserId),
    [selectedUserId, userDirectoryOptions],
  )

  const isUserFocused = Boolean(selectedUserId)
  const effectiveUserIdFilter = isUserFocused ? selectedUserId : ""
  const effectiveApplicationUserId = isUserFocused ? selectedUserId : applicationUserId

  const applicationsForSelectedUser = useMemo(
    () =>
      applications.filter(
        (item) => String(item?.user?._id || "") === String(effectiveApplicationUserId || ""),
      ),
    [applications, effectiveApplicationUserId],
  )

  const selectedApplication = useMemo(
    () => applicationsForSelectedUser.find((item) => String(item.id || "") === String(selectedApplicationId || "")),
    [applicationsForSelectedUser, selectedApplicationId],
  )

  const hydrateApplicationForm = useCallback((applicationItem) => {
    if (!applicationItem) return
    setApplicationForm((prev) => ({
      ...prev,
      roleTitle: applicationItem.roleTitle || "",
      companyName: applicationItem.companyName || "",
      location: applicationItem.location || "",
      jobType: applicationItem.jobType || "",
      workMode: applicationItem.workMode || "",
      source: applicationItem.source || "",
      applicationStatus: applicationItem.applicationStatus || "pending_submission",
      submittedAt: toDateTimeLocal(applicationItem.submittedAt),
      submittedBy: applicationItem.submittedBy || "Admin Team",
      resumeVersion: applicationItem.resumeVersion || "",
      notes: applicationItem.notes || "",
      candidateConsentNote: applicationItem.candidateConsentNote || "",
      links: toLinksText(applicationItem.links),
      evidenceLinks: toLinksText(applicationItem.evidenceLinks),
      timelineNote: "",
    }))
    console.log("Hydrating application form with:", applicationItem)
  }, [])

  const adminUpdatesList = useMemo(
    () => updates.filter((item) => item.updateType === "admin_update"),
    [updates],
  )
  const resumeUpdatesList = useMemo(
    () => updates.filter((item) => item.updateType === "resume_update"),
    [updates],
  )

  const queryString = useMemo(() => {
    const params = new URLSearchParams()
    if (effectiveUserIdFilter.trim()) params.set("userId", effectiveUserIdFilter.trim())
    return params.toString()
  }, [effectiveUserIdFilter])

  useEffect(() => {
    setApplicationUserId(selectedUserId || "")
    setSelectedApplicationId("")
    setApplicationMode("create")
  }, [selectedUserId])

  useEffect(() => {
    if (!effectiveApplicationUserId) {
      setSelectedApplicationId("")
      return
    }
    const stillValid = applicationsForSelectedUser.some((item) => item.id === selectedApplicationId)
    if (!stillValid) setSelectedApplicationId("")
  }, [effectiveApplicationUserId, applicationsForSelectedUser, selectedApplicationId])

  useEffect(() => {
    hydrateApplicationForm(selectedApplication)
  }, [selectedApplication, hydrateApplicationForm])

  const fetchUserDirectory = useCallback(async (searchValue = "") => {
    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "100",
        role: "user",
      })
      if (searchValue.trim()) params.set("search", searchValue.trim())
      const { response, data } = await apiClient.get(`/api/admin/users?${params.toString()}`, {
        auth: true,
      })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch users")
      }
      setUserDirectory(Array.isArray(data.users) ? data.users : [])
    } catch (error) {
      console.error("Admin services user directory fetch error:", error)
      toast.error(error.message || "Unable to load users")
    }
  }, [])

  const fetchServicesData = useCallback(async () => {
    try {
      setIsLoading(true)
      const overviewPath = "/api/admin/services/overview"
      const jobMatchesPath = `/api/admin/services/job-matches?${new URLSearchParams({
        ...(queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {}),
        status: jobMatchStatus,
        page: "1",
        limit: "20",
      }).toString()}`
      const applicationsPath = `/api/admin/services/applications?${new URLSearchParams({
        ...(queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {}),
        status: applicationStatus,
        page: "1",
        limit: "20",
      }).toString()}`
      const updatesPath = `/api/admin/services/updates?${new URLSearchParams({
        ...(queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {}),
        type: updateType,
        page: "1",
        limit: "20",
      }).toString()}`

      const requests = [
        apiClient.get(overviewPath, { auth: true }),
        apiClient.get(jobMatchesPath, { auth: true }),
        apiClient.get(applicationsPath, { auth: true }),
        apiClient.get(updatesPath, { auth: true }),
      ]
      if (isUserFocused && selectedUserId) {
        requests.push(apiClient.get(`/api/admin/services/user/${selectedUserId}/stats`, { auth: true }))
      }

      const [overviewReq, matchesReq, appsReq, updatesReq, userStatsReq] = await Promise.all(requests)

      if (!overviewReq.response.ok || !matchesReq.response.ok || !appsReq.response.ok || !updatesReq.response.ok) {
        throw new Error("Unable to load service fulfillment data")
      }

      setOverview(overviewReq.data?.totals || null)
      setJobMatches(Array.isArray(matchesReq.data?.items) ? matchesReq.data.items : [])
      setApplications(Array.isArray(appsReq.data?.items) ? appsReq.data.items : [])
      setUpdates(Array.isArray(updatesReq.data?.items) ? updatesReq.data.items : [])
      if (isUserFocused) {
        if (userStatsReq?.response?.ok && userStatsReq?.data?.success) {
          setUserCycleStats(userStatsReq.data.stats || null)
        } else {
          setUserCycleStats(null)
        }
      } else {
        setUserCycleStats(null)
      }
    } catch (error) {
      console.error("Admin services section fetch error:", error)
      toast.error(error.message || "Unable to load service fulfillment")
    } finally {
      setIsLoading(false)
    }
  }, [queryString, jobMatchStatus, applicationStatus, updateType, isUserFocused, selectedUserId])

  useEffect(() => {
    fetchServicesData()
  }, [fetchServicesData])

  useEffect(() => {
    fetchUserDirectory("")
  }, [fetchUserDirectory])

  const handleCreateJobMatch = async () => {
    try {
      const targetUserId = String(selectedUserId || "").trim()
      if (!targetUserId) {
        toast.error("Select a user")
        return
      }
      if (!jobForm.roleTitle.trim() || !jobForm.companyName.trim()) {
        toast.error("Role title and company name are required")
        return
      }
      setIsActionLoading(true)
      const { response, data } = await apiClient.post(
        "/api/admin/services/job-matches",
        {
           userIds: [targetUserId],
          roleTitle: jobForm.roleTitle.trim(),
          companyName: jobForm.companyName.trim(),
          externalJobId: jobForm.externalJobId.trim(),
          location: jobForm.location.trim(),
          jobType: jobForm.jobType.trim(),
          workMode: jobForm.workMode.trim(),
          isRemote: jobForm.isRemote,
          isHybrid: jobForm.isHybrid,
          easyApply: jobForm.easyApply,
          source: jobForm.source.trim(),
          matchStatus: jobForm.matchStatus,
          fitScore: jobForm.fitScore === "" ? null : Number(jobForm.fitScore),
          seniority: jobForm.seniority.trim(),
          salaryRange: jobForm.salaryRange.trim(),
          salaryCurrency: jobForm.salaryCurrency.trim(),
          minAnnualSalaryUsd: jobForm.minAnnualSalaryUsd === "" ? null : Number(jobForm.minAnnualSalaryUsd),
          maxAnnualSalaryUsd: jobForm.maxAnnualSalaryUsd === "" ? null : Number(jobForm.maxAnnualSalaryUsd),
          postedAt: jobForm.postedAt ? new Date(jobForm.postedAt).toISOString() : null,
          description: jobForm.description.trim(),
          notes: jobForm.notes.trim(),
          links: parseLinksInput(jobForm.links),
          timelineText: jobForm.timelineText.trim(),
        },
        { auth: true },
      )
      if (!response.ok) throw new Error(data?.message || "Unable to create job match")
      toast.success(data?.message || "Job match created")
      await fetchServicesData()
      setJobForm(createEmptyJobForm())
    } catch (error) {
      console.error("Create admin job match error:", error)
      toast.error(error.message || "Unable to create job match")
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleUpdateApplication = async () => {
    try {
      const userId = String(selectedUserId || "").trim()
      const applicationId = String(selectedApplicationId || "").trim()
      if (!userId || !applicationId) {
        toast.error("Select a user and application to update")
        return
      }
      setIsActionLoading(true)
      const { response, data } = await apiClient.patch(
        `/api/admin/services/applications/${userId}/${applicationId}`,
        {
          roleTitle: applicationForm.roleTitle.trim(),
          companyName: applicationForm.companyName.trim(),
          location: applicationForm.location.trim(),
          jobType: applicationForm.jobType.trim(),
          workMode: applicationForm.workMode.trim(),
          source: applicationForm.source.trim(),
          applicationStatus: applicationForm.applicationStatus,
          submittedAt: applicationForm.submittedAt
            ? new Date(applicationForm.submittedAt).toISOString()
            : undefined,
          submittedBy: applicationForm.submittedBy.trim(),
          resumeVersion: applicationForm.resumeVersion.trim(),
          notes: applicationForm.notes.trim(),
          timelineNote: applicationForm.timelineNote.trim(),
          links: parseLinksInput(applicationForm.links),
          evidenceLinks: parseLinksInput(applicationForm.evidenceLinks),
        },
        { auth: true },
      )
      if (!response.ok) throw new Error(data?.message || "Unable to update application")
      toast.success(data?.message || "Application updated")
      await fetchServicesData()
      setSelectedApplicationId("")
      setApplicationForm(createEmptyApplicationForm())
    } catch (error) {
      console.error("Update admin application error:", error)
      toast.error(error.message || "Unable to update application")
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleCreateApplication = async () => {
    try {
      const userId = String(selectedUserId || "").trim()
      if (!userId) {
        toast.error("Select a user first")
        return
      }
      if (!applicationForm.roleTitle.trim() || !applicationForm.companyName.trim()) {
        toast.error("Role title and company name are required")
        return
      }
      setIsActionLoading(true)
      const { response, data } = await apiClient.post(
        "/api/admin/services/applications",
        {
          userId,
          roleTitle: applicationForm.roleTitle.trim(),
          companyName: applicationForm.companyName.trim(),
          location: applicationForm.location.trim(),
          jobType: applicationForm.jobType.trim(),
          workMode: applicationForm.workMode.trim(),
          source: applicationForm.source.trim(),
          applicationStatus: applicationForm.applicationStatus,
          submittedAt: applicationForm.submittedAt
            ? new Date(applicationForm.submittedAt).toISOString()
            : undefined,
          submittedBy: applicationForm.submittedBy.trim(),
          resumeVersion: applicationForm.resumeVersion.trim(),
          notes: applicationForm.notes.trim(),
          timelineNote: applicationForm.timelineNote.trim(),
          links: parseLinksInput(applicationForm.links),
          evidenceLinks: parseLinksInput(applicationForm.evidenceLinks),
        },
        { auth: true },
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to create application")
      }
      toast.success(data?.message || "Application created")
      await fetchServicesData()
      setSelectedApplicationId("")
      setApplicationForm(createEmptyApplicationForm())
    } catch (error) {
      console.error("Create admin application error:", error)
      toast.error(error.message || "Unable to create application")
    } finally {
      setIsActionLoading(false)
    }
  }

  const handlePostAdminUpdate = async () => {
    try {
      const targetUserId = String(selectedUserId || "").trim()
      if (!targetUserId || !adminUpdateForm.text.trim()) {
        toast.error("Select a user and add update text")
        return
      }
      setIsActionLoading(true)
      const { response, data } = await apiClient.post(
        "/api/admin/services/updates/admin",
        {
          userIds: [targetUserId],
          text: adminUpdateForm.text.trim(),
          links: parseLinksInput(adminUpdateForm.links),
        },
        { auth: true },
      )
      if (!response.ok) throw new Error(data?.message || "Unable to post admin update")
      toast.success(data?.message || "Admin update posted")
      await fetchServicesData()
      setAdminUpdateForm(createEmptyAdminUpdateForm())
    } catch (error) {
      console.error("Post admin update error:", error)
      toast.error(error.message || "Unable to post admin update")
    } finally {
      setIsActionLoading(false)
    }
  }

  const handlePostResumeUpdate = async () => {
    try {
      const targetUserId = String(selectedUserId || "").trim()
      if (!targetUserId || !resumeUpdateForm.action.trim()) {
        toast.error("Select a user and add resume action")
        return
      }
      setIsActionLoading(true)
      const { response, data } = await apiClient.post(
        "/api/admin/services/updates/resume",
        {
          userIds: [targetUserId],
          action: resumeUpdateForm.action.trim(),
          by: resumeUpdateForm.by.trim() || "Admin Team",
          resumeUrl: resumeUpdateForm.resumeUrl.trim(),
          resumeFileName: resumeUpdateForm.resumeFileName.trim(),
          resumeMimeType: resumeUpdateForm.resumeMimeType.trim(),
          links: parseLinksInput(resumeUpdateForm.links),
        },
        { auth: true },
      )
      if (!response.ok) throw new Error(data?.message || "Unable to post resume update")
      toast.success(data?.message || "Resume update posted")
      await fetchServicesData()
      setResumeUpdateForm(createEmptyResumeUpdateForm())
    } catch (error) {
      console.error("Post resume update error:", error)
      toast.error(error.message || "Unable to post resume update")
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <TabsContent value="services">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">Service Fulfillment</h2>
            <p className="text-sm text-gray-300 mt-1">
              Manage job matches, applications, resume updates, and admin updates without manual IDs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedUserId ? (
              <Button
                onClick={() => navigateToUserProfile?.(selectedUserId)}
                className="bg-emerald-500/80 hover:bg-emerald-500 text-white"
              >
                <UserRound className="w-4 h-4 mr-2" />
                Open User Profile
              </Button>
            ) : null}
            <Button
              onClick={fetchServicesData}
              disabled={isLoading}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
            >
              <RefreshCcw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              {isLoading ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        </div>

        {isUserFocused ? (
          <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3">
            <p className="text-sm text-emerald-100">
              User-focused mode is enabled for{" "}
              <span className="font-semibold">
                {selectedUserOption?.name || "Selected User"} ({selectedUserOption?.email || selectedUserId})
              </span>
              . All actions and history are limited to this user.
            </p>
            {String(userCycleStats?.onboardingRequirementsMessage || "").trim() ? (
              <div className="mt-3 rounded-lg border border-emerald-200/25 bg-emerald-500/5 px-3 py-2">
                <p className="text-[11px] uppercase tracking-wide text-emerald-200/80">Onboarding Requirements</p>
                <p className="text-sm text-emerald-100 mt-1 whitespace-pre-wrap">
                  {String(userCycleStats.onboardingRequirementsMessage).trim()}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="grid md:grid-cols-3 gap-3">
            <select
              value={jobMatchStatus}
              onChange={(e) => setJobMatchStatus(e.target.value)}
              className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
            >
              <option value="all">All Match Status</option>
              <option value="matched">Matched</option>
              <option value="shared">Shared</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="archived">Archived</option>
            </select>
            <select
              value={applicationStatus}
              onChange={(e) => setApplicationStatus(e.target.value)}
              className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
            >
              <option value="all">All Application Status</option>
              <option value="pending_submission">Pending Submission</option>
              <option value="submitted">Submitted</option>
              <option value="interview">Interview</option>
              <option value="offer">Offer</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={updateType}
              onChange={(e) => setUpdateType(e.target.value)}
              className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
            >
              <option value="all">All Update Types</option>
              <option value="admin_update">Admin Updates</option>
              <option value="resume_update">Resume Updates</option>
            </select>
          </div>
        </div>

        {isUserFocused ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-xs text-gray-300">
                Current Cycle:{" "}
                <span className="text-white font-medium">
                  {userCycleStats?.planName || "No active cycle"}{" "}
                  {userCycleStats?.cycleKey ? `(${userCycleStats.cycleKey})` : ""}
                </span>
                {" • "}
                <span className="capitalize">{statusLabel(userCycleStats?.status || "pending_start")}</span>
              </p>
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {(Array.isArray(userCycleStats?.usage) ? userCycleStats.usage : []).map((item) => {
                const used = Number(item?.used || 0)
                const limit = Number(item?.limit || 0)
                const progress = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
                return (
                  <div key={item.key} className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                    <p className="text-xs text-gray-400">{item.label || item.key}</p>
                    <p className="text-2xl font-bold text-white">
                      {used}
                      <span className="text-base text-gray-400">/{limit}</span>
                    </p>
                    <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              {(Array.isArray(userCycleStats?.usage) ? userCycleStats.usage : []).length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3 sm:col-span-2 xl:col-span-4">
                  <p className="text-sm text-gray-300">No usage limits found in this user’s current service cycle.</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
              <p className="text-xs text-gray-400">Users With Services</p>
              <p className="text-2xl font-bold text-white">{Number(overview?.usersWithService || 0)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
              <p className="text-xs text-gray-400">Current Job Matches</p>
              <p className="text-2xl font-bold text-white">{Number(overview?.currentJobMatches || 0)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
              <p className="text-xs text-gray-400">Current Applications</p>
              <p className="text-2xl font-bold text-white">{Number(overview?.currentApplications || 0)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
              <p className="text-xs text-gray-400">Current Resume Updates</p>
              <p className="text-2xl font-bold text-white">{Number(overview?.currentResumeUpdates || 0)}</p>
            </div>
          </div>
        )}

        <Tabs value={selectedServicesTab} onValueChange={setSelectedServicesTab} className="w-full">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-white/10 via-white/5 to-white/10 p-2 backdrop-blur-sm">
          <TabsList className="w-full h-auto justify-start gap-2 overflow-x-auto bg-transparent p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-x-3">
            <TabsTrigger
              value="jobMatches"
              className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-gray-200 transition-all hover:bg-white/10 hover:text-white data-[state=active]:border-violet-300/35 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-violet-900/30 focus-visible:ring-2 focus-visible:ring-violet-300/60 my-2"
            >
              Job Matches ({jobMatches.length})
            </TabsTrigger>
            <TabsTrigger
              value="applications"
              className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-gray-200 transition-all hover:bg-white/10 hover:text-white data-[state=active]:border-violet-300/35 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-violet-900/30 focus-visible:ring-2 focus-visible:ring-violet-300/60 my-2"
            >
              Applications ({applications.length})
            </TabsTrigger>
            <TabsTrigger
              value="adminUpdates"
              className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-gray-200 transition-all hover:bg-white/10 hover:text-white data-[state=active]:border-violet-300/35 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-violet-900/30 focus-visible:ring-2 focus-visible:ring-violet-300/60 my-2"
            >
              Admin Updates ({adminUpdatesList.length})
            </TabsTrigger>
            <TabsTrigger
              value="resumeUpdates"
              className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-gray-200 transition-all hover:bg-white/10 hover:text-white data-[state=active]:border-violet-300/35 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-violet-900/30 focus-visible:ring-2 focus-visible:ring-violet-300/60 my-2"
            >
              Resume Updates ({resumeUpdatesList.length})
            </TabsTrigger>
          </TabsList>
          </div>

          <TabsContent value="jobMatches" className="mt-4 space-y-4">
            <div className="grid xl:grid-cols-2 gap-4">
              <section className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <h3 className="text-lg font-semibold text-white">Create / Assign Job Match</h3>
                {isUserFocused ? (
                  <>
                    <div className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
                      Target user: {selectedUserOption?.name || "Selected User"} ({selectedUserOption?.email || selectedUserId})
                    </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    value={jobForm.roleTitle}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, roleTitle: e.target.value }))}
                    placeholder="Role Title *"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.companyName}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, companyName: e.target.value }))}
                    placeholder="Company Name *"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.externalJobId}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, externalJobId: e.target.value }))}
                    placeholder="External Job ID (Optional)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.location}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="Location"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />

                  {/* Toggles Row */}
                  <div className="sm:col-span-2 flex items-center gap-4 px-2 py-1 rounded-lg border border-white/10 bg-gray-900/20">
                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={jobForm.isRemote}
                        onChange={(e) => setJobForm((prev) => ({ ...prev, isRemote: e.target.checked }))}
                        className="rounded border-white/20 bg-gray-800 text-violet-500 focus:ring-violet-400/60"
                      />
                      Remote
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={jobForm.isHybrid}
                        onChange={(e) => setJobForm((prev) => ({ ...prev, isHybrid: e.target.checked }))}
                        className="rounded border-white/20 bg-gray-800 text-violet-500 focus:ring-violet-400/60"
                      />
                      Hybrid
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={jobForm.easyApply}
                        onChange={(e) => setJobForm((prev) => ({ ...prev, easyApply: e.target.checked }))}
                        className="rounded border-white/20 bg-gray-800 text-violet-500 focus:ring-violet-400/60"
                      />
                      Easy Apply
                    </label>
                  </div>

                  <input
                    value={jobForm.source}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, source: e.target.value }))}
                    placeholder="Source URL / Platform"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.seniority}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, seniority: e.target.value }))}
                    placeholder="Seniority (e.g., Mid-level)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.jobType}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, jobType: e.target.value }))}
                    placeholder="Job Type (e.g., Full-time)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.workMode}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, workMode: e.target.value }))}
                    placeholder="Work Mode (e.g., On-site)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <select
                    value={jobForm.matchStatus}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, matchStatus: e.target.value }))}
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  >
                    <option value="shared">Shared</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="archived">Archived</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={jobForm.fitScore}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, fitScore: e.target.value }))}
                    placeholder="Fit Score (0-100)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />

                  {/* Salary Block */}
                  <input
                    value={jobForm.salaryCurrency}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, salaryCurrency: e.target.value }))}
                    placeholder="Currency (e.g., USD)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={jobForm.salaryRange}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, salaryRange: e.target.value }))}
                    placeholder="Salary Range Text"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    type="number"
                    value={jobForm.minAnnualSalaryUsd}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, minAnnualSalaryUsd: e.target.value }))}
                    placeholder="Min Salary (USD)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    type="number"
                    value={jobForm.maxAnnualSalaryUsd}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, maxAnnualSalaryUsd: e.target.value }))}
                    placeholder="Max Salary (USD)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    type="datetime-local"
                    value={jobForm.postedAt}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, postedAt: e.target.value }))}
                    className="h-10 sm:col-span-2 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                </div>

                {/* Description Textarea */}
                <textarea
                  rows={3}
                  value={jobForm.description}
                  onChange={(e) => setJobForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Full Job Description (optional)"
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <textarea
                  rows={2}
                  value={jobForm.notes}
                  onChange={(e) => setJobForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Notes"
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <textarea
                  rows={2}
                  value={jobForm.timelineText}
                  onChange={(e) => setJobForm((prev) => ({ ...prev, timelineText: e.target.value }))}
                  placeholder="Timeline entry text (optional)"
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <textarea
                  rows={2}
                  value={jobForm.links}
                  onChange={(e) => setJobForm((prev) => ({ ...prev, links: e.target.value }))}
                  placeholder={"Links (one per line): Label|https://... or https://..."}
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <Button
                  onClick={handleCreateJobMatch}
                  disabled={isActionLoading}
                  className="bg-violet-500 hover:bg-violet-600 text-white"
                >
                  {isActionLoading ? "Saving..." : "Create Job Match"}
                </Button>
                  </>
                ) : (
                  <div className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-3">
                    <p className="text-sm text-gray-200">Select a user first to create job matches.</p>
                    <Button
                      onClick={() => navigateToUsersList?.()}
                      className="bg-violet-500 hover:bg-violet-600 text-white"
                    >
                      Go to User Management
                    </Button>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="text-lg font-semibold text-white">Latest Job Matches</h3>
                <div className="mt-3 space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {jobMatches.map((item) => (
                    <article
                      key={`${item.user?._id}-${item.id}-${item.cycleKey}`}
                      className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-white">
                          {item.roleTitle} - {item.companyName}
                        </p>
                        <span className={`text-[11px] px-2 py-1 rounded-full border ${statusBadgeClasses(item.matchStatus)}`}>
                          {statusLabel(item.matchStatus)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-300">
                        {item.user?.name} ({item.user?.email})
                      </p>
                      <p className="text-[11px] text-gray-400">
                        Candidate: {statusLabel(item.candidateDecision)} | Cycle {item.cycleKey || "current"} (
                        {item.cycleType})
                      </p>
                      {!isUserFocused ? (
                        <button
                          type="button"
                          onClick={() => navigateToUserServices?.(item.user?._id)}
                          className="text-xs text-violet-200 hover:text-violet-100 underline underline-offset-4"
                        >
                          Select this user
                        </button>
                      ) : null}
                    </article>
                  ))}
                  {jobMatches.length === 0 ? <p className="text-sm text-gray-400">No job matches found.</p> : null}
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="applications" className="mt-4 space-y-4">
            <div className="grid xl:grid-cols-2 gap-4">
              <section className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-white">Application Management</h3>
                  {isUserFocused ? (
                    <div className="inline-flex rounded-lg border border-white/10 bg-white/5 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setApplicationMode("create")
                          setSelectedApplicationId("")
                          setApplicationForm(createEmptyApplicationForm())
                        }}
                        className={`px-3 py-1.5 text-xs rounded-md transition ${
                          applicationMode === "create"
                            ? "bg-violet-500 text-white"
                            : "text-gray-300 hover:text-white"
                        }`}
                      >
                        Create
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplicationMode("update")}
                        className={`px-3 py-1.5 text-xs rounded-md transition ${
                          applicationMode === "update"
                            ? "bg-violet-500 text-white"
                            : "text-gray-300 hover:text-white"
                        }`}
                      >
                        Update
                      </button>
                    </div>
                  ) : null}
                </div>
                {isUserFocused ? (
                  <>
                    <div className="h-10 rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 text-sm text-emerald-100 flex items-center">
                      User: {selectedUserOption?.name || "Selected User"}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    value={applicationForm.roleTitle}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, roleTitle: e.target.value }))}
                    placeholder="Role Title"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.companyName}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, companyName: e.target.value }))}
                    placeholder="Company Name"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.location}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="Location"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.source}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, source: e.target.value }))}
                    placeholder="Source"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.jobType}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, jobType: e.target.value }))}
                    placeholder="Job Type"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.workMode}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, workMode: e.target.value }))}
                    placeholder="Work Mode"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  {applicationMode === "update" ? (
                    <select
                      value={selectedApplicationId}
                      onChange={(event) => setSelectedApplicationId(event.target.value)}
                      className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                    >
                      <option value="">Select Application *</option>
                      {applicationsForSelectedUser.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.roleTitle || "Role"} @ {item.companyName || "Company"} (
                          {statusLabel(item.applicationStatus)})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="h-10 rounded-lg border border-white/10 bg-gray-900/30 px-3 text-sm text-gray-300 flex items-center">
                      Creating from scratch for this user
                    </div>
                  )}
                  <select
                    value={applicationForm.applicationStatus}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, applicationStatus: e.target.value }))}
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  >
                    <option value="pending_submission">Pending Submission</option>
                    <option value="submitted">Submitted</option>
                    <option value="interview">Interview</option>
                    <option value="offer">Offer</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <input
                    type="datetime-local"
                    value={applicationForm.submittedAt}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, submittedAt: e.target.value }))}
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.submittedBy}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, submittedBy: e.target.value }))}
                    placeholder="Submitted By"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={applicationForm.resumeVersion}
                    onChange={(e) => setApplicationForm((prev) => ({ ...prev, resumeVersion: e.target.value }))}
                    placeholder="Resume Version"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                    </div>
                    <textarea
                  rows={2}
                  value={applicationForm.notes}
                  onChange={(e) => setApplicationForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Notes"
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                {applicationMode === "update" && applicationForm.candidateConsentNote ? (
                  <div className="rounded-lg border border-emerald-300/20 bg-emerald-500/10 px-3 py-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-emerald-200">Candidate Consent Message</p>
                    <p className="mt-2 text-sm text-emerald-50 whitespace-pre-wrap">{applicationForm.candidateConsentNote}</p>
                  </div>
                ) : null}
                <textarea
                  rows={2}
                  value={applicationForm.timelineNote}
                  onChange={(e) => setApplicationForm((prev) => ({ ...prev, timelineNote: e.target.value }))}
                  placeholder="Timeline note"
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <textarea
                  rows={2}
                  value={applicationForm.links}
                  onChange={(e) => setApplicationForm((prev) => ({ ...prev, links: e.target.value }))}
                  placeholder={"Links (one per line): Label|https://... or https://..."}
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <textarea
                  rows={2}
                  value={applicationForm.evidenceLinks}
                  onChange={(e) => setApplicationForm((prev) => ({ ...prev, evidenceLinks: e.target.value }))}
                  placeholder={"Evidence links (one per line): Label|https://... or https://..."}
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <Button
                  onClick={applicationMode === "create" ? handleCreateApplication : handleUpdateApplication}
                  disabled={isActionLoading}
                  className={applicationMode === "create" ? "bg-violet-500 hover:bg-violet-600 text-white" : "bg-emerald-500 hover:bg-emerald-600 text-white"}
                >
                  {isActionLoading ? "Saving..." : applicationMode === "create" ? "Create Application" : "Update Application"}
                </Button>
                  </>
                ) : (
                  <div className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-3">
                    <p className="text-sm text-gray-200">Select a user first to update applications.</p>
                    <Button
                      onClick={() => navigateToUsersList?.()}
                      className="bg-violet-500 hover:bg-violet-600 text-white"
                    >
                      Go to User Management
                    </Button>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="text-lg font-semibold text-white">Latest Applications</h3>
                <div className="mt-3 space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {applications.map((item) => (
                    <article
                      key={`${item.user?._id}-${item.id}-${item.cycleKey}`}
                      className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-white">
                          {item.roleTitle} - {item.companyName}
                        </p>
                        <span
                          className={`text-[11px] px-2 py-1 rounded-full border ${statusBadgeClasses(item.applicationStatus)}`}
                        >
                          {statusLabel(item.applicationStatus)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-300">
                        {item.user?.name} ({item.user?.email})
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Updated {formatDateTime(item.updatedAt || item.submittedAt)}
                      </p>
                      <Button
                        onClick={() => {
                          if (isUserFocused) {
                             setApplicationMode("update")
                            setSelectedApplicationId(item.id || "")
                            hydrateApplicationForm(item)
                            return
                          }
                          navigateToUserServices?.(item.user?._id)
                        }}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                      >
                        {isUserFocused ? "Edit This Application" : "Select this user"}
                      </Button>
                    </article>
                  ))}
                  {applications.length === 0 ? <p className="text-sm text-gray-400">No applications found.</p> : null}
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="adminUpdates" className="mt-4 space-y-4">
            <div className="grid xl:grid-cols-2 gap-4">
              <section className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <h3 className="text-lg font-semibold text-white">Post Manual Admin Update</h3>
                {isUserFocused ? (
                  <>
                    <div className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
                      Target user: {selectedUserOption?.name || "Selected User"} ({selectedUserOption?.email || selectedUserId})
                    </div>
                <textarea
                  rows={3}
                  value={adminUpdateForm.text}
                  onChange={(e) => setAdminUpdateForm((prev) => ({ ...prev, text: e.target.value }))}
                  placeholder="Update message"
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <textarea
                  rows={2}
                  value={adminUpdateForm.links}
                  onChange={(e) => setAdminUpdateForm((prev) => ({ ...prev, links: e.target.value }))}
                  placeholder={"Links (one per line): Label|https://... or https://..."}
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <Button
                  onClick={handlePostAdminUpdate}
                  disabled={isActionLoading}
                  className="bg-sky-500 hover:bg-sky-600 text-white"
                >
                  {isActionLoading ? "Saving..." : "Post Admin Update"}
                </Button>
                  </>
                ) : (
                  <div className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-3">
                    <p className="text-sm text-gray-200">Select a user first to post admin updates.</p>
                    <Button
                      onClick={() => navigateToUsersList?.()}
                      className="bg-violet-500 hover:bg-violet-600 text-white"
                    >
                      Go to User Management
                    </Button>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="text-lg font-semibold text-white">Recent Admin Updates</h3>
                <div className="mt-3 space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {adminUpdatesList.map((item) => (
                    <article key={item.id} className="rounded-lg border border-white/10 bg-gray-900/35 p-3">
                      <p className="text-sm text-white">
                        {item.user?.name} ({item.user?.email})
                      </p>
                      <p className="text-xs text-gray-300 mt-1">{item.text || "No details"}</p>
                      <p className="text-[11px] text-gray-500 mt-1">{formatDateTime(item.date)}</p>
                    </article>
                  ))}
                  {adminUpdatesList.length === 0 ? (
                    <p className="text-sm text-gray-400">No admin updates found.</p>
                  ) : null}
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="resumeUpdates" className="mt-4 space-y-4">
            <div className="grid xl:grid-cols-2 gap-4">
              <section className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <h3 className="text-lg font-semibold text-white">Post Resume Update</h3>
                {isUserFocused ? (
                  <>
                    <div className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
                      Target user: {selectedUserOption?.name || "Selected User"} ({selectedUserOption?.email || selectedUserId})
                    </div>
                <input
                  value={resumeUpdateForm.action}
                  onChange={(e) => setResumeUpdateForm((prev) => ({ ...prev, action: e.target.value }))}
                  placeholder="Action * (Resume tailored for product roles...)"
                  className="h-10 w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    value={resumeUpdateForm.by}
                    onChange={(e) => setResumeUpdateForm((prev) => ({ ...prev, by: e.target.value }))}
                    placeholder="Updated by"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={resumeUpdateForm.resumeMimeType}
                    onChange={(e) => setResumeUpdateForm((prev) => ({ ...prev, resumeMimeType: e.target.value }))}
                    placeholder="MIME type"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={resumeUpdateForm.resumeFileName}
                    onChange={(e) => setResumeUpdateForm((prev) => ({ ...prev, resumeFileName: e.target.value }))}
                    placeholder="Resume file name"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                  <input
                    value={resumeUpdateForm.resumeUrl}
                    onChange={(e) => setResumeUpdateForm((prev) => ({ ...prev, resumeUrl: e.target.value }))}
                    placeholder="Resume URL (optional)"
                    className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  />
                </div>
                <textarea
                  rows={2}
                  value={resumeUpdateForm.links}
                  onChange={(e) => setResumeUpdateForm((prev) => ({ ...prev, links: e.target.value }))}
                  placeholder={"Extra links (one per line): Label|https://... or https://..."}
                  className="w-full rounded-lg border border-white/20 bg-gray-900/40 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <Button
                  onClick={handlePostResumeUpdate}
                  disabled={isActionLoading}
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                >
                  {isActionLoading ? "Saving..." : "Post Resume Update"}
                </Button>
                  </>
                ) : (
                  <div className="rounded-lg border border-white/10 bg-gray-900/35 p-3 space-y-3">
                    <p className="text-sm text-gray-200">Select a user first to post resume updates.</p>
                    <Button
                      onClick={() => navigateToUsersList?.()}
                      className="bg-violet-500 hover:bg-violet-600 text-white"
                    >
                      Go to User Management
                    </Button>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="text-lg font-semibold text-white">Recent Resume Updates</h3>
                <div className="mt-3 space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {resumeUpdatesList.map((item) => (
                    <article key={item.id} className="rounded-lg border border-white/10 bg-gray-900/35 p-3">
                      <p className="text-sm text-white">
                        {item.user?.name} ({item.user?.email})
                      </p>
                      <p className="text-xs text-gray-300 mt-1">{item.text || "No details"}</p>
                      {item.resumeUrl ? (
                        <a
                          href={item.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center text-xs text-violet-200 hover:text-violet-100 underline underline-offset-4"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          {item.resumeFileName || "Open resume"}
                        </a>
                      ) : null}
                      <p className="text-[11px] text-gray-500 mt-1">{formatDateTime(item.date)}</p>
                    </article>
                  ))}
                  {resumeUpdatesList.length === 0 ? (
                    <p className="text-sm text-gray-400">No resume updates found.</p>
                  ) : null}
                </div>
              </section>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </TabsContent>
  )
}
