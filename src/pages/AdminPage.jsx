import { useState, useEffect, useRef, useCallback } from "react"
import { motion } from "framer-motion"
import { Navigate, useLocation, useNavigate } from "react-router-dom"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "react-hot-toast"
import {
  Lock,
  Sparkles,
  Mail,
  FileText,
  Quote,
  Users,
  CreditCard,
  CheckCircle2,
  Briefcase,
  Edit,
  FolderOpen,
  MessageSquareText,
  ChartNoAxesCombined,
} from "lucide-react"
import siteConfig from '@/config/site-config.json'
import { useAuth } from "@/hooks/useAuth"
import { apiClient } from "@/lib/apiClient"
import { AdminApplicationsSection, AdminContactsSection, AdminQuotesSection } from "@/pages/admin/sections/AdminLeadSections"
import AdminSubscriptionSection from "@/pages/admin/sections/AdminSubscriptionSection"
import AdminJobsSection from "@/pages/admin/sections/AdminJobsSection"
import AdminSiteConfigSection from "@/pages/admin/sections/AdminSiteConfigSection"
import AdminProfileQuestionsSection from "@/pages/admin/sections/AdminProfileQuestionsSection"
import AdminUsersSection from "@/pages/admin/sections/AdminUsersSection"
import AdminServicesSection from "@/pages/admin/sections/AdminServicesSection"
import AdminTheirstackSearchSection from "@/pages/admin/sections/AdminTheirstackSearchSection"
import AdminAssetsSection from "@/pages/admin/sections/AdminAssetsSection"
import AdminSupportSection from "@/pages/admin/sections/AdminSupportSection"
import AdminAnalyticsSection from "@/pages/admin/sections/AdminAnalyticsSection"

const DEFAULT_PLAN_LIMIT_ITEMS = [
  { key: "jobsMatched", label: "Job Matches", limit: 0 },
  { key: "applicationsSubmitted", label: "Applications", limit: 0 },
  { key: "resumeUpdates", label: "Resume Reviews/Tailoring", limit: 0 },
]

const createUiId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const createDefaultPlanLimits = () => DEFAULT_PLAN_LIMIT_ITEMS.map((item) => ({ ...item, _uiId: createUiId() }))

