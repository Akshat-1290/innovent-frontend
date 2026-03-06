import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { RefreshCcw, User, Mail, Download, ArrowLeft, ExternalLink, Clock3 } from "lucide-react"
import { toast } from "react-hot-toast"

const formatDate = (value) => {
  if (!value) return "Not available"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(parsed)
}

const formatDateTime = (value) => {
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

const formatDateRange = (start, end, { emptyLabel = "Not available", singleLabel = "Not available" } = {}) => {
  const hasStart = Boolean(start)
  const hasEnd = Boolean(end)
  if (!hasStart && !hasEnd) return emptyLabel
  if (!hasStart || !hasEnd) return singleLabel
  return `${formatDate(start)} - ${formatDate(end)}`
}

const statusLabel = (status) => String(status || "inactive").replaceAll("_", " ")
const cycleLabel = (cycleType) =>
  String(cycleType || "").toLowerCase() === "trial" ? "Trial Cycle" : "Regular Cycle"

export default function AdminUsersSection({
  users,
  usersPagination,
  isFetchingUsers,
  fetchAdminUsers,
  selectedUserId,
  selectedUserView,
  navigateToUserProfile,
  navigateToUserSubscriptions,
  navigateToUserTimeline,
  navigateToUserServices,
  navigateToUsersList,
}) {
  const [isLoadingProfile, setIsLoadingProfile] = useState(false)
  const [isLoadingSubscriptions, setIsLoadingSubscriptions] = useState(false)
  const [userProfileData, setUserProfileData] = useState(null)
  const [userSubscriptionData, setUserSubscriptionData] = useState(null)
  const [isDownloadingResume, setIsDownloadingResume] = useState(false)
  const [isDownloadingPhoto, setIsDownloadingPhoto] = useState(false)
  const [activeExportType, setActiveExportType] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [subscriptionStatusFilter, setSubscriptionStatusFilter] = useState("all")
  const [planFilter, setPlanFilter] = useState("all")
  const [serviceStatusFilter, setServiceStatusFilter] = useState("all")
  const [roleFilter, setRoleFilter] = useState("all")
  const [reviewFilter, setReviewFilter] = useState("all")
  const [accountStatusFilter, setAccountStatusFilter] = useState("all")
  const [isSyncingSubscription, setIsSyncingSubscription] = useState(false)
  const [isUpdatingReview, setIsUpdatingReview] = useState(false)
  const [isUpdatingAccountStatus, setIsUpdatingAccountStatus] = useState(false)
  const [suspensionReason, setSuspensionReason] = useState("")
  const [reviewNote, setReviewNote] = useState("")
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false)
  const [timelineItems, setTimelineItems] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [sortBy, setSortBy] = useState("createdAt")
  const [sortDir, setSortDir] = useState("desc")

  const availablePlanOptions = useMemo(() => {
    const set = new Set()
    ;(Array.isArray(users) ? users : []).forEach((user) => {
      const planName = String(user?.subscription?.planName || "").trim()
      if (planName) set.add(planName)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [users])

  const filteredUsers = Array.isArray(users) ? users : []

  useEffect(() => {
    if (selectedUserId) return
    const timeoutId = setTimeout(() => {
      fetchAdminUsers({
        page: currentPage,
        limit: rowsPerPage,
        search: searchQuery.trim(),
        subscriptionStatus: subscriptionStatusFilter,
        planName: planFilter,
        serviceStatus: serviceStatusFilter,
        role: roleFilter,
        review: reviewFilter,
        accountStatus: accountStatusFilter,
        sortBy,
        sortDir,
      })
    }, 250)

    return () => clearTimeout(timeoutId)
  }, [
    selectedUserId,
    currentPage,
    rowsPerPage,
    searchQuery,
    subscriptionStatusFilter,
    planFilter,
    serviceStatusFilter,
    roleFilter,
    reviewFilter,
    accountStatusFilter,
    sortBy,
    sortDir,
    fetchAdminUsers,
  ])

  useEffect(() => {
    if (!selectedUserId || selectedUserView !== "profile") return
    let disposed = false
    setUserProfileData(null)

    const loadProfile = async () => {
      try {
        setIsLoadingProfile(true)
        const { response, data } = await apiClient.get(`/api/admin/users/${selectedUserId}/profile`, { auth: true })
        if (!response.ok || !data?.success) {
          throw new Error(data?.message || "Unable to load user profile")
        }
        if (disposed) return
        setUserProfileData(data)
        setSuspensionReason(String(data?.user?.accountStatus?.reason || ""))
      } catch (error) {
        if (disposed) return
        console.error("Admin load user profile error:", error)
        toast.error(error.message || "Unable to load user profile")
      } finally {
        if (!disposed) setIsLoadingProfile(false)
      }
    }

    loadProfile()
    return () => {
      disposed = true
    }
  }, [selectedUserId, selectedUserView])

  useEffect(() => {
    if (!selectedUserId || selectedUserView !== "subscriptions") return
    let disposed = false
    setUserSubscriptionData(null)

    const loadSubscriptions = async () => {
      try {
        setIsLoadingSubscriptions(true)
        const { response, data } = await apiClient.get(`/api/admin/users/${selectedUserId}/subscription-details`, {
          auth: true,
        })
        if (!response.ok || !data?.success) {
          throw new Error(data?.message || "Unable to load user subscriptions")
        }
        if (disposed) return
        setUserSubscriptionData(data)
        setReviewNote(String(data?.currentSubscription?.adminReview?.note || ""))
      } catch (error) {
        if (disposed) return
        console.error("Admin load user subscription error:", error)
        toast.error(error.message || "Unable to load user subscriptions")
      } finally {
        if (!disposed) setIsLoadingSubscriptions(false)
      }
    }

    loadSubscriptions()
    return () => {
      disposed = true
    }
  }, [selectedUserId, selectedUserView])

  useEffect(() => {
    if (!selectedUserId || selectedUserView !== "timeline") return
    let disposed = false
    setTimelineItems([])

    const loadTimeline = async () => {
      try {
        setIsLoadingTimeline(true)
        const { response, data } = await apiClient.get(`/api/admin/users/${selectedUserId}/timeline`, {
          auth: true,
        })
        if (!response.ok || !data?.success) {
          throw new Error(data?.message || "Unable to load user timeline")
        }
        if (disposed) return
        setTimelineItems(Array.isArray(data.items) ? data.items : [])
      } catch (error) {
        if (disposed) return
        console.error("Admin load user timeline error:", error)
        toast.error(error.message || "Unable to load user timeline")
      } finally {
        if (!disposed) setIsLoadingTimeline(false)
      }
    }

    loadTimeline()
    return () => {
      disposed = true
    }
  }, [selectedUserId, selectedUserView])

  useEffect(() => {
    if (selectedUserId) return
    const serverPage = Number(usersPagination?.page || 1)
    if (serverPage !== currentPage) {
      setCurrentPage(serverPage)
    }
  }, [usersPagination?.page, selectedUserId, currentPage])

  const handleDownloadResume = async () => {
    if (!selectedUserId) return
    try {
      setIsDownloadingResume(true)
      const { response, data } = await apiClient.get(`/api/admin/users/${selectedUserId}/resume/download`, {
        auth: true,
        parseAs: "blob",
      })
      if (!response.ok) throw new Error("Unable to download resume")
      const objectUrl = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = userProfileData?.profile?.resumeFileName || "resume"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
    } catch (error) {
      console.error("Admin resume download error:", error)
      toast.error(error.message || "Unable to download resume")
    } finally {
      setIsDownloadingResume(false)
    }
  }

  const handleDownloadPhoto = async () => {
    if (!selectedUserId) return
    try {
      setIsDownloadingPhoto(true)
      const { response, data } = await apiClient.get(`/api/admin/users/${selectedUserId}/photo/download`, {
        auth: true,
        parseAs: "blob",
      })
      if (!response.ok) throw new Error("Unable to download photo")
      const objectUrl = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = "profile-photo"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
    } catch (error) {
      console.error("Admin photo download error:", error)
      toast.error(error.message || "Unable to download photo")
    } finally {
      setIsDownloadingPhoto(false)
    }
  }

  const handleSyncSubscriptionNow = async () => {
    if (!selectedUserId) return
    try {
      setIsSyncingSubscription(true)
      const { response, data } = await apiClient.post(`/api/admin/users/${selectedUserId}/subscription/sync`, {}, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to sync subscription")
      }
      setUserSubscriptionData((prev) =>
        prev
          ? {
              ...prev,
              currentSubscription: data.subscription || prev.currentSubscription,
            }
          : prev
      )
      toast.success("Subscription synced")
    } catch (error) {
      console.error("Admin sync subscription error:", error)
      toast.error(error.message || "Unable to sync subscription")
    } finally {
      setIsSyncingSubscription(false)
    }
  }

  const handleToggleReview = async (marked) => {
    if (!selectedUserId) return
    try {
      setIsUpdatingReview(true)
      const payload = { marked, note: reviewNote }
      const { response, data } = await apiClient.patch(
        `/api/admin/users/${selectedUserId}/subscription/review`,
        payload,
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to update review state")
      }
      setUserSubscriptionData((prev) =>
        prev
          ? {
              ...prev,
              currentSubscription: data.subscription || prev.currentSubscription,
            }
          : prev
      )
      toast.success(marked ? "Marked for review" : "Review mark removed")
    } catch (error) {
      console.error("Admin subscription review error:", error)
      toast.error(error.message || "Unable to update review state")
    } finally {
      setIsUpdatingReview(false)
    }
  }

  const handleUpdateAccountStatus = async (nextStatus) => {
    if (!selectedUserId) return
    try {
      setIsUpdatingAccountStatus(true)
      const payload = {
        status: nextStatus,
        reason: suspensionReason,
      }
      const { response, data } = await apiClient.patch(
        `/api/admin/users/${selectedUserId}/account-status`,
        payload,
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to update account status")
      }
      setUserProfileData((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                accountStatus: data.accountStatus || prev.user?.accountStatus,
              },
            }
          : prev
      )
      await fetchAdminUsers()
      toast.success(nextStatus === "suspended" ? "User suspended" : "User reactivated")
    } catch (error) {
      console.error("Admin update account status error:", error)
      toast.error(error.message || "Unable to update account status")
    } finally {
      setIsUpdatingAccountStatus(false)
    }
  }

  const clearFilters = () => {
    setSearchQuery("")
    setSubscriptionStatusFilter("all")
    setPlanFilter("all")
    setServiceStatusFilter("all")
    setRoleFilter("all")
    setReviewFilter("all")
    setAccountStatusFilter("all")
    setSortBy("createdAt")
    setSortDir("desc")
    setCurrentPage(1)
  }

  const handleExportUsers = async ({ onlyFiltered }) => {
    try {
      setActiveExportType(onlyFiltered ? "filtered" : "all")
      const query = new URLSearchParams()
      if (onlyFiltered) {
        query.set("onlyFiltered", "true")
        query.set("search", searchQuery)
        query.set("subscriptionStatus", subscriptionStatusFilter)
        query.set("planName", planFilter)
        query.set("serviceStatus", serviceStatusFilter)
        query.set("role", roleFilter)
        query.set("review", reviewFilter)
        query.set("accountStatus", accountStatusFilter)
      }
      const queryString = query.toString()
      const endpoint = queryString ? `/api/admin/users/export?${queryString}` : "/api/admin/users/export"
      const { response, data } = await apiClient.get(endpoint, {
        auth: true,
        parseAs: "blob",
      })
      if (!response.ok) {
        throw new Error("Unable to export users")
      }

      const disposition = response.headers.get("content-disposition") || ""
      const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i)
      const now = new Date()
      const timestamp = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(
        now.getUTCDate()
      ).padStart(2, "0")}_${String(now.getUTCHours()).padStart(2, "0")}${String(now.getUTCMinutes()).padStart(
        2,
        "0"
      )}`
      const expectedPrefix = onlyFiltered ? "admin-users-filtered-export" : "admin-users-export"
      const fallbackFileName = `${expectedPrefix}-${timestamp}.csv`
      const rawFileName = fileNameMatch?.[1] || ""
      const fileName = rawFileName.startsWith(expectedPrefix) ? rawFileName : fallbackFileName

      const objectUrl = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
      toast.success(onlyFiltered ? "Filtered user export downloaded" : "All users export downloaded")
    } catch (error) {
      console.error("Admin users export error:", error)
      toast.error(error.message || "Unable to export users")
    } finally {
      setActiveExportType("")
    }
  }

  return (
    <TabsContent value="users">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">User Management</h2>
            <p className="text-sm text-gray-300 mt-1">Review user profile, subscription, and service delivery status.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedUserId ? (
              <Button
                onClick={navigateToUsersList}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Users
              </Button>
            ) : null}
            <Button
              onClick={() =>
                fetchAdminUsers({
                  page: currentPage,
                  limit: rowsPerPage,
                  search: searchQuery.trim(),
                  subscriptionStatus: subscriptionStatusFilter,
                  planName: planFilter,
                  serviceStatus: serviceStatusFilter,
                  role: roleFilter,
                  review: reviewFilter,
                  accountStatus: accountStatusFilter,
                  sortBy,
                  sortDir,
                })
              }
              disabled={isFetchingUsers}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
            >
              <RefreshCcw className={`w-4 h-4 mr-2 ${isFetchingUsers ? "animate-spin" : ""}`} />
              {isFetchingUsers ? "Refreshing..." : "Refresh Users"}
            </Button>
            {!selectedUserId ? (
              <>
                <Button
                  onClick={() => handleExportUsers({ onlyFiltered: false })}
                  disabled={Boolean(activeExportType)}
                  className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
                >
                  <Download className={`w-4 h-4 mr-2 ${activeExportType === "all" ? "animate-pulse" : ""}`} />
                  {activeExportType === "all" ? "Exporting..." : "Export All Users"}
                </Button>
                <Button
                  onClick={() => handleExportUsers({ onlyFiltered: true })}
                  disabled={Boolean(activeExportType)}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                >
                  <Download className={`w-4 h-4 mr-2 ${activeExportType === "filtered" ? "animate-pulse" : ""}`} />
                  {activeExportType === "filtered" ? "Exporting..." : "Export Filtered Users"}
                </Button>
              </>
            ) : null}
          </div>
        </div>

        {!selectedUserId ? (
          <div className="grid gap-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search by name, email, phone, plan, status..."
                  className="w-full lg:flex-1 h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                />
                <Button
                  onClick={clearFilters}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                >
                  Clear Filters
                </Button>
              </div>
              <div className="grid md:grid-cols-2 xl:grid-cols-6 gap-3">
                <select
                  value={subscriptionStatusFilter}
                  onChange={(event) => {
                    setSubscriptionStatusFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                >
                  <option value="all">All Subscription Status</option>
                  <option value="active">Active</option>
                  <option value="trialing">Trialing</option>
                  <option value="past_due">Past Due</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="paused">Paused</option>
                  <option value="canceled">Canceled</option>
                  <option value="incomplete">Incomplete</option>
                  <option value="incomplete_expired">Incomplete Expired</option>
                  <option value="inactive">Inactive</option>
                </select>
                <select
                  value={planFilter}
                  onChange={(event) => {
                    setPlanFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                >
                  <option value="all">All Plans</option>
                  {availablePlanOptions.map((planName) => (
                    <option key={planName} value={planName}>
                      {planName}
                    </option>
                  ))}
                </select>
                <select
                  value={serviceStatusFilter}
                  onChange={(event) => {
                    setServiceStatusFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                >
                  <option value="all">All Service Status</option>
                  <option value="active">Active</option>
                  <option value="pending_start">Pending Start</option>
                  <option value="paused">Paused</option>
                  <option value="inactive">Inactive</option>
                </select>
                <select
                  value={roleFilter}
                  onChange={(event) => {
                    setRoleFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                >
                  <option value="all">All Roles</option>
                  <option value="user">Users</option>
                  <option value="admin">Admins</option>
                </select>
                <select
                  value={reviewFilter}
                  onChange={(event) => {
                    setReviewFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                >
                  <option value="all">All Review States</option>
                  <option value="marked">Marked for Review</option>
                  <option value="unmarked">Not Marked</option>
                </select>
                <select
                  value={accountStatusFilter}
                  onChange={(event) => {
                    setAccountStatusFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-10 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                >
                  <option value="all">All Account States</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <p className="text-xs text-gray-400">
                Showing {filteredUsers.length} of {Number(usersPagination?.total || 0)} users
              </p>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={rowsPerPage}
                    onChange={(event) => {
                      setRowsPerPage(Number(event.target.value))
                      setCurrentPage(1)
                    }}
                    className="h-9 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  >
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(event) => {
                      setSortBy(event.target.value)
                      setCurrentPage(1)
                    }}
                    className="h-9 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  >
                    <option value="createdAt">Sort: Created Date</option>
                    <option value="updatedAt">Sort: Updated Date</option>
                    <option value="name">Sort: Name</option>
                    <option value="profileCompletion">Sort: Profile Completion</option>
                    <option value="subscriptionStatus">Sort: Subscription Status</option>
                    <option value="subscriptionUpdatedAt">Sort: Subscription Updated</option>
                  </select>
                  <select
                    value={sortDir}
                    onChange={(event) => {
                      setSortDir(event.target.value)
                      setCurrentPage(1)
                    }}
                    className="h-9 rounded-lg border border-white/20 bg-gray-900/40 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                  >
                    <option value="desc">Newest / Desc</option>
                    <option value="asc">Oldest / Asc</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={!usersPagination?.hasPrevPage || isFetchingUsers}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/20 h-9 px-3"
                  >
                    Prev
                  </Button>
                  <p className="text-xs text-gray-300 min-w-[92px] text-center">
                    Page {Number(usersPagination?.page || 1)} / {Number(usersPagination?.totalPages || 1)}
                  </p>
                  <Button
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(Number(usersPagination?.totalPages || prev), prev + 1)
                      )
                    }
                    disabled={!usersPagination?.hasNextPage || isFetchingUsers}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/20 h-9 px-3"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>

            {filteredUsers.map((user) => (
              <motion.article
                key={user._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/5 backdrop-blur-sm rounded-xl p-5 border border-white/10"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-violet-300" />
                      <p className="text-white font-semibold">{user.name || "Unnamed User"}</p>
                      {user.isAdmin ? (
                        <span className="text-[11px] px-2 py-1 rounded-full border border-amber-300/35 bg-amber-500/10 text-amber-100">
                          Admin
                        </span>
                      ) : null}
                      {user?.subscription?.adminReview?.marked ? (
                        <span className="text-[11px] px-2 py-1 rounded-full border border-amber-300/35 bg-amber-500/10 text-amber-100">
                          Marked for Review
                        </span>
                      ) : null}
                      {String(user?.accountStatus?.status || "active").toLowerCase() === "suspended" ? (
                        <span className="text-[11px] px-2 py-1 rounded-full border border-red-300/35 bg-red-500/10 text-red-100">
                          Suspended
                        </span>
                      ) : null}
                      {user?.authProviders?.google ? (
                        <span className="text-[11px] px-2 py-1 rounded-full border border-violet-300/35 bg-violet-500/10 text-violet-100">
                          Google
                        </span>
                      ) : null}
                      {user?.authProviders?.linkedin ? (
                        <span className="text-[11px] px-2 py-1 rounded-full border border-sky-300/35 bg-sky-500/10 text-sky-100">
                          LinkedIn
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-gray-300 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-violet-300" />
                      {user.email}
                    </p>
                    <p className="text-xs text-gray-400">
                      Profile completion: {Number(user.profileCompletion || 0)}% | Joined: {formatDate(user.createdAt)}
                    </p>
                    <p className="text-xs text-gray-400">
                      Subscription: {user.subscription?.planName || "None"} ({statusLabel(user.subscription?.status || "inactive")})
                    </p>
                    <p className="text-xs text-gray-400">
                      Account: {String(user?.accountStatus?.status || "active")}{" "}
                      {user?.accountStatus?.reason ? `| Reason: ${user.accountStatus.reason}` : ""}
                    </p>
                    <p className="text-xs text-gray-400">
                      Services: {user.serviceSummary?.hasStarted ? "Started" : "Not started"} | Current cycle:{" "}
                      {user.serviceSummary?.currentCycleKey || "N/A"} ({cycleLabel(user.serviceSummary?.cycleType)})
                    </p>
                    <p className="text-xs text-gray-400">
                      Delivered totals - Jobs: {Number(user.serviceSummary?.totalJobsMatchedAllTime || 0)}, Applications:{" "}
                      {Number(user.serviceSummary?.totalApplicationsSubmittedAllTime || 0)}, Resume updates:{" "}
                      {Number(user.serviceSummary?.totalResumeUpdatesAllTime || 0)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => navigateToUserProfile(user._id)}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                    >
                      View Full Profile
                    </Button>
                    <Button
                      onClick={() => navigateToUserSubscriptions(user._id)}
                      className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
                    >
                      Subscription Details
                    </Button>
                    <Button
                      onClick={() => navigateToUserTimeline(user._id)}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                    >
                      View Timeline
                    </Button>
                    <Button
                      onClick={() => navigateToUserServices(user._id)}
                      className="bg-emerald-500/80 hover:bg-emerald-500 text-white"
                    >
                      Manage Services
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}

            {!isFetchingUsers && users.length === 0 ? (
              <div className="text-center py-8 text-gray-400 border border-dashed border-white/20 rounded-xl bg-white/5">
                No users found.
              </div>
            ) : null}
            {!isFetchingUsers && users.length > 0 && filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-gray-400 border border-dashed border-white/20 rounded-xl bg-white/5">
                No users matched your current search/filters.
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-wrap gap-2">
              <Button
                onClick={() => navigateToUserProfile(selectedUserId)}
                className={`border ${
                  selectedUserView === "profile"
                    ? "bg-violet-500/25 border-violet-300/35 text-white"
                    : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                }`}
              >
                Full Profile
              </Button>
              <Button
                onClick={() => navigateToUserSubscriptions(selectedUserId)}
                className={`border ${
                  selectedUserView === "subscriptions"
                    ? "bg-violet-500/25 border-violet-300/35 text-white"
                    : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                }`}
              >
                Subscription Details
              </Button>
              <Button
                onClick={() => navigateToUserTimeline(selectedUserId)}
                className={`border ${
                  selectedUserView === "timeline"
                    ? "bg-violet-500/25 border-violet-300/35 text-white"
                    : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                }`}
              >
                Activity Timeline
              </Button>
              <Button
                onClick={() => navigateToUserServices(selectedUserId)}
                className="bg-emerald-500/80 hover:bg-emerald-500 text-white"
              >
                Service Fulfillment
              </Button>
            </div>

            {selectedUserView === "profile" ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                {isLoadingProfile ? (
                  <p className="text-gray-300">Loading user profile...</p>
                ) : userProfileData ? (
                  <div className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400">Name</p>
                        <p className="text-white">{userProfileData.user?.name || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Email</p>
                        <p className="text-white">{userProfileData.user?.email || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Phone</p>
                        <p className="text-white">{userProfileData.profile?.phone || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Experience</p>
                        <p className="text-white">
                          {userProfileData.profile?.experienceYears ?? "N/A"} years
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Connected Accounts</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <span className="text-[11px] px-2 py-1 rounded-full border border-emerald-300/35 bg-emerald-500/10 text-emerald-100">
                            Password
                          </span>
                          {userProfileData?.user?.authProviders?.google ? (
                            <span className="text-[11px] px-2 py-1 rounded-full border border-violet-300/35 bg-violet-500/10 text-violet-100">
                              Google
                            </span>
                          ) : (
                            <span className="text-[11px] px-2 py-1 rounded-full border border-white/20 bg-white/5 text-gray-300">
                              Google not connected
                            </span>
                          )}
                          {userProfileData?.user?.authProviders?.linkedin ? (
                            <span className="text-[11px] px-2 py-1 rounded-full border border-sky-300/35 bg-sky-500/10 text-sky-100">
                              LinkedIn
                            </span>
                          ) : (
                            <span className="text-[11px] px-2 py-1 rounded-full border border-white/20 bg-white/5 text-gray-300">
                              LinkedIn not connected
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-gray-900/35 p-3 space-y-3">
                      <p className="text-xs text-gray-400">Account Controls</p>
                      <p className="text-sm text-gray-200">
                        Current state:{" "}
                        <span className="font-semibold text-white">
                          {String(userProfileData.user?.accountStatus?.status || "active")}
                        </span>
                      </p>
                      <textarea
                        value={suspensionReason}
                        onChange={(event) => setSuspensionReason(event.target.value)}
                        rows={2}
                        maxLength={500}
                        className="w-full rounded-lg border border-white/20 bg-gray-900/40 p-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                        placeholder="Suspension reason shown to user (required when suspending)"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={() => handleUpdateAccountStatus("suspended")}
                          disabled={isUpdatingAccountStatus}
                          className="bg-red-500/80 hover:bg-red-500 text-white"
                        >
                          {isUpdatingAccountStatus ? "Updating..." : "Suspend User"}
                        </Button>
                        <Button
                          onClick={() => handleUpdateAccountStatus("active")}
                          disabled={isUpdatingAccountStatus}
                          className="bg-emerald-500/80 hover:bg-emerald-500 text-white"
                        >
                          Reactivate User
                        </Button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">Summary</p>
                      <p className="text-white mt-1">{userProfileData.profile?.summary || "No summary provided."}</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Skills</p>
                        <div className="flex flex-wrap gap-2">
                          {(userProfileData.profile?.skills || []).map((skill) => (
                            <span
                              key={skill}
                              className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Target Roles</p>
                        <div className="flex flex-wrap gap-2">
                          {(userProfileData.profile?.targetRoles || []).map((role) => (
                            <span
                              key={role}
                              className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Preferred Locations</p>
                        <div className="flex flex-wrap gap-2">
                          {(userProfileData.profile?.preferredLocations || []).map((location) => (
                            <span
                              key={location}
                              className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200"
                            >
                              {location}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Preferred Job Types</p>
                        <div className="flex flex-wrap gap-2">
                          {(userProfileData.profile?.preferredJobTypes || []).map((jobType) => (
                            <span
                              key={jobType}
                              className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200"
                            >
                              {jobType}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-gray-900/35 p-3">
                      <p className="text-xs text-gray-400 mb-2">Custom Profile Answers</p>
                      {(userProfileData.profile?.profileQuestions || []).length === 0 ? (
                        <p className="text-sm text-gray-300">No admin-managed profile questions configured.</p>
                      ) : (
                        <div className="space-y-2">
                          {(userProfileData.profile?.profileQuestions || []).map((question) => {
                            const answer = (userProfileData.profile?.customProfileAnswers || []).find(
                              (item) => item.questionKey === question.key
                            )
                            const value = answer?.value
                            const renderedValue = Array.isArray(value)
                              ? value.join(", ")
                              : typeof value === "string"
                              ? value.trim()
                              : value ?? ""
                            return (
                              <div key={question.key} className="rounded-lg border border-white/10 bg-white/5 p-2">
                                <p className="text-xs text-gray-400">{question.label}</p>
                                <p className="text-sm text-gray-100 mt-1">
                                  {renderedValue || <span className="text-gray-400">Not answered</span>}
                                </p>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={handleDownloadPhoto}
                        disabled={isDownloadingPhoto || !userProfileData.profile?.profilePhotoUrl}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        {isDownloadingPhoto ? "Downloading..." : "Download Photo"}
                      </Button>
                      <Button
                        onClick={handleDownloadResume}
                        disabled={isDownloadingResume || !userProfileData.profile?.resumeUrl}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        {isDownloadingResume ? "Downloading..." : "Download Resume"}
                      </Button>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-gray-900/35 p-3">
                      <p className="text-xs text-gray-400">Service Snapshot</p>
                      <p className="text-sm text-gray-200 mt-1">
                        {userProfileData.serviceSummary?.hasStarted ? "Started" : "Not started"} |{" "}
                        {cycleLabel(userProfileData.serviceSummary?.cycleType)} | Current cycle:{" "}
                        {userProfileData.serviceSummary?.currentCycleKey || "N/A"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-300">No profile data available.</p>
                )}
              </div>
            ) : selectedUserView === "subscriptions" ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                {isLoadingSubscriptions ? (
                  <p className="text-gray-300">Loading subscription details...</p>
                ) : userSubscriptionData ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-white/10 bg-gray-900/35 p-4 space-y-3">
                      <p className="text-xs text-gray-400">Subscription Actions</p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={handleSyncSubscriptionNow}
                          disabled={isSyncingSubscription}
                          className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                        >
                          {isSyncingSubscription ? "Syncing..." : "Sync Now"}
                        </Button>
                        <Button
                          onClick={() => handleToggleReview(true)}
                          disabled={isUpdatingReview}
                          className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                        >
                          {isUpdatingReview ? "Updating..." : "Mark for Review"}
                        </Button>
                        <Button
                          onClick={() => handleToggleReview(false)}
                          disabled={isUpdatingReview}
                          className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                        >
                          Remove Review Mark
                        </Button>
                        {userSubscriptionData?.stripeCustomerDashboardUrl ? (
                          <a
                            href={userSubscriptionData.stripeCustomerDashboardUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/20"
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            Open Stripe Customer
                          </a>
                        ) : null}
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Internal Review Note</p>
                        <textarea
                          value={reviewNote}
                          onChange={(event) => setReviewNote(event.target.value)}
                          rows={2}
                          maxLength={500}
                          className="w-full rounded-lg border border-white/20 bg-gray-900/40 p-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60"
                          placeholder="Add note for admin review..."
                        />
                      </div>
                      {userSubscriptionData?.currentSubscription?.adminReview?.marked ? (
                        <p className="text-xs text-amber-200">
                          Marked for review on{" "}
                          {formatDateTime(userSubscriptionData.currentSubscription.adminReview.markedAt)}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400">Not currently marked for review.</p>
                      )}
                    </div>

                    <div className="rounded-xl border border-white/10 bg-gray-900/35 p-4">
                      <p className="text-xs text-gray-400">Current Subscription (App DB)</p>
                      <div className="grid md:grid-cols-2 gap-3 mt-2 text-sm">
                        <p className="text-gray-200">Plan: {userSubscriptionData.currentSubscription?.planName || "None"}</p>
                        <p className="text-gray-200">Status: {statusLabel(userSubscriptionData.currentSubscription?.status || "inactive")}</p>
                        <p className="text-gray-200">
                          Period:{" "}
                          {formatDateRange(
                            userSubscriptionData.currentSubscription?.currentPeriodStart,
                            userSubscriptionData.currentSubscription?.currentPeriodEnd,
                            { emptyLabel: "Not started yet", singleLabel: "Not fully available" }
                          )}
                        </p>
                        {(userSubscriptionData.currentSubscription?.trialStart ||
                          userSubscriptionData.currentSubscription?.trialEnd) ? (
                          <p className="text-gray-200">
                            Trial:{" "}
                            {formatDateRange(
                              userSubscriptionData.currentSubscription?.trialStart,
                              userSubscriptionData.currentSubscription?.trialEnd,
                              { emptyLabel: "Not in trial", singleLabel: "Not fully available" }
                            )}
                          </p>
                        ) : null}
                        <p className="text-gray-200">
                          Auto Renew: {userSubscriptionData.currentSubscription?.cancelAtPeriodEnd ? "Off" : "On"}
                        </p>
                        <p className="text-gray-200">
                          Last update: {formatDateTime(userSubscriptionData.currentSubscription?.updatedAt)}
                        </p>
                      </div>
                    </div>

                    {userSubscriptionData.stripeError ? (
                      <div className="rounded-xl border border-amber-300/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                        Stripe history warning: {userSubscriptionData.stripeError}
                      </div>
                    ) : null}

                    <div className="space-y-3">
                      <p className="text-sm text-white font-semibold">Stripe Subscription History</p>
                      {(userSubscriptionData.stripeSubscriptions || []).map((item) => (
                        <article key={item.id} className="rounded-xl border border-white/10 bg-gray-900/30 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm text-white">{item.id}</p>
                            <span className="text-[11px] px-2 py-1 rounded-full border border-violet-300/30 bg-violet-500/10 text-violet-100">
                              {statusLabel(item.status)}
                            </span>
                          </div>
                          <div className="grid md:grid-cols-2 gap-2 mt-2 text-xs text-gray-300">
                            <p>Created: {formatDate(item.createdAt)}</p>
                            <p>
                              Period:{" "}
                              {formatDateRange(item.currentPeriodStart, item.currentPeriodEnd, {
                                emptyLabel: "Not available",
                                singleLabel: "Not fully available",
                              })}
                            </p>
                            {(item.trialStart || item.trialEnd) ? (
                              <p>
                                Trial:{" "}
                                {formatDateRange(item.trialStart, item.trialEnd, {
                                  emptyLabel: "Not in trial",
                                  singleLabel: "Not fully available",
                                })}
                              </p>
                            ) : null}
                            <p>Cancel at period end: {item.cancelAtPeriodEnd ? "Yes" : "No"}</p>
                          </div>
                        </article>
                      ))}
                      {(userSubscriptionData.stripeSubscriptions || []).length === 0 ? (
                        <p className="text-sm text-gray-400">No Stripe subscription history found.</p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-300">No subscription details available.</p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                {isLoadingTimeline ? (
                  <p className="text-gray-300">Loading user timeline...</p>
                ) : (
                  <div className="space-y-3">
                    {timelineItems.map((item) => (
                      <article key={item.key} className="rounded-xl border border-white/10 bg-gray-900/30 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm text-white">{item.title}</p>
                          <span className="inline-flex items-center text-[11px] px-2 py-1 rounded-full border border-violet-300/30 bg-violet-500/10 text-violet-100">
                            <Clock3 className="w-3 h-3 mr-1" />
                            {formatDateTime(item.date)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-300 mt-2">{item.description || "No details"}</p>
                        <p className="text-[11px] text-gray-500 mt-1">
                          {item.type} {item.source ? `| ${item.source}` : ""}
                        </p>
                      </article>
                    ))}
                    {timelineItems.length === 0 ? (
                      <p className="text-sm text-gray-400">No timeline events found.</p>
                    ) : null}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </TabsContent>
  )
}
