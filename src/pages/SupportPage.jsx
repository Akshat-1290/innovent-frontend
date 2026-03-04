import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { HelpCircle, PlusCircle, MessageSquare, ExternalLink } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-hot-toast"
import { apiClient } from "@/lib/apiClient"
import { Button } from "@/components/ui/button"

const SUPPORT_CATEGORIES = [
  { value: "subscription", label: "Subscription" },
  { value: "services", label: "Services" },
  { value: "billing", label: "Billing" },
  { value: "technical", label: "Technical" },
  { value: "account", label: "Account" },
  { value: "profile", label: "Profile" },
  { value: "other", label: "Other" },
]

const STATUS_STYLES = {
  open: "border-emerald-300/40 bg-emerald-500/15 text-emerald-100",
  in_progress: "border-amber-300/40 bg-amber-500/15 text-amber-100",
  resolved: "border-sky-300/40 bg-sky-500/15 text-sky-100",
  closed: "border-rose-300/40 bg-rose-500/15 text-rose-100",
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

const SupportPage = () => {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [tickets, setTickets] = useState([])
  const [attachment, setAttachment] = useState(null)
  const [form, setForm] = useState({
    category: "services",
    subject: "",
    description: "",
  })

  const sortedTickets = useMemo(
    () =>
      [...tickets].sort((a, b) => {
        const aTime = new Date(a?.lastMessageAt || a?.updatedAt || 0).getTime()
        const bTime = new Date(b?.lastMessageAt || b?.updatedAt || 0).getTime()
        return bTime - aTime
      }),
    [tickets]
  )

  const loadTickets = async () => {
    try {
      setIsLoading(true)
      const { response, data } = await apiClient.get("/api/support/tickets", { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch support tickets")
      }
      setTickets(Array.isArray(data.tickets) ? data.tickets : [])
    } catch (error) {
      console.error("Load support tickets error:", error)
      toast.error(error.message || "Unable to load support tickets")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTickets()
  }, [])

  const handleCreateTicket = async (event) => {
    event.preventDefault()
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("category", form.category)
      formData.append("subject", form.subject.trim())
      formData.append("description", form.description.trim())
      if (attachment) formData.append("attachment", attachment)

      const { response, data } = await apiClient.post("/api/support/tickets", formData, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to create ticket")
      }

      toast.success("Support ticket created")
      setForm({ category: "services", subject: "", description: "" })
      setAttachment(null)
      await loadTickets()
    } catch (error) {
      console.error("Create support ticket error:", error)
      toast.error(error.message || "Unable to create support ticket")
    } finally {
      setIsSubmitting(false)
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
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-3xl font-bold text-white">Support Center</h1>
              <p className="text-gray-300 mt-2">Create and track your support tickets in one place.</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-violet-300/25 bg-violet-500/10 px-3 py-2 text-sm text-violet-100">
              <HelpCircle className="w-4 h-4" />
              User Support
            </div>
          </div>
        </motion.div>

        <section className="mt-6 grid grid-cols-1 lg:grid-cols-5 gap-6">
          <article className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-lg font-semibold text-white inline-flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-violet-300" />
              Create Ticket
            </h2>
            <form className="mt-4 space-y-3" onSubmit={handleCreateTicket}>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Category</label>
                <select
                  className="w-full rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                >
                  {SUPPORT_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Subject</label>
                <input
                  className="w-full rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                  placeholder="Briefly describe your issue"
                  value={form.subject}
                  onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                  maxLength={160}
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Description</label>
                <textarea
                  className="w-full min-h-36 rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                  placeholder="Explain what happened, expected behavior, and any important context."
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  maxLength={6000}
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Attachment (PDF only, optional)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="w-full rounded-lg border border-white/10 bg-gray-900/70 text-gray-300 px-3 py-2 text-sm"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    setAttachment(file)
                  }}
                />
                {attachment ? <p className="text-xs text-violet-200 mt-1">{attachment.name}</p> : null}
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
              >
                {isSubmitting ? "Creating..." : "Create Ticket"}
              </Button>
            </form>
          </article>

          <article className="lg:col-span-3 rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-white inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-violet-300" />
                Your Tickets
              </h2>
              <p className="text-xs text-gray-400">{tickets.length} total</p>
            </div>

            {isLoading ? (
              <div className="mt-4 space-y-3 animate-pulse">
                <div className="h-20 rounded-xl border border-white/10 bg-gray-900/40" />
                <div className="h-20 rounded-xl border border-white/10 bg-gray-900/40" />
                <div className="h-20 rounded-xl border border-white/10 bg-gray-900/40" />
              </div>
            ) : sortedTickets.length === 0 ? (
              <div className="mt-4 rounded-xl border border-white/10 bg-gray-900/40 p-4">
                <p className="text-sm text-gray-300">No support tickets yet. Create your first ticket from the left panel.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3 max-h-[38rem] overflow-y-auto -mr-3 pr-3 [scrollbar-width:thin] [scrollbar-color:rgba(167,139,250,0.55)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-violet-300/50 hover:[&::-webkit-scrollbar-thumb]:bg-violet-300/70">
                {sortedTickets.map((ticket) => (
                  <button
                    key={ticket._id}
                    type="button"
                    onClick={() => navigate(`/support/${ticket._id}`)}
                    className="w-full text-left rounded-xl border border-white/10 bg-gray-900/35 p-4 hover:bg-gray-900/55 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-violet-200">{ticket.ticketNumber}</p>
                        <p className="text-white font-semibold mt-1">{ticket.subject}</p>
                        <p className="text-xs text-gray-300 mt-2 line-clamp-2">
                          {ticket.latestMessagePreview || ticket.description}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] px-2 py-1 rounded-full border ${
                          STATUS_STYLES[ticket.status] || STATUS_STYLES.open
                        }`}
                      >
                        {String(ticket.status || "open").replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                      <span>Category: {String(ticket.category || "other").replaceAll("_", " ")}</span>
                      <span>{formatDate(ticket.lastMessageAt)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </article>
        </section>

        <div className="mt-6">
          <a
            href="mailto:support@innoventsystems.com"
            className="inline-flex items-center gap-2 text-sm text-violet-200 hover:text-violet-100"
          >
            <ExternalLink className="w-4 h-4" />
            Need urgent help? Email support
          </a>
        </div>
      </div>
    </div>
  )
}

export default SupportPage