const generateLimitKeyFromLabel = (label) => {
  const words = String(label || "")
    .trim()
    .replace(/[^A-Za-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return ""
  const [first, ...rest] = words
  return (
    first.toLowerCase() +
    rest
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join("")
  ).slice(0, 48)
}

const normalizePlanLimitItems = (rawLimits) => {
  if (!rawLimits) return createDefaultPlanLimits()
  const sanitizeKey = (value) =>
    String(value || "")
      .trim()
      .replace(/[^A-Za-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")

  const coerceLimit = (value) => {
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 0) return null
    return Math.floor(parsed)
  }

  const results = []
  const seenKeys = new Set()
  const pushLimit = ({ key, label, limit }) => {
    const sanitizedKey = sanitizeKey(key)
    if (!sanitizedKey || seenKeys.has(sanitizedKey)) return
    const normalizedLimit = coerceLimit(limit)
    if (normalizedLimit === null) return
    results.push({
      key: sanitizedKey,
      label: String(label || "").trim() || sanitizedKey,
      limit: normalizedLimit,
      _uiId: createUiId(),
    })
    seenKeys.add(sanitizedKey)
  }

  if (Array.isArray(rawLimits)) {
    rawLimits.forEach((item) => {
      if (!item || typeof item !== "object") return
      pushLimit(item)
    })
  } else if (typeof rawLimits === "object") {
    Object.entries(rawLimits).forEach(([key, value]) => {
      pushLimit({ key, label: key, limit: value })
    })
  }

  return results.length > 0 ? results : createDefaultPlanLimits()
}

const ADMIN_SECTION_TO_TAB = {
  contacts: "contacts",
  applications: "applications",
  quotes: "quotes",
  users: "users",
  services: "services",
  "job-search": "jobSearch",
  subscriptions: "subscriptionPlans",
  "profile-questions": "profileQuestions",
  jobs: "jobs",
  assets: "assets",
  support: "support",
  analytics: "analytics",
  "site-config": "siteConfig",
}

const ADMIN_TAB_TO_SECTION = {
  contacts: "contacts",
  applications: "applications",
  quotes: "quotes",
  users: "users",
  services: "services",
  jobSearch: "job-search",
  subscriptionPlans: "subscriptions",
  profileQuestions: "profile-questions",
  jobs: "jobs",
  assets: "assets",
  support: "support",
  analytics: "analytics",
  siteConfig: "site-config",
}

const ADMIN_TAB_META = {
  contacts: { label: "Contacts", icon: Mail },
  applications: { label: "Job Applications", icon: FileText },
  quotes: { label: "Quotes", icon: Quote },
  users: { label: "Users", icon: Users },
  services: { label: "Services", icon: Sparkles },
  jobSearch: { label: "Job Search", icon: Briefcase },
  subscriptionPlans: { label: "Subscription Plans", icon: CreditCard },
  profileQuestions: { label: "Profile Questions", icon: CheckCircle2 },
  jobs: { label: "Job Listings", icon: Briefcase },
  assets: { label: "Assets", icon: FolderOpen },
  support: { label: "Support", icon: MessageSquareText },
  analytics: { label: "Analytics", icon: ChartNoAxesCombined },
  siteConfig: { label: "Site Config", icon: Edit },
}

const resolveActiveTabFromPath = (pathname) => {
  const parts = String(pathname || "").split("/").filter(Boolean)
  if (parts[0] !== "admin") return "contacts"
  const section = parts[1] || "contacts"
  return ADMIN_SECTION_TO_TAB[section] || "contacts"
}

const isValidAdminSectionPath = (pathname) => {
  const parts = String(pathname || "").split("/").filter(Boolean)
  if (parts[0] !== "admin") return false
  const section = parts[1] || ""
  return Boolean(ADMIN_SECTION_TO_TAB[section])
}

export default function AdminPage() {
  const createEmptyPlanForm = () => ({
    name: "",
    slug: "",
    description: "",
    monthlyPrice: "",
    currency: "usd",
    limits: createDefaultPlanLimits(),
    servicesInput: "",
    trialEnabled: false,
    trialDays: 0,
    isFeatured: false,
    isPublic: true,
    isArchived: false,
    sortOrder: 0,
  })
  const createEmptyProfileQuestionForm = () => ({
    label: "",
    placeholder: "",
    helperText: "",
    inputType: "text",
    optionsInput: "",
    portalTagsInput: "",
    required: false,
    isActive: true,
    sortOrder: 0,
  })

  const { isAuthenticated, isAuthChecking, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const isAdmin = Boolean(user?.isAdmin)
  const [contacts, setContacts] = useState([])
  const [applications, setApplications] = useState([])
  const [quotes, setQuotes] = useState([])
  const [users, setUsers] = useState([])
  const [isFetchingUsers, setIsFetchingUsers] = useState(false)
  const [usersPagination, setUsersPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const [activeTab, setActiveTab] = useState(() => resolveActiveTabFromPath(location.pathname))
  const [jobListings, setJobListings] = useState([])
  const [isEditingJob, setIsEditingJob] = useState(false)
  const [editingJobId, setEditingJobId] = useState(null)
  const [jobForm, setJobForm] = useState({
    title: "",
    department: "",
    location: "",
    type: "",
    experience: "",
    description: "",
    sections: [
      { title: "Responsibilities", points: [""] },
      { title: "Requirements", points: [""] },
      { title: "Benefits", points: [""] }
    ]
  })
  const [siteConfiguration, setSiteConfiguration] = useState(siteConfig)
  const [isEditingSiteConfig, setIsEditingSiteConfig] = useState(false)
  const [subscriptionPlans, setSubscriptionPlans] = useState([])
  const [isFetchingPlans, setIsFetchingPlans] = useState(false)
  const [isSavingPlan, setIsSavingPlan] = useState(false)
  const [editingSubscriptionPlanId, setEditingSubscriptionPlanId] = useState(null)
  const [subscriptionPlanForm, setSubscriptionPlanForm] = useState(createEmptyPlanForm())
  const [subscriptionPlanErrors, setSubscriptionPlanErrors] = useState({})
  const subscriptionPlanFormRef = useRef(null)
  const [profileQuestions, setProfileQuestions] = useState([])
  const [isFetchingProfileQuestions, setIsFetchingProfileQuestions] = useState(false)
  const [isSavingProfileQuestion, setIsSavingProfileQuestion] = useState(false)
  const [editingProfileQuestionId, setEditingProfileQuestionId] = useState(null)
  const [profileQuestionForm, setProfileQuestionForm] = useState(createEmptyProfileQuestionForm())
  const [profileQuestionErrors, setProfileQuestionErrors] = useState({})
  const pathParts = String(location.pathname || "").split("/").filter(Boolean)
  const selectedUserId =
    pathParts[0] === "admin" && pathParts[1] === "users" && pathParts[2] ? pathParts[2] : ""
  const selectedServiceUserId =
    pathParts[0] === "admin" && pathParts[1] === "services" && pathParts[2] ? pathParts[2] : ""
  const selectedSupportTicketId =
    pathParts[0] === "admin" && pathParts[1] === "support" && pathParts[2] ? pathParts[2] : ""
  const selectedUserView =
    pathParts[3] === "subscriptions" ? "subscriptions" : pathParts[3] === "timeline" ? "timeline" : "profile"

  useEffect(() => {
    if (!isValidAdminSectionPath(location.pathname)) {
      navigate("/admin/contacts", { replace: true })
      return
    }
    const nextTab = resolveActiveTabFromPath(location.pathname)
    setActiveTab((prev) => (prev === nextTab ? prev : nextTab))
  }, [location.pathname, navigate])

  useEffect(() => {
    if (!editingSubscriptionPlanId) return
    requestAnimationFrame(() => {
      subscriptionPlanFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    })
  }, [editingSubscriptionPlanId])

  const fetchAdminUsers = useCallback(async (query = {}) => {
    try {
      setIsFetchingUsers(true)
      const params = new URLSearchParams()
      Object.entries(query || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return
        params.set(key, String(value))
      })
      const endpoint = params.toString() ? `/api/admin/users?${params.toString()}` : "/api/admin/users"
      const { response, data } = await apiClient.get(endpoint, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch users")
      }
      setUsers(Array.isArray(data.users) ? data.users : [])
      setUsersPagination(
        data?.pagination || {
          page: 1,
          limit: 20,
          total: Array.isArray(data.users) ? data.users.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      )
    } catch (error) {
      console.error("Error fetching admin users:", error)
      toast.error(error.message || "Failed to fetch users")
    } finally {
      setIsFetchingUsers(false)
    }
  }, [])

  const fetchData = useCallback(async () => {
    try {
      setIsFetchingPlans(true)
      setIsFetchingProfileQuestions(true)
      const [
        contactsReq,
        applicationsReq,
        quotesReq,
        jobListingsReq,
        siteConfigReq,
        subscriptionPlansReq,
        profileQuestionsReq,
      ] = await Promise.all([
        apiClient.get('/api/admin/contacts', { auth: true }),
        apiClient.get('/api/admin/applications', { auth: true }),
        apiClient.get('/api/admin/quotes', { auth: true }),
        apiClient.get('/api/job-listings'),
        apiClient.get('/api/site-config'),
        apiClient.get('/api/admin/subscription-plans', { auth: true }),
        apiClient.get('/api/admin/profile-questions', { auth: true }),
      ])

      if (!contactsReq.response.ok || !applicationsReq.response.ok || !quotesReq.response.ok) {
        throw new Error("Unauthorized to access admin data")
      }

      setContacts(Array.isArray(contactsReq.data) ? contactsReq.data : [])
      setApplications(Array.isArray(applicationsReq.data) ? applicationsReq.data : [])
      setQuotes(Array.isArray(quotesReq.data) ? quotesReq.data : [])
      setJobListings(Array.isArray(jobListingsReq.data) ? jobListingsReq.data : [])
      if (siteConfigReq.data) {
        setSiteConfiguration(siteConfigReq.data)
      }
      if (subscriptionPlansReq.response.ok && subscriptionPlansReq.data?.success) {
        const plans = Array.isArray(subscriptionPlansReq.data.plans) ? subscriptionPlansReq.data.plans : []
        setSubscriptionPlans(
          plans.map((plan) => ({
            ...plan,
            limits: normalizePlanLimitItems(plan?.limits),
          }))
        )
      }
      if (profileQuestionsReq.response.ok && profileQuestionsReq.data?.success) {
        setProfileQuestions(
          Array.isArray(profileQuestionsReq.data.questions) ? profileQuestionsReq.data.questions : []
        )
      }

      await fetchAdminUsers()
    } catch (error) {
      console.error("Error fetching data:", error)
      toast.error("Error fetching data")
    } finally {
      setIsFetchingPlans(false)
      setIsFetchingProfileQuestions(false)
    }
  }, [fetchAdminUsers])

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return
    fetchData()
  }, [isAuthenticated, isAdmin, fetchData])

  const fetchSubscriptionPlans = async () => {
    try {
      setIsFetchingPlans(true)
      const { response, data } = await apiClient.get('/api/admin/subscription-plans', { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch subscription plans")
      }
      const plans = Array.isArray(data.plans) ? data.plans : []
      setSubscriptionPlans(
        plans.map((plan) => ({
          ...plan,
          limits: normalizePlanLimitItems(plan?.limits),
        }))
      )
    } catch (error) {
      console.error("Error fetching subscription plans:", error)
      toast.error(error.message || "Failed to fetch subscription plans")
    } finally {
      setIsFetchingPlans(false)
    }
  }

  const handleStartCreatePlan = () => {
    setEditingSubscriptionPlanId("new")
    setSubscriptionPlanForm(createEmptyPlanForm())
    setSubscriptionPlanErrors({})
    setActiveTab("subscriptionPlans")
    navigate("/admin/subscriptions")
  }

  const fetchProfileQuestions = async () => {
    try {
      setIsFetchingProfileQuestions(true)
      const { response, data } = await apiClient.get("/api/admin/profile-questions", { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch profile questions")
      }
      setProfileQuestions(Array.isArray(data.questions) ? data.questions : [])
    } catch (error) {
      console.error("Error fetching profile questions:", error)
      toast.error(error.message || "Failed to fetch profile questions")
    } finally {
      setIsFetchingProfileQuestions(false)
    }
  }

  const handleEditPlan = (plan) => {
    setEditingSubscriptionPlanId(plan?._id || "")
    setSubscriptionPlanForm({
      name: plan?.name || "",
      slug: plan?.slug || "",
      description: plan?.description || "",
      monthlyPrice: Number.isFinite(Number(plan?.monthlyPrice)) ? String(plan.monthlyPrice) : "",
      currency: plan?.currency || "usd",
      limits: normalizePlanLimitItems(plan?.limits),
      servicesInput: Array.isArray(plan?.services) ? plan.services.join("\n") : "",
      trialEnabled: Boolean(plan?.trialEnabled),
      trialDays: Number.isFinite(Number(plan?.trialDays)) ? Number(plan.trialDays) : 0,
      isFeatured: Boolean(plan?.isFeatured),
      isPublic: plan?.isPublic !== false,
      isArchived: Boolean(plan?.isArchived),
      sortOrder: Number.isFinite(Number(plan?.sortOrder)) ? Number(plan.sortOrder) : 0,
    })
    setSubscriptionPlanErrors({})
    setActiveTab("subscriptionPlans")
    navigate("/admin/subscriptions")
  }

  const handleCancelPlanEdit = () => {
    setEditingSubscriptionPlanId(null)
    setSubscriptionPlanForm(createEmptyPlanForm())
    setSubscriptionPlanErrors({})
  }

  const handleAddPlanLimit = () => {
    setSubscriptionPlanForm((prev) => ({
      ...prev,
      limits: [...(Array.isArray(prev.limits) ? prev.limits : []), { key: "", label: "", limit: 0, _uiId: createUiId() }],
    }))
  }

  const handlePlanLimitChange = (index, field, value) => {
    setSubscriptionPlanForm((prev) => {
      const nextLimits = [...(Array.isArray(prev.limits) ? prev.limits : [])]
      if (!nextLimits[index]) return prev
      if (field === "label") {
        nextLimits[index] = {
          ...nextLimits[index],
          label: value,
          key: generateLimitKeyFromLabel(value),
        }
      } else {
        nextLimits[index] = { ...nextLimits[index], [field]: value }
      }
      return { ...prev, limits: nextLimits }
    })
  }

  const handleRemovePlanLimit = (index) => {
    setSubscriptionPlanForm((prev) => {
      const current = Array.isArray(prev.limits) ? prev.limits : []
      if (current.length <= 1) return prev
      return {
        ...prev,
        limits: current.filter((_, idx) => idx !== index),
      }
    })
  }

  const validateSubscriptionPlanForm = () => {
    const nextErrors = {}
    const trimmedName = subscriptionPlanForm.name.trim()
    const trimmedSlug = subscriptionPlanForm.slug.trim().toLowerCase()
    const normalizedPrice = Number(subscriptionPlanForm.monthlyPrice)
    const normalizedCurrency = subscriptionPlanForm.currency.trim().toLowerCase()
    const servicesList = subscriptionPlanForm.servicesInput
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean)

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 80) {
      nextErrors.name = "Plan name must be between 2 and 80 characters"
    }
    if (!trimmedSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug)) {
      nextErrors.slug = "Slug must contain lowercase letters, numbers and hyphens"
    }
    if (!Number.isFinite(normalizedPrice) || normalizedPrice <= 0 || normalizedPrice > 100000) {
      nextErrors.monthlyPrice = "Monthly price must be between 0 and 100000"
    }
    if (!/^[a-z]{3}$/.test(normalizedCurrency)) {
      nextErrors.currency = "Currency must be a valid 3-letter code (e.g. usd)"
    }
    const normalizedTrialDays = Number(subscriptionPlanForm.trialDays)
    if (subscriptionPlanForm.trialEnabled) {
      if (!Number.isFinite(normalizedTrialDays) || normalizedTrialDays < 1 || normalizedTrialDays > 90) {
        nextErrors.trialDays = "Trial days must be between 1 and 90 when trial is enabled"
      }
    } else if (Number.isFinite(normalizedTrialDays) && normalizedTrialDays < 0) {
      nextErrors.trialDays = "Trial days must be 0 or greater"
    }
    if (servicesList.length > 40) {
      nextErrors.servicesInput = "You can add at most 40 services"
    }
    const limitItems = Array.isArray(subscriptionPlanForm.limits) ? subscriptionPlanForm.limits : []
    const keyRegex = /^[A-Za-z][A-Za-z0-9_]{1,47}$/
    const seenKeys = new Set()
    if (limitItems.length === 0) {
      nextErrors.limits = "Add at least one usage limit"
    } else if (limitItems.length > 40) {
      nextErrors.limits = "You can add at most 40 limits"
    } else {
      for (const item of limitItems) {
        const key = String(item?.key || generateLimitKeyFromLabel(item?.label)).trim()
        const label = String(item?.label || "").trim()
        const value = Number(item?.limit)
        if (!keyRegex.test(key)) {
          nextErrors.limits = "Each limit key must start with a letter and use only letters, numbers, or underscores"
          break
        }
        const dedupeKey = key.toLowerCase()
        if (seenKeys.has(dedupeKey)) {
          nextErrors.limits = "Limit keys must be unique"
          break
        }
        if (!label || label.length > 80) {
          nextErrors.limits = "Each limit label is required and must be at most 80 characters"
          break
        }
        if (!Number.isFinite(value) || value < 0) {
          nextErrors.limits = "Each limit value must be 0 or greater"
          break
        }
        seenKeys.add(dedupeKey)
      }
    }
    if (subscriptionPlanForm.description.trim().length > 1000) {
      nextErrors.description = "Description cannot exceed 1000 characters"
    }

    setSubscriptionPlanErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSaveSubscriptionPlan = async () => {
    try {
      if (!validateSubscriptionPlanForm()) {
        toast.error("Please fix validation errors before saving")
        return
      }
      setIsSavingPlan(true)
      const payload = {
        name: subscriptionPlanForm.name.trim(),
        slug: subscriptionPlanForm.slug.trim(),
        description: subscriptionPlanForm.description.trim(),
        monthlyPrice: Number(subscriptionPlanForm.monthlyPrice),
        currency: subscriptionPlanForm.currency.trim().toLowerCase(),
        limits: (Array.isArray(subscriptionPlanForm.limits) ? subscriptionPlanForm.limits : []).map((item) => ({
          key: String(item?.key || generateLimitKeyFromLabel(item?.label))
            .trim()
            .replace(/[^A-Za-z0-9_]+/g, "_")
            .replace(/^_+|_+$/g, ""),
          label: String(item?.label || "").trim(),
          limit: Math.max(0, Number(item?.limit || 0)),
        })),
        services: subscriptionPlanForm.servicesInput
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        isFeatured: Boolean(subscriptionPlanForm.isFeatured),
        trialEnabled: Boolean(subscriptionPlanForm.trialEnabled),
        trialDays: subscriptionPlanForm.trialEnabled ? Number(subscriptionPlanForm.trialDays || 0) : 0,
        isPublic: Boolean(subscriptionPlanForm.isPublic),
        isArchived: Boolean(subscriptionPlanForm.isArchived),
        sortOrder: Number(subscriptionPlanForm.sortOrder || 0),
      }

      if (!payload.name || !payload.slug || !Number.isFinite(payload.monthlyPrice) || payload.monthlyPrice <= 0) {
        throw new Error("Plan name, slug and valid monthly price are required")
      }

      const isCreate = editingSubscriptionPlanId === "new"
      const path = isCreate
        ? '/api/admin/subscription-plans'
        : `/api/admin/subscription-plans/${editingSubscriptionPlanId}`
      const { response, data } = isCreate
        ? await apiClient.post(path, payload, { auth: true })
        : await apiClient.put(path, payload, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to save plan")
      }

      toast.success(isCreate ? "Plan created successfully" : "Plan updated successfully")
      handleCancelPlanEdit()
      await fetchSubscriptionPlans()
    } catch (error) {
      console.error("Error saving subscription plan:", error)
      toast.error(error.message || "Failed to save subscription plan")
    } finally {
      setIsSavingPlan(false)
    }
  }

  const handleTogglePlanActivation = async (plan) => {
    try {
      const shouldDeactivate = !plan?.isArchived
      const { response, data } = await apiClient.patch(
        `/api/admin/subscription-plans/${plan._id}/activation`,
        {
          isArchived: shouldDeactivate,
          isPublic: !shouldDeactivate,
        },
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to update plan activation")
      }

      toast.success(shouldDeactivate ? "Plan deactivated" : "Plan activated")
      await fetchSubscriptionPlans()
    } catch (error) {
      console.error("Error toggling plan activation:", error)
      toast.error(error.message || "Failed to update plan activation")
    }
  }

  const handleStartCreateProfileQuestion = () => {
    setEditingProfileQuestionId("new")
    setProfileQuestionForm(createEmptyProfileQuestionForm())
    setProfileQuestionErrors({})
    setActiveTab("profileQuestions")
    navigate("/admin/profile-questions")
  }

  const handleEditProfileQuestion = (question) => {
    setEditingProfileQuestionId(question?._id || "")
    setProfileQuestionForm({
      label: question?.label || "",
      placeholder: question?.placeholder || "",
      helperText: question?.helperText || "",
      inputType: question?.inputType || "text",
      optionsInput: Array.isArray(question?.options) ? question.options.join("\n") : "",
      portalTagsInput: Array.isArray(question?.portalTags) ? question.portalTags.join(", ") : "",
      required: Boolean(question?.required),
      isActive: question?.isActive !== false,
      sortOrder: Number.isFinite(Number(question?.sortOrder)) ? Number(question.sortOrder) : 0,
    })
    setProfileQuestionErrors({})
    setActiveTab("profileQuestions")
    navigate("/admin/profile-questions")
  }

  const handleCancelProfileQuestionEdit = () => {
    setEditingProfileQuestionId(null)
    setProfileQuestionForm(createEmptyProfileQuestionForm())
    setProfileQuestionErrors({})
  }

  const validateProfileQuestionForm = () => {
    const errors = {}
    const trimmedLabel = profileQuestionForm.label.trim()
    const normalizedInputType = String(profileQuestionForm.inputType || "").trim().toLowerCase()
    const options = profileQuestionForm.optionsInput
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean)
    const portalTags = profileQuestionForm.portalTagsInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)

    if (!trimmedLabel || trimmedLabel.length < 2 || trimmedLabel.length > 120) {
      errors.label = "Label must be between 2 and 120 characters"
    }

    if (!["text", "textarea", "select", "multiselect"].includes(normalizedInputType)) {
      errors.inputType = "Select a valid input type"
    }

    if (["select", "multiselect"].includes(normalizedInputType) && options.length === 0) {
      errors.optionsInput = "Add at least one option for select/multiselect"
    }
    if (portalTags.length > 30) {
      errors.portalTagsInput = "You can add up to 30 portal tags"
    }

    setProfileQuestionErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSaveProfileQuestion = async () => {
    try {
      if (!validateProfileQuestionForm()) {
        toast.error("Please fix validation errors before saving")
        return
      }

      setIsSavingProfileQuestion(true)
      const payload = {
        label: profileQuestionForm.label.trim(),
        placeholder: profileQuestionForm.placeholder.trim(),
        helperText: profileQuestionForm.helperText.trim(),
        inputType: String(profileQuestionForm.inputType || "text").trim().toLowerCase(),
        options: profileQuestionForm.optionsInput
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        portalTags: profileQuestionForm.portalTagsInput
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        required: Boolean(profileQuestionForm.required),
        isActive: Boolean(profileQuestionForm.isActive),
        sortOrder: Number(profileQuestionForm.sortOrder || 0),
      }

      const isCreate = editingProfileQuestionId === "new"
      const path = isCreate
        ? "/api/admin/profile-questions"
        : `/api/admin/profile-questions/${editingProfileQuestionId}`
      const { response, data } = isCreate
        ? await apiClient.post(path, payload, { auth: true })
        : await apiClient.put(path, payload, { auth: true })

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to save profile question")
      }

      toast.success(isCreate ? "Profile question created" : "Profile question updated")
      handleCancelProfileQuestionEdit()
      await fetchProfileQuestions()
    } catch (error) {
      console.error("Error saving profile question:", error)
      toast.error(error.message || "Failed to save profile question")
    } finally {
      setIsSavingProfileQuestion(false)
    }
  }

  const handleDeleteProfileQuestion = async (question) => {
    if (!question?._id) return
    if (!window.confirm(`Delete question "${question.label}"?`)) return
    try {
      const { response, data } = await apiClient.del(`/api/admin/profile-questions/${question._id}`, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to delete profile question")
      }
      toast.success("Profile question deleted")
      if (editingProfileQuestionId === question._id) {
        handleCancelProfileQuestionEdit()
      }
      await fetchProfileQuestions()
    } catch (error) {
      console.error("Error deleting profile question:", error)
      toast.error(error.message || "Failed to delete profile question")
    }
  }

  const handleCreateJob = async () => {
    try {
      const { response, data } = await apiClient.post('/api/admin/job-listings', jobForm, { auth: true })

      if (!response.ok) {
        throw new Error(data.message || "Error creating job listing")
      }

      toast.success("Job listing created successfully")
      fetchData()
      setJobForm({
        title: "",
        department: "",
        location: "",
        type: "",
        experience: "",
        description: "",
        sections: [
          { title: "Responsibilities", points: [""] },
          { title: "Requirements", points: [""] },
          { title: "Benefits", points: [""] }
        ]
      })
      setIsEditingJob(false)
    } catch (error) {
      console.error("Error creating job:", error)
      toast.error("Failed to create job listing")
    }
  }

  const handleUpdateJob = async () => {
    try {
      const { response, data } = await apiClient.put(`/api/admin/job-listings/${editingJobId}`, jobForm, {
        auth: true,
      })

      if (!response.ok) {
        throw new Error(data.message || "Error updating job listing")
      }

      toast.success("Job listing updated successfully")
      fetchData()
      setJobForm({
        title: "",
        department: "",
        location: "",
        type: "",
        experience: "",
        description: "",
        sections: [
          { title: "Responsibilities", points: [""] },
          { title: "Requirements", points: [""] },
          { title: "Benefits", points: [""] }
        ]
      })
      setIsEditingJob(false)
      setEditingJobId(null)
    } catch (error) {
      console.error("Error updating job:", error)
      toast.error("Failed to update job listing")
    }
  }

  const handleDeleteJob = async (id) => {
    if (!window.confirm("Are you sure you want to delete this job listing?")) return

    try {
      const { response, data } = await apiClient.del(`/api/admin/job-listings/${id}`, { auth: true })

      if (!response.ok) {
        throw new Error(data.message || "Error deleting job listing")
      }

      toast.success("Job listing deleted successfully")
      fetchData()
    } catch (error) {
      console.error("Error deleting job:", error)
      toast.error("Failed to delete job listing")
    }
  }

  const handleEditJob = (job) => {
    setJobForm(job)
    setEditingJobId(job._id)
    setIsEditingJob(true)
  }

  const updateConfigValue = (path, value) => {
    const newConfig = { ...siteConfiguration }
    let current = newConfig
    const parts = path.split('.')
    const lastPart = parts.pop()

    for (const part of parts) {
      if (!(part in current)) {
        current[part] = {}
      }
      current = current[part]
    }

    current[lastPart] = value
    setSiteConfiguration(newConfig)
  }

  const navigateToUsersList = () => navigate("/admin/users")
  const navigateToUserProfile = (userId) => navigate(`/admin/users/${userId}/profile`)
  const navigateToUserSubscriptions = (userId) => navigate(`/admin/users/${userId}/subscriptions`)
  const navigateToUserTimeline = (userId) => navigate(`/admin/users/${userId}/timeline`)
  const navigateToUserServices = (userId) => navigate(`/admin/services/${userId}`)
  const navigateToSupportList = () => navigate("/admin/support")
  const navigateToSupportTicket = (ticketId) => navigate(`/admin/support/${ticketId}`)

  const handleUpdateSiteConfig = async () => {
    try {
      const { response, data } = await apiClient.put('/api/admin/site-config', siteConfiguration, { auth: true })

      if (!response.ok) {
        throw new Error(data.message || "Error updating site configuration")
      }

      toast.success("Site configuration updated successfully")
      setIsEditingSiteConfig(false)
    } catch (error) {
      console.error("Error updating site config:", error)
      toast.error("Failed to update site configuration")
    }
  }

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center pt-20">
        <div className="w-10 h-10 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
        <div className="absolute inset-0">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-pulse-slow" />
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-float-slow" />
          </div>
          <div
            className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
            style={{ backgroundSize: '50px 50px' }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 backdrop-blur-sm p-8 rounded-xl border border-white/10 w-full max-w-md relative"
        >
          <div className="flex justify-center mb-6">
            <div className="p-3 bg-violet-500/10 rounded-lg">
              <Lock className="w-6 h-6 text-violet-400" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white text-center mb-2">Access Restricted</h2>
          <p className="text-sm text-center text-gray-300">
            Your account is logged in, but it does not have admin permissions.
          </p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-float-slow" />
        </div>
        <div
          className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
          style={{ backgroundSize: '50px 50px' }}
        />
      </div>

      <div className="relative">

        {/* Main Content */}
        <div className="max-w-7xl pt-20 mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs uppercase tracking-wide text-violet-200 bg-violet-500/10 border border-violet-400/20 rounded-full px-3 py-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Admin Control Center
                </p>
                <h1 className="text-3xl font-bold text-white mt-3">Operations Dashboard</h1>
                <p className="text-sm text-gray-300 mt-1">
                  Manage inbound leads, jobs, content, and subscriptions from one place.
                </p>
              </div>
              <div className="grid grid-cols-4 gap-3 min-w-[260px]">
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                  <p className="text-xs text-gray-400">Contacts</p>
                  <p className="text-2xl font-bold text-white">{contacts.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                  <p className="text-xs text-gray-400">Applications</p>
                  <p className="text-2xl font-bold text-white">{applications.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                  <p className="text-xs text-gray-400">Quotes</p>
                  <p className="text-2xl font-bold text-white">{quotes.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                  <p className="text-xs text-gray-400">Users</p>
                  <p className="text-2xl font-bold text-white">{users.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                  <p className="text-xs text-gray-400">Plans</p>
                  <p className="text-2xl font-bold text-white">{subscriptionPlans.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-gray-900/40 px-4 py-3">
                  <p className="text-xs text-gray-400">Profile Questions</p>
                  <p className="text-2xl font-bold text-white">{profileQuestions.length}</p>
                </div>
              </div>
            </div>
          </motion.div>

          <Tabs
            value={activeTab}
            onValueChange={(nextTab) => {
              setActiveTab(nextTab)
              const section = ADMIN_TAB_TO_SECTION[nextTab] || "contacts"
              navigate(`/admin/${section}`)
            }}
            className="w-full"
          >
            <div className="mb-8 rounded-2xl border border-white/10 bg-gradient-to-r from-white/10 via-white/5 to-white/10 p-2 backdrop-blur-sm shadow-[0_0_0_1px_rgba(255,255,255,0.02)_inset]">
              <TabsList className="w-full space-x-2 justify-start gap-2 overflow-x-auto bg-transparent p-0 h-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {Object.entries(ADMIN_TAB_META).map(([tabValue, tabMeta]) => {
                  const Icon = tabMeta.icon
                  return (
                    <TabsTrigger
                      key={tabValue}
                      value={tabValue}
                      className="shrink-0 mb-2 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-gray-200 transition-all hover:bg-white/10 hover:text-white data-[state=active]:border-violet-300/30 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-violet-900/30"
                    >
                      <Icon className="h-4 w-4" />
                      <span className="whitespace-nowrap text-sm font-medium">{tabMeta.label}</span>
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </div>

            <AdminContactsSection contacts={contacts} />
            <AdminApplicationsSection applications={applications} />
            <AdminQuotesSection quotes={quotes} />
            <AdminUsersSection
              users={users}
              usersPagination={usersPagination}
              isFetchingUsers={isFetchingUsers}
              fetchAdminUsers={fetchAdminUsers}
              selectedUserId={selectedUserId}
              selectedUserView={selectedUserView}
              navigateToUserProfile={navigateToUserProfile}
              navigateToUserSubscriptions={navigateToUserSubscriptions}
              navigateToUserTimeline={navigateToUserTimeline}
              navigateToUserServices={navigateToUserServices}
              navigateToUsersList={navigateToUsersList}
            />
            <AdminServicesSection
              selectedUserId={selectedServiceUserId}
              navigateToUserProfile={navigateToUserProfile}
              navigateToUserServices={navigateToUserServices}
              navigateToUsersList={navigateToUsersList}
            />
            <AdminTheirstackSearchSection />
            <AdminSupportSection
              selectedTicketId={selectedSupportTicketId}
              navigateToSupportList={navigateToSupportList}
              navigateToSupportTicket={navigateToSupportTicket}
              navigateToUserProfile={navigateToUserProfile}
            />
            <AdminAnalyticsSection />
            <AdminAssetsSection />
            <AdminSubscriptionSection
              fetchSubscriptionPlans={fetchSubscriptionPlans}
              isFetchingPlans={isFetchingPlans}
              handleStartCreatePlan={handleStartCreatePlan}
              editingSubscriptionPlanId={editingSubscriptionPlanId}
              subscriptionPlanFormRef={subscriptionPlanFormRef}
              handleCancelPlanEdit={handleCancelPlanEdit}
              subscriptionPlanForm={subscriptionPlanForm}
              setSubscriptionPlanForm={setSubscriptionPlanForm}
              subscriptionPlanErrors={subscriptionPlanErrors}
              handleAddPlanLimit={handleAddPlanLimit}
              handlePlanLimitChange={handlePlanLimitChange}
              handleRemovePlanLimit={handleRemovePlanLimit}
              generateLimitKeyFromLabel={generateLimitKeyFromLabel}
              handleSaveSubscriptionPlan={handleSaveSubscriptionPlan}
              isSavingPlan={isSavingPlan}
              subscriptionPlans={subscriptionPlans}
              handleEditPlan={handleEditPlan}
              handleTogglePlanActivation={handleTogglePlanActivation}
            />
            <AdminProfileQuestionsSection
              profileQuestions={profileQuestions}
              isFetchingProfileQuestions={isFetchingProfileQuestions}
              fetchProfileQuestions={fetchProfileQuestions}
              editingProfileQuestionId={editingProfileQuestionId}
              profileQuestionForm={profileQuestionForm}
              setProfileQuestionForm={setProfileQuestionForm}
              profileQuestionErrors={profileQuestionErrors}
              isSavingProfileQuestion={isSavingProfileQuestion}
              handleStartCreateProfileQuestion={handleStartCreateProfileQuestion}
              handleEditProfileQuestion={handleEditProfileQuestion}
              handleCancelProfileQuestionEdit={handleCancelProfileQuestionEdit}
              handleSaveProfileQuestion={handleSaveProfileQuestion}
              handleDeleteProfileQuestion={handleDeleteProfileQuestion}
            />

                        <AdminJobsSection
              setIsEditingJob={setIsEditingJob}
              isEditingJob={isEditingJob}
              editingJobId={editingJobId}
              setEditingJobId={setEditingJobId}
              setJobForm={setJobForm}
              handleUpdateJob={handleUpdateJob}
              handleCreateJob={handleCreateJob}
              jobForm={jobForm}
              handleEditJob={handleEditJob}
              handleDeleteJob={handleDeleteJob}
              jobListings={jobListings}
            />
            <AdminSiteConfigSection
              isEditingSiteConfig={isEditingSiteConfig}
              handleUpdateSiteConfig={handleUpdateSiteConfig}
              setIsEditingSiteConfig={setIsEditingSiteConfig}
              siteConfiguration={siteConfiguration}
              updateConfigValue={updateConfigValue}
              setSiteConfiguration={setSiteConfiguration}
            />
</Tabs>
        </div>
      </div>
    </div>
  )
}



