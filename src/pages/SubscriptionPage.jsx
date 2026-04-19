import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Check, Sparkles, Crown, Rocket, ShieldCheck, Headphones, BadgeCheck, ChevronDown, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { toast } from "react-hot-toast"
import { useAuth } from "@/hooks/useAuth"
import { useConfig } from "@/hooks/useConfig"
import { useLocation, useNavigate } from "react-router-dom"

const PLAN_ICONS = {
  basic: Sparkles,
  pro: Rocket,
  premium: Crown,
}

const ACCESS_ALLOWED_STATUSES = new Set(["active", "trialing"])
const MANAGE_ONLY_STATUSES = new Set(["past_due", "incomplete", "unpaid", "paused"])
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

const formatPrice = (price, currency = "usd") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 0,
    }).format(price)
  } catch {
    return `$${price}`
  }
}

const formatDateTime = (value) => {
  if (!value) return "Not available"
  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(parsedDate)
}

const formatDateTimeWithTime = (value) => {
  if (!value) return "Not available"
  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) return "Not available"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsedDate)
}

const resolveErrorMessage = (error, fallbackMessage) => {
  const rawMessage = String(error?.message || "").trim()
  if (!rawMessage) return fallbackMessage

  const normalized = rawMessage.toLowerCase()
  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("networkerror") ||
    normalized.includes("network request failed")
  ) {
    return "Network issue detected. Please check your internet and try again."
  }

  return rawMessage
}

