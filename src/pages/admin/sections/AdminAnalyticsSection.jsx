import { TabsContent } from "@/components/ui/tabs"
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

const monthlyGrowthMock = [
  { month: "Oct", users: 42, paid: 16, revenue: 1200 },
  { month: "Nov", users: 55, paid: 24, revenue: 1900 },
  { month: "Dec", users: 67, paid: 31, revenue: 2600 },
  { month: "Jan", users: 79, paid: 39, revenue: 3400 },
  { month: "Feb", users: 92, paid: 48, revenue: 4300 },
  { month: "Mar", users: 108, paid: 57, revenue: 5200 },
]

const planPopularityMock = [
  { name: "Basic", value: 26, fill: "#60a5fa" },
  { name: "Pro", value: 43, fill: "#818cf8" },
  { name: "Premium", value: 31, fill: "#34d399" },
]

const supportStatusMock = [
  { name: "Open", count: 14 },
  { name: "In Progress", count: 19 },
  { name: "Resolved", count: 52 },
]

const subscriptionStatusMock = [
  { name: "Active", count: 428 },
  { name: "Trialing", count: 184 },
  { name: "Past Due", count: 22 },
  { name: "Unpaid", count: 11 },
  { name: "Canceled", count: 93 },
]

const serviceDeliveryMock = [
  { name: "Jobs Matched", count: 284 },
  { name: "Applications", count: 163 },
  { name: "Resume Updates", count: 74 },
]

const serviceQualityMock = [
  { name: "Avg apps / paid user", value: 2.4 },
  { name: "Avg matches / paid user", value: 4.8 },
  { name: "Support resolution rate", value: 78 },
  { name: "Avg first response (hrs)", value: 5.2 },
]

const analyticsCardsMock = [
  { label: "Total Users", value: "1,284", note: "All registered accounts" },
  { label: "Paid Users", value: "612", note: "Active + Trialing" },
  { label: "Active Users", value: "428", note: "Currently active subscriptions" },
  { label: "Trialing Users", value: "184", note: "In free trial period" },
  { label: "Conversion Rate", value: "47.7%", note: "Users to paid plans" },
  { label: "Monthly Churn", value: "6.8%", note: "Resolved from status changes" },
  { label: "ARPU", value: "$82.4", note: "Avg revenue per paid user" },
  { label: "MTD Revenue", value: "$52,400", note: "Current month estimate" },
  { label: "Open Tickets", value: "14", note: "Needs action from support/admin" },
  { label: "Resolved Tickets", value: "52", note: "Resolved in current period" },
]

export default function AdminAnalyticsSection() {
  return (
    <TabsContent value="analytics">
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-300/30 bg-amber-500/10 p-4">
          <p className="text-sm text-amber-100">
            Analytics UI preview mode: charts use mock data right now. Once approved, we will wire backend aggregations.
          </p>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {analyticsCardsMock.map((item) => (
            <article key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-gray-400">{item.label}</p>
              <p className="text-3xl font-bold text-white mt-2">{item.value}</p>
              <p className="text-xs text-gray-400 mt-2">{item.note}</p>
            </article>
          ))}
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <article className="xl:col-span-2 rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">User + Paid Growth (Monthly)</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyGrowthMock}>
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
            </div>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Plan Popularity</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={planPopularityMock} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={92} label>
                    {planPopularityMock.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid #334155",
                      borderRadius: "10px",
                      color: "#e2e8f0",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Support Tickets By Status</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={supportStatusMock}>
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
            </div>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Service Delivery Snapshot</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceDeliveryMock}>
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
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Subscription Status Distribution</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subscriptionStatusMock}>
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
            </div>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-white font-semibold mb-3">Operational Quality Metrics</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceQualityMock} layout="vertical" margin={{ left: 24 }}>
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
            </div>
          </article>
        </section>
      </div>
    </TabsContent>
  )
}
