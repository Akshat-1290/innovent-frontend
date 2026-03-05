import { useCallback, useEffect, useMemo, useState } from "react"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { RefreshCcw } from "lucide-react"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"

const EMPTY_ANALYTICS = {
  kpis: {
    totalUsers: null,
    paidUsers: null,
    activeUsers: null,
    trialingUsers: null,
    conversionRate: null,
    monthlyChurnRate: null,
    arpu: null,
    mtdRevenue: null,
    openTickets: null,
    resolvedTickets: null,
  },
  charts: {
    monthlyGrowth: [],
    planPopularity: [],
    supportStatus: [],
    serviceDelivery: [],
    subscriptionStatus: [],
    serviceQuality: [],
  },
}

const isNumber = (value) => Number.isFinite(Number(value))
const numberOrNA = (value) =>
  isNumber(value) ? Number(value).toLocaleString("en-US") : "Not available"
const currencyOrNA = (value) =>
  isNumber(value)
    ? `$${Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 })}`
    : "Not available"
const percentageOrNA = (value) =>
  isNumber(value) ? `${Number(value).toFixed(1)}%` : "Not available"
const hasData = (rows) => Array.isArray(rows) && rows.length > 0

const pieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, value }) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55
  const x = cx + radius * Math.cos((-midAngle * Math.PI) / 180)
  const y = cy + radius * Math.sin((-midAngle * Math.PI) / 180)
  return (
    <text x={x} y={y} fill="#e2e8f0" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
      {`${value} (${(percent * 100).toFixed(0)}%)`}
    </text>
  )
}

export default function AdminAnalyticsSection() {
  const [analyticsData, setAnalyticsData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasLiveData, setHasLiveData] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const loadAnalytics = useCallback(async () => {
    try {
      setIsLoading(true)
      setErrorMessage("")
      const { response, data } = await apiClient.get("/api/admin/analytics/overview", { auth: true })
      if (!response.ok || !data?.success || !data?.analytics) {
        throw new Error(data?.message || "Unable to fetch analytics")
      }
      setAnalyticsData(data.analytics)
      setHasLiveData(true)
    } catch (error) {
      console.error("Admin analytics fetch error:", error)
      setAnalyticsData(null)
      setHasLiveData(false)
      setErrorMessage(error?.message || "Unable to load analytics right now.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  const analytics = analyticsData || EMPTY_ANALYTICS
  const charts = analytics?.charts || EMPTY_ANALYTICS.charts
  const kpis = analytics?.kpis || EMPTY_ANALYTICS.kpis

  const analyticsCards = useMemo(
    () => [
      { label: "Total Users", value: numberOrNA(kpis.totalUsers), note: "All registered accounts" },
      { label: "Paid Users", value: numberOrNA(kpis.paidUsers), note: "Active + Trialing" },
      { label: "Active Users", value: numberOrNA(kpis.activeUsers), note: "Currently active subscriptions" },
      { label: "Trialing Users", value: numberOrNA(kpis.trialingUsers), note: "In free trial period" },
      { label: "Conversion Rate", value: percentageOrNA(kpis.conversionRate), note: "Users to paid plans" },
      { label: "Monthly Churn", value: percentageOrNA(kpis.monthlyChurnRate), note: "Canceled over last 30 days" },
      { label: "ARPU", value: currencyOrNA(kpis.arpu), note: "Avg revenue per paid user" },
      { label: "MTD Revenue", value: currencyOrNA(kpis.mtdRevenue), note: "Current month estimate" },
      { label: "Open Tickets", value: numberOrNA(kpis.openTickets), note: "Needs action from support/admin" },
      { label: "Resolved Tickets", value: numberOrNA(kpis.resolvedTickets), note: "Resolved in current period" },
    ],
    [kpis]
  )

  return (
    <TabsContent value="analytics">
      <div className="space-y-6">
        <div
          className={`rounded-xl p-4 border ${
            hasLiveData
              ? "border-emerald-300/30 bg-emerald-500/10"
              : "border-amber-300/30 bg-amber-500/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-sm ${hasLiveData ? "text-emerald-100" : "text-amber-100"}`}>
              {isLoading && !analyticsData
                ? "Loading analytics data..."
                : hasLiveData
                ? "Live analytics data is loaded from backend."
                : "Live analytics data is unavailable right now."}
            </p>
            <Button
              type="button"
              onClick={loadAnalytics}
              disabled={isLoading}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
            >
              <RefreshCcw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              {isLoading ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
          {errorMessage ? <p className="mt-3 text-xs text-amber-200">{errorMessage}</p> : null}
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {analyticsCards.map((item) => (
            <article key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-gray-400">{item.label}</p>
              <p className="text-3xl font-bold text-white mt-2">
                {isLoading && !analyticsData ? "Loading..." : item.value}
              </p>
              <p className="text-xs text-gray-400 mt-2">{item.note}</p>
            </article>
          ))}
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <article className="xl:col-span-2 rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">User + Paid Growth (Monthly)</h3>
            <div className="h-72">
              {hasData(charts.monthlyGrowth) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.monthlyGrowth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="month" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="users" stroke="#60a5fa" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="paid" stroke="#34d399" strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full grid place-items-center text-sm text-gray-400">Not available</div>
              )}
            </div>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Plan Popularity</h3>
            <div className="h-72">
              {hasData(charts.planPopularity) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.planPopularity}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={92}
                      labelLine={false}
                      label={pieLabel}
                    >
                      {charts.planPopularity.map((entry, index) => (
                        <Cell
                          key={`${entry?.name || "plan"}-${index}`}
                          fill={entry?.fill || ["#60a5fa", "#818cf8", "#34d399", "#f59e0b"][index % 4]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [value, name]}
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                      }}
                      itemStyle={{ color: "#e2e8f0" }}
                      labelStyle={{ color: "#cbd5e1" }}
                    />
                    <Legend wrapperStyle={{ color: "#cbd5e1" }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full grid place-items-center text-sm text-gray-400">Not available</div>
              )}
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Support Tickets By Status</h3>
            <div className="h-72">
              {hasData(charts.supportStatus) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.supportStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Bar dataKey="count" fill="#818cf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full grid place-items-center text-sm text-gray-400">Not available</div>
              )}
            </div>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Service Delivery Snapshot</h3>
            <div className="h-72">
              {hasData(charts.serviceDelivery) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.serviceDelivery}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Bar dataKey="count" fill="#34d399" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full grid place-items-center text-sm text-gray-400">Not available</div>
              )}
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Subscription Status Distribution</h3>
            <div className="h-72">
              {hasData(charts.subscriptionStatus) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.subscriptionStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Bar dataKey="count" fill="#60a5fa" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full grid place-items-center text-sm text-gray-400">Not available</div>
              )}
            </div>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Operational Quality Metrics</h3>
            <div className="h-72">
              {hasData(charts.serviceQuality) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.serviceQuality} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis type="number" stroke="#94a3b8" />
                    <YAxis dataKey="name" type="category" stroke="#94a3b8" width={170} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                      }}
                    />
                    <Bar dataKey="value" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full grid place-items-center text-sm text-gray-400">Not available</div>
              )}
            </div>
          </article>
        </section>
      </div>
    </TabsContent>
  )
}