const SubscriptionPage = () => {
  const config = useConfig()
  const [plans, setPlans] = useState([])
  const [isLoadingPlans, setIsLoadingPlans] = useState(true)
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const [isStartingCheckout, setIsStartingCheckout] = useState("")
  const [isOpeningManage, setIsOpeningManage] = useState(false)
  const [trialModalPlan, setTrialModalPlan] = useState(null)
  const [currentSubscription, setCurrentSubscription] = useState(null)
  const [statusCategory, setStatusCategory] = useState("")
  const [isSubscriptionSyncing, setIsSubscriptionSyncing] = useState(false)
  const [shouldPollSubscription, setShouldPollSubscription] = useState(false)
  const syncedCheckoutSessionsRef = useRef(new Set())
  const notifiedCheckoutSessionsRef = useRef(new Set())
  const hasAutoRefreshAttemptedRef = useRef(false)
  const handledQueryRef = useRef("")
  const { isAuthenticated, isAuthChecking, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const canAccessSubscription = isAuthenticated && Boolean(user?.isEmailVerified)
  const normalizedSubscriptionStatus = String(currentSubscription?.status || "").toLowerCase()
  const derivedStatusCategory =
    statusCategory ||
    (ACCESS_ALLOWED_STATUSES.has(normalizedSubscriptionStatus)
      ? "active"
      : MANAGE_ONLY_STATUSES.has(normalizedSubscriptionStatus)
        ? "manage_only"
        : "inactive")
  const isActiveSubscriptionStatus = derivedStatusCategory === "active"
  const isManageOnlySubscriptionStatus = derivedStatusCategory === "manage_only"
  const hasBlockingSubscriptionStatus = derivedStatusCategory !== "inactive"
  const isCancelScheduled = Boolean(currentSubscription?.cancelAtPeriodEnd)
  const statusLabel = isCancelScheduled
    ? "cancel scheduled"
    : STATUS_LABELS[normalizedSubscriptionStatus] ||
      (normalizedSubscriptionStatus ? normalizedSubscriptionStatus.replaceAll("_", " ") : "inactive")
  const currentSubscribedPlanName =
    (isActiveSubscriptionStatus || isManageOnlySubscriptionStatus) && currentSubscription?.planName
      ? currentSubscription.planName
      : ""
  const currentPlanLabel =
    currentSubscribedPlanName || "No active subscription"
  const hasStripeCustomer = Boolean(currentSubscription?.stripeCustomerId)
  const hasUsedTrial = Boolean(currentSubscription?.hasUsedTrial)
  const hasPriorSubscriptionRecord = Boolean(currentSubscription?.stripeSubscriptionId || currentSubscription?.planName)
  const shouldShowResumeCheckoutHint =
    derivedStatusCategory === "inactive" && hasStripeCustomer && !hasPriorSubscriptionRecord
  const shouldShowRenewHint =
    derivedStatusCategory === "inactive" && hasPriorSubscriptionRecord
  const isRedirectingToStripe = Boolean(isStartingCheckout) || isOpeningManage
  const isSubscriptionStatusSyncing = isSubscriptionSyncing || shouldPollSubscription

  useEffect(() => {
    if (isAuthChecking) return
    if (canAccessSubscription) return
    navigate("/auth/login", { replace: true, state: { from: "/subscription" } })
  }, [isAuthChecking, canAccessSubscription, navigate])

  useEffect(() => {
    let isDisposed = false

    const loadPlans = async () => {
      if (isAuthChecking || !canAccessSubscription) {
        setIsLoadingPlans(false)
        return
      }
      try {
        setIsLoadingPlans(true)
        const { response, data } = await apiClient.get("/api/subscription-plans")
        if (!response.ok || !data?.success || !Array.isArray(data.plans)) {
          throw new Error(data?.message || "Unable to load plans")
        }
        if (isDisposed) return
        setPlans(data.plans)
        setCurrentSubscription(user?.subscription || null)
        setIsLoadingPlans(false)

        if (!isAuthenticated) return
        setIsSubscriptionSyncing(true)

        let subscriptionData = user?.subscription || null
        try {
          const currentResponse = await apiClient.get("/api/subscription/current", { auth: true })
          if (currentResponse.response.ok && currentResponse.data?.success) {
            subscriptionData = currentResponse.data.subscription || null
            if (!isDisposed) setStatusCategory(currentResponse.data?.statusMeta?.statusCategory || "")
          }

          if (!hasAutoRefreshAttemptedRef.current && subscriptionData?.stripeSubscriptionId) {
            hasAutoRefreshAttemptedRef.current = true
            const refreshResponse = await apiClient.post("/api/subscription/refresh", {}, { auth: true })
            if (refreshResponse.response.ok && refreshResponse.data?.success) {
              subscriptionData = refreshResponse.data.subscription || subscriptionData
              if (!isDisposed) setStatusCategory("")
            }
          }
        } catch (error) {
          console.error("Subscription sync on load error:", error)
        }

        if (isDisposed) return
        setCurrentSubscription(subscriptionData)
      } catch (error) {
        if (isDisposed) return
        console.error("Load subscription plans error:", error)
        toast.error(error.message || "Unable to load plans right now")
      } finally {
        if (!isDisposed) {
          setIsLoadingPlans(false)
          setIsSubscriptionSyncing(false)
        }
      }
    }

    loadPlans()
    return () => {
      isDisposed = true
    }
  }, [isAuthenticated, isAuthChecking, canAccessSubscription, user?.subscription])

  useEffect(() => {
    if (!location.search) return
    if (handledQueryRef.current === location.search) return
    handledQueryRef.current = location.search

    const params = new URLSearchParams(location.search)
    const checkoutStatus = params.get("checkout")
    const sessionId = params.get("session_id")
    const portalStatus = params.get("portal")
      if (checkoutStatus === "success") {
      setShouldPollSubscription(true)
      const notifyKey = sessionId || "__success_without_session__"
      if (!notifiedCheckoutSessionsRef.current.has(notifyKey)) {
        notifiedCheckoutSessionsRef.current.add(notifyKey)
        toast.success("Payment successful. Subscription status is being updated.", {
          id: `checkout-success-${notifyKey}`,
        })
      }
      if (sessionId) {
        if (syncedCheckoutSessionsRef.current.has(sessionId)) return
        syncedCheckoutSessionsRef.current.add(sessionId)
        apiClient
          .post("/api/subscription/sync-checkout-session", { sessionId }, { auth: true })
          .then(({ response, data }) => {
            if (!response.ok || !data?.success) return
            setCurrentSubscription(data.subscription || null)
            setStatusCategory("")
            toast.success("Subscription synced successfully.", { id: `checkout-synced-${sessionId}` })
          })
          .catch(() => {
            toast("Payment received. Sync can take a few seconds.", { id: "checkout-sync-pending" })
          })
      }
      navigate("/subscription", { replace: true })
    } else if (checkoutStatus === "cancel") {
      if (!notifiedCheckoutSessionsRef.current.has("__checkout_cancel__")) {
        notifiedCheckoutSessionsRef.current.add("__checkout_cancel__")
        toast("Checkout cancelled.", { id: "checkout-cancelled" })
      }
      navigate("/subscription", { replace: true })
    } else if (portalStatus === "return") {
      setShouldPollSubscription(true)
      if (!notifiedCheckoutSessionsRef.current.has("__portal_return__")) {
        notifiedCheckoutSessionsRef.current.add("__portal_return__")
        toast.success("Subscription details refreshed.")
      }
      apiClient
        .post("/api/subscription/refresh", {}, { auth: true })
        .then(({ response, data }) => {
          if (!response.ok || !data?.success) return
          setCurrentSubscription(data.subscription || null)
          setStatusCategory("")
        })
        .catch(() => {
          toast("We could not refresh instantly. Pulling latest status shortly.", { id: "portal-refresh-pending" })
        })
      navigate("/subscription", { replace: true })
    }
  }, [location.search, navigate])

  useEffect(() => {
    if (!isAuthenticated) return undefined
    if (!shouldPollSubscription) return undefined

    let isCancelled = false
    let attempts = 0
    const maxAttempts = 8

    const pollCurrentSubscription = async () => {
      attempts += 1
      try {
        const { response, data } = await apiClient.get("/api/subscription/current", { auth: true })
        if (!response.ok || !data?.success || isCancelled) return

        const nextSubscription = data.subscription || null
        setCurrentSubscription(nextSubscription)
        setStatusCategory(data?.statusMeta?.statusCategory || "")

        if (nextSubscription?.status === "active" || attempts >= maxAttempts) {
          setShouldPollSubscription(false)
          return
        }
      } catch {
        if (attempts >= maxAttempts) {
          setShouldPollSubscription(false)
          return
        }
      }

      if (!isCancelled && attempts < maxAttempts) {
        setTimeout(pollCurrentSubscription, 2000)
      }
    }

    pollCurrentSubscription()

    return () => {
      isCancelled = true
    }
  }, [isAuthenticated, shouldPollSubscription])

  useEffect(() => {
    if (!isAuthenticated) return undefined
    if (!currentSubscription?.stripeSubscriptionId) return undefined

    let isDisposed = false
    const syncSubscription = async () => {
      try {
        const { response, data } = await apiClient.post("/api/subscription/refresh", {}, { auth: true })
        if (isDisposed) return
        if (!response.ok || !data?.success) return
        setCurrentSubscription(data.subscription || null)
        setStatusCategory("")
      } catch {
        // Ignore transient network errors; next focus/reload will retry.
      }
    }

    const handleWindowFocus = () => {
      syncSubscription()
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        syncSubscription()
      }
    }

    window.addEventListener("focus", handleWindowFocus)
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      isDisposed = true
      window.removeEventListener("focus", handleWindowFocus)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [isAuthenticated, currentSubscription?.stripeSubscriptionId])

  const orderedPlans = useMemo(() => {
    return [...plans].sort((a, b) => {
      const sortA = Number.isFinite(a?.sortOrder) ? a.sortOrder : Number.MAX_SAFE_INTEGER
      const sortB = Number.isFinite(b?.sortOrder) ? b.sortOrder : Number.MAX_SAFE_INTEGER
      if (sortA !== sortB) return sortA - sortB

      const priceA = Number.isFinite(a?.monthlyPrice) ? a.monthlyPrice : Number.MAX_SAFE_INTEGER
      const priceB = Number.isFinite(b?.monthlyPrice) ? b.monthlyPrice : Number.MAX_SAFE_INTEGER
      if (priceA !== priceB) return priceA - priceB

      return String(a?.name || "").localeCompare(String(b?.name || ""))
    })
  }, [plans])

  const comparisonRows = useMemo(() => {
    const featureToFirstTierIndex = new Map()

    orderedPlans.forEach((plan, tierIndex) => {
      plan.services?.forEach((service) => {
        const key = String(service).trim()
        if (!key) return

        const existingIndex = featureToFirstTierIndex.get(key)
        if (existingIndex === undefined || tierIndex < existingIndex) {
          featureToFirstTierIndex.set(key, tierIndex)
        }
      })
    })

    return Array.from(featureToFirstTierIndex.entries()).map(([label, firstTierIndex]) => {
      const row = { label }
      orderedPlans.forEach((plan, tierIndex) => {
        row[plan.slug] = tierIndex >= firstTierIndex
      })
      return row
    })
  }, [orderedPlans])

  const faqItems = useMemo(() => {
    const configuredFaqs = Array.isArray(config?.subscription?.faqs) ? config.subscription.faqs : []
    const normalizedFaqs = configuredFaqs
      .map((item) => ({
        q: String(item?.q || "").trim(),
        a: String(item?.a || "").trim(),
      }))
      .filter((item) => item.q && item.a)

    if (normalizedFaqs.length > 0) return normalizedFaqs

    return [
      {
        q: "Can I change my plan later?",
        a: "Yes. You can upgrade or downgrade your subscription anytime from your account settings.",
      },
      {
        q: "Will I be charged automatically every month?",
        a: "Yes, billing is monthly and renews automatically until you cancel.",
      },
      {
        q: "What happens if I cancel?",
        a: "Your plan stays active until the current billing cycle ends, then it won't renew.",
      },
      {
        q: "Do you offer custom enterprise plans?",
        a: "Yes. Contact us for custom workflow, volume-based pricing, and dedicated support options.",
      },
    ]
  }, [config?.subscription?.faqs])

  const handleChoosePlan = async (plan, { useTrial = false } = {}) => {
    let loadingToastId = ""
    try {
      if (!isAuthenticated) {
        toast("Please log in to continue with subscription checkout.")
        navigate("/auth/login", { state: { from: "/subscription" } })
        return
      }

      setIsStartingCheckout(plan.slug)
      loadingToastId = `stripe-checkout-${String(plan.slug || "plan")}`
      toast.loading(
        useTrial
          ? "Preparing your free trial checkout..."
          : "Preparing your secure Stripe checkout...",
        { id: loadingToastId }
      )
      const { response, data } = await apiClient.post(
        "/api/subscription/checkout-session",
        { planSlug: plan.slug, useTrial },
        { auth: true }
      )

      if (!response.ok || !data?.success || !data.checkoutUrl) {
        if (response.status === 409 && data?.code === "TRIAL_ALREADY_USED") {
          toast.error(data?.message || "Free trial already used on this account.")
          return
        }
        if (response.status === 409 || data?.code === "SUBSCRIPTION_ALREADY_ACTIVE") {
          toast.error(data?.message || "Manage existing subscription instead.")
          if (data?.subscription) {
            setCurrentSubscription(data.subscription)
            setStatusCategory("")
          }
          return
        }
        throw new Error(data?.message || "Unable to start checkout")
      }

      toast.loading("Redirecting to Stripe...", { id: loadingToastId })
      window.location.href = data.checkoutUrl
    } catch (error) {
      console.error("Start checkout error:", error)
      toast.error(resolveErrorMessage(error, "Unable to start checkout right now"))
    } finally {
      if (loadingToastId) toast.dismiss(loadingToastId)
      setIsStartingCheckout("")
    }
  }

  const handleManageSubscription = async () => {
    let loadingToastId = "stripe-manage-session"
    try {
      if (!isAuthenticated) {
        toast("Please log in to manage your subscription.")
        navigate("/auth/login", { state: { from: "/subscription" } })
        return
      }

      setIsOpeningManage(true)
      toast.loading("Opening secure Stripe subscription portal...", { id: loadingToastId })
      const { response, data } = await apiClient.post("/api/subscription/manage-session", {}, { auth: true })
      if (!response.ok || !data?.success || !data?.url) {
        throw new Error(data?.message || "Unable to open subscription management")
      }
      toast.loading("Redirecting to Stripe portal...", { id: loadingToastId })
      window.location.href = data.url
    } catch (error) {
      console.error("Open manage subscription error:", error)
      toast.error(resolveErrorMessage(error, "Unable to open subscription management"))
    } finally {
      toast.dismiss(loadingToastId)
      setIsOpeningManage(false)
    }
  }

  const handleRenewPreviousPlan = async () => {
    const candidatePlan = orderedPlans.find(
      (plan) =>
        plan.slug === currentSubscription?.planSlug ||
        plan.name?.toLowerCase?.() === currentSubscription?.planName?.toLowerCase?.()
    )

    if (!candidatePlan) {
      toast("Previous plan is unavailable. Please choose any available plan.")
      return
    }

    await handleChoosePlan(candidatePlan)
  }

  if (!isAuthChecking && !canAccessSubscription) {
    return null
  }

  if (isLoadingPlans) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center pt-20">
        <div className="w-full max-w-4xl px-4">
          <div className="h-10 w-52 bg-white/10 rounded-lg animate-pulse mx-auto" />
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-72 bg-white/5 border border-white/10 rounded-2xl animate-pulse" />
            <div className="h-72 bg-white/5 border border-white/10 rounded-2xl animate-pulse" />
            <div className="h-72 bg-white/5 border border-white/10 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
      <div className="absolute inset-0">
        <div className="absolute top-16 left-8 w-64 h-64 bg-violet-500/12 rounded-full blur-3xl" />
        <div className="absolute bottom-8 right-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
      </div>
      <div
        className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
        style={{ backgroundSize: "50px 50px" }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center"
        >
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
            Subscription Plans
          </h1>
          <p className="mt-4 text-gray-300 max-w-2xl mx-auto">
            Choose a monthly plan that fits your hiring journey. You can switch plans as your needs evolve.
          </p>
          {isSubscriptionSyncing && (
            <p className="mt-3 text-xs text-violet-300/90">Syncing your latest subscription status...</p>
          )}
          {isRedirectingToStripe && (
            <p className="mt-2 text-xs text-indigo-200/90">Redirecting you to Stripe securely. Please wait...</p>
          )}
        </motion.div>

        {plans.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-gray-300">
            No subscription plans are available right now.
          </div>
        ) : (
          <>
            {isSubscriptionStatusSyncing ? (
              <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6 animate-pulse">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="h-3 w-36 rounded bg-white/10" />
                    <div className="h-7 w-44 rounded bg-white/10 mt-3" />
                    <div className="h-3 w-52 rounded bg-white/10 mt-3" />
                  </div>
                  <div className="h-7 w-28 rounded-full bg-white/10" />
                </div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="h-3 w-28 rounded bg-white/10" />
                    <div className="h-4 w-24 rounded bg-white/10 mt-2" />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="h-3 w-28 rounded bg-white/10" />
                    <div className="h-4 w-24 rounded bg-white/10 mt-2" />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="h-3 w-20 rounded bg-white/10" />
                    <div className="h-4 w-20 rounded bg-white/10 mt-2" />
                  </div>
                </div>
              </section>
            ) : (
              <>
                {shouldShowResumeCheckoutHint ? (
                  <section className="mt-8 rounded-2xl border border-indigo-300/30 bg-indigo-500/10 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-indigo-100">Continue your subscription setup</p>
                        <p className="text-xs text-indigo-100/80 mt-1">
                          We found a billing profile on your account. Pick a plan below to complete your subscription.
                        </p>
                      </div>
                    </div>
                  </section>
                ) : null}

                {shouldShowRenewHint ? (
                  <section className="mt-8 rounded-2xl border border-sky-300/30 bg-sky-500/10 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-sky-100">Renew your previous plan</p>
                        <p className="text-xs text-sky-100/80 mt-1">
                          Your last plan was <span className="font-medium">{currentSubscription?.planName || "a previous plan"}</span>.
                        </p>
                      </div>
                      <Button
                        type="button"
                        onClick={handleRenewPreviousPlan}
                        disabled={isRedirectingToStripe}
                        className="bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white"
                      >
                        {isStartingCheckout ? "Redirecting to checkout..." : "Renew Previous Plan"}
                      </Button>
                    </div>
                  </section>
                ) : null}

                {!hasBlockingSubscriptionStatus && hasUsedTrial ? (
                  <section className="mt-8 rounded-2xl border border-amber-300/30 bg-amber-500/10 p-5 sm:p-6">
                    <p className="text-sm font-semibold text-amber-100">Free trial already used</p>
                    <p className="text-xs text-amber-100/80 mt-1">
                      You can still subscribe to any paid plan below.
                    </p>
                  </section>
                ) : null}

                {(isActiveSubscriptionStatus || isManageOnlySubscriptionStatus) && currentSubscription?.planName ? (
                  <section className="mt-8 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-emerald-200/90">Current Subscription</p>
                        <h3 className="text-xl font-semibold text-white mt-1">{currentSubscription.planName}</h3>
                        <p className="text-[11px] text-emerald-200/80 mt-1">
                          Last synced: {formatDateTimeWithTime(currentSubscription.updatedAt)}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                        isCancelScheduled
                          ? "border-amber-300/40 bg-amber-400/15 text-amber-100"
                          : "border-emerald-300/40 bg-emerald-400/15 text-emerald-100"
                      }`}>
                        {statusLabel}
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="text-[11px] text-gray-400">Billing period starts</p>
                        <p className="text-sm text-white mt-1">{formatDateTime(currentSubscription.currentPeriodStart)}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="text-[11px] text-gray-400">Billing period ends</p>
                        <p className="text-sm text-white mt-1">{formatDateTime(currentSubscription.currentPeriodEnd)}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="text-[11px] text-gray-400">Auto renew</p>
                        <p className="text-sm text-white mt-1">
                          {currentSubscription.cancelAtPeriodEnd ? "Off (scheduled to cancel)" : "On"}
                        </p>
                      </div>
                    </div>
                    {normalizedSubscriptionStatus === "trialing" ? (
                      <div className="mt-4 rounded-xl border border-indigo-300/30 bg-indigo-500/10 p-3 text-sm text-indigo-100">
                        Trial active until {formatDateTime(currentSubscription.trialEnd || currentSubscription.currentPeriodEnd)}.
                        If not canceled, billing starts automatically after trial.
                      </div>
                    ) : null}
                    {isManageOnlySubscriptionStatus ? (
                      <div className="mt-4 rounded-xl border border-amber-300/30 bg-amber-500/10 p-3 text-sm text-amber-100">
                        This subscription requires action before access is restored. Open Stripe portal to update payment details.
                      </div>
                    ) : null}
                    {hasBlockingSubscriptionStatus ? (
                      <div className="mt-4">
                        <Button
                          type="button"
                          onClick={handleManageSubscription}
                          disabled={isOpeningManage}
                          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                        >
                          {isOpeningManage ? "Opening..." : "Manage Subscription"}
                        </Button>
                      </div>
                    ) : null}
                  </section>
                ) : null}
              </>
            )}

            {!hasBlockingSubscriptionStatus ? (
              <>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
              {orderedPlans.map((plan, index) => {
                const Icon = PLAN_ICONS[plan.slug] || Sparkles
                const isCurrentSubscribedPlan = currentSubscribedPlanName === plan.name
                const isCheckoutLoading = isStartingCheckout === plan.slug
                const isTrialEligiblePlan =
                  Boolean(plan?.trialEnabled) &&
                  Number(plan?.trialDays || 0) > 0 &&
                  !hasUsedTrial &&
                  !hasBlockingSubscriptionStatus
                return (
                  <motion.article
                    key={plan.slug || plan.name}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.08 }}
                    className={`rounded-2xl border p-6 backdrop-blur-sm transition-all h-full flex flex-col ${
                      plan.isFeatured
                        ? "border-violet-400/60 bg-violet-500/10 shadow-[0_12px_40px_rgba(124,58,237,0.22)]"
                        : "border-white/10 bg-white/5"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4 min-h-[58px]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-violet-300" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-xl font-semibold text-white">{plan.name}</h2>
                          <p className="text-xs text-gray-400 line-clamp-2">{plan.description || "Monthly plan"}</p>
                        </div>
                      </div>
                      {plan.isFeatured && (
                        <span className="text-[11px] px-2 py-1 rounded-full bg-violet-500/25 text-violet-200 border border-violet-400/40 whitespace-nowrap">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <div className="mt-6">
                      <p className="text-4xl font-bold text-white">
                        {formatPrice(plan.monthlyPrice, plan.currency)}
                        <span className="text-sm font-medium text-gray-400"> / month</span>
                      </p>
                      {plan?.trialEnabled && Number(plan?.trialDays || 0) > 0 ? (
                        <p className="text-xs text-indigo-200 mt-2">
                          {Number(plan.trialDays)}-day free trial available
                        </p>
                      ) : null}
                    </div>

                    <ul className="mt-6 space-y-3 flex-1">
                      {plan.services?.map((service) => (
                        <li key={service} className="flex items-start gap-2 text-gray-200 text-sm">
                          <Check className="w-4 h-4 mt-0.5 text-emerald-300 shrink-0" />
                          <span>{service}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 pt-1">
                      <Button
                        type="button"
                        onClick={() =>
                          hasBlockingSubscriptionStatus
                            ? handleManageSubscription()
                            : isTrialEligiblePlan
                              ? setTrialModalPlan(plan)
                              : handleChoosePlan(plan)
                        }
                        disabled={isRedirectingToStripe || isCheckoutLoading || (isOpeningManage && hasBlockingSubscriptionStatus)}
                        className={`w-full ${
                          isCurrentSubscribedPlan
                            ? "bg-emerald-500 hover:bg-emerald-600"
                            : "bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600"
                        } text-white`}
                      >
                        {isCheckoutLoading
                          ? "Redirecting to checkout..."
                          : isOpeningManage && hasBlockingSubscriptionStatus
                            ? "Opening portal..."
                          : hasBlockingSubscriptionStatus && isCurrentSubscribedPlan
                            ? "Manage Subscription"
                          : isTrialEligiblePlan
                            ? `Start ${Number(plan.trialDays || 0)}-Day Free Trial`
                          : isCurrentSubscribedPlan
                            ? "Current Plan"
                            : hasBlockingSubscriptionStatus
                              ? "Manage Existing Plan"
                              : `Choose ${plan.name}`}
                      </Button>
                    </div>
                    <p className="text-xs text-gray-500 mt-3 min-h-[16px]">
                      {isCurrentSubscribedPlan
                        ? "This is your active subscription."
                        : hasBlockingSubscriptionStatus
                          ? "Please manage your existing subscription in Stripe."
                        : isTrialEligiblePlan
                          ? "No charge now. Billing starts after trial unless canceled."
                        : "You can switch plans any time."}
                    </p>
                  </motion.article>
                )
              })}
            </div>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6 overflow-x-auto">
                <h3 className="text-lg font-semibold text-white mb-4">Feature Comparison</h3>
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="text-gray-400 border-b border-white/10">
                      <th className="text-left pb-3 pr-4 w-[40%]">Feature</th>
                      {orderedPlans.map((plan) => (
                        <th key={`${plan.slug}-header`} className="text-center pb-3 px-2">{plan.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-gray-200">
                    {comparisonRows.map((row) => (
                      <tr key={row.label} className="border-b border-white/5 last:border-0">
                        <td className="py-4 pr-4 text-gray-300">{row.label}</td>
                        {orderedPlans.map((plan) => (
                          <td key={`${row.label}-${plan.slug}`} className="py-4 px-2 text-center align-middle">
                            {row[plan.slug] ? (
                              <Check className="w-4 h-4 text-emerald-300 inline-block" />
                            ) : (
                              <span className="text-gray-500">-</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <aside className="space-y-4 lg:sticky lg:top-24">
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                  <p className="text-xs text-emerald-200">
                    You are currently on <span className="font-semibold">{currentPlanLabel}</span>.
                  </p>
                  {currentSubscription?.status ? (
                    <div className="mt-2">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                        isCancelScheduled
                          ? "border-amber-300/40 bg-amber-400/15 text-amber-100"
                          : "border-emerald-300/40 bg-emerald-400/15 text-emerald-100"
                      }`}>
                        Status: {statusLabel}
                      </span>
                    </div>
                  ) : null}
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
                  <h3 className="text-lg font-semibold text-white">Why Choose Innovent</h3>
                  <ul className="mt-5 space-y-4">
                    <li className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-violet-300 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-white">Verified process</p>
                        <p className="text-xs text-gray-400">Structured plan execution and transparent tracking.</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <Headphones className="w-5 h-5 text-violet-300 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-white">Real support</p>
                        <p className="text-xs text-gray-400">Human support with escalation for premium subscribers.</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <BadgeCheck className="w-5 h-5 text-violet-300 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-white">Outcome-focused</p>
                        <p className="text-xs text-gray-400">Designed to increase qualified match quality, not just volume.</p>
                      </div>
                    </li>
                  </ul>
                </div>
              </aside>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center text-sm text-gray-300">No hidden fees</div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center text-sm text-gray-300">Cancel anytime</div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center text-sm text-gray-300">Secure billing-ready flow</div>
            </div>

            </>
            ) : null}
            <section className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
              <h3 className="text-lg font-semibold text-white">Frequently Asked Questions</h3>
              <div className="mt-5 space-y-4">
                {faqItems.map((item, index) => {
                  const isOpen = openFaqIndex === index
                  return (
                    <div key={item.q} className="rounded-xl border border-white/10 bg-gray-900/40 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
                      >
                        <span className="text-sm font-medium text-white">{item.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-violet-300 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4">
                          <p className="text-sm text-gray-400">{item.a}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          </>
        )}
      </div>

      {trialModalPlan ? (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-gray-900 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-indigo-300">Free Trial</p>
                <h3 className="text-xl font-semibold text-white mt-1">
                  {Number(trialModalPlan.trialDays || 0)}-day trial for {trialModalPlan.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrialModalPlan(null)}
                disabled={isRedirectingToStripe}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-gray-300">
              <p>You will enter payment details now, but no money is charged during the trial period.</p>
              <p>
                If you do not cancel before trial ends, subscription billing starts automatically at{" "}
                {formatPrice(trialModalPlan.monthlyPrice, trialModalPlan.currency)}/month.
              </p>
              <p>You can cancel anytime from Manage Subscription in Stripe portal.</p>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                onClick={() => setTrialModalPlan(null)}
                disabled={isRedirectingToStripe}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
              >
                Not now
              </Button>
              <Button
                type="button"
                disabled={isRedirectingToStripe}
                onClick={async () => {
                  const selectedPlan = trialModalPlan
                  setTrialModalPlan(null)
                  await handleChoosePlan(selectedPlan, { useTrial: true })
                }}
                className="bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white"
              >
                {isStartingCheckout ? "Redirecting..." : "Continue to Trial Checkout"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default SubscriptionPage
