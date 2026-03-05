import { useEffect, useMemo, useState } from "react"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/apiClient"
import { toast } from "react-hot-toast"
import { ArrowLeft, ExternalLink, MessageSquareText, RefreshCcw, UserRound } from "lucide-react"

const STATUS_BADGE = {
  open: "border-emerald-300/30 bg-emerald-500/10 text-emerald-100",
  in_progress: "border-amber-300/30 bg-amber-500/10 text-amber-100",
  resolved: "border-sky-300/30 bg-sky-500/10 text-sky-100",
}

const PRIORITY_BADGE = {
  low: "border-gray-300/30 bg-gray-500/10 text-gray-100",
  normal: "border-violet-300/30 bg-violet-500/10 text-violet-100",
  high: "border-orange-300/30 bg-orange-500/10 text-orange-100",
  urgent: "border-rose-300/30 bg-rose-500/10 text-rose-100",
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

const parseLinksInput = (value) =>
  String(value || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split("|")
      if (rest.length === 0) return { label: "Open link", url: label.trim() }
      return {
        label: label.trim() || "Open link",
        url: rest.join("|").trim(),
      }
    })
    .filter((item) => item.url)

export default function AdminSupportSection({
  selectedTicketId = "",
  navigateToSupportList,
  navigateToSupportTicket,
  navigateToUserProfile,
}) {
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [tickets, setTickets] = useState([])
  const [ticket, setTicket] = useState(null)
  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    priority: "all",
    category: "all",
  })
  const [adminMessage, setAdminMessage] = useState("")
  const [adminLinksInput, setAdminLinksInput] = useState("")
  const [ticketStatus, setTicketStatus] = useState("open")
  const [ticketPriority, setTicketPriority] = useState("normal")

  const listQuery = useMemo(() => {
    const params = new URLSearchParams()
    if (filters.search.trim()) params.set("search", filters.search.trim())
    if (filters.status !== "all") params.set("status", filters.status)
    if (filters.priority !== "all") params.set("priority", filters.priority)
    if (filters.category !== "all") params.set("category", filters.category)
    return params.toString()
  }, [filters])

  const loadTickets = async () => {
    try {
      setIsLoading(true)
      const endpoint = listQuery ? `/api/admin/support/tickets?${listQuery}` : "/api/admin/support/tickets"
      const { response, data } = await apiClient.get(endpoint, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch support tickets")
      }
      setTickets(Array.isArray(data.tickets) ? data.tickets : [])
    } catch (error) {
      console.error("Admin support list error:", error)
      toast.error(error.message || "Unable to fetch support tickets")
    } finally {
      setIsLoading(false)
    }
  }

  const loadTicketDetail = async () => {
    if (!selectedTicketId) return
    try {
      setIsLoading(true)
      const { response, data } = await apiClient.get(`/api/admin/support/tickets/${selectedTicketId}`, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to fetch support ticket")
      }
      setTicket(data.ticket || null)
      setTicketStatus(String(data?.ticket?.status || "open"))
      setTicketPriority(String(data?.ticket?.priority || "normal"))
    } catch (error) {
      console.error("Admin support detail error:", error)
      toast.error(error.message || "Unable to fetch support ticket")
      navigateToSupportList()
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (selectedTicketId) {
      loadTicketDetail()
      return
    }
    loadTickets()
  }, [selectedTicketId, listQuery])

  const handlePostAdminMessage = async () => {
    if (!selectedTicketId) return
    try {
      const links = parseLinksInput(adminLinksInput)
      if (!adminMessage.trim() && links.length === 0) {
        toast.error("Message text or links are required")
        return
      }
      setIsSaving(true)
      const { response, data } = await apiClient.post(
        `/api/admin/support/tickets/${selectedTicketId}/messages`,
        { text: adminMessage.trim(), links },
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to send admin update")
      }
      toast.success("Admin update sent")
      setAdminMessage("")
      setAdminLinksInput("")
      await loadTicketDetail()
    } catch (error) {
      console.error("Admin support message error:", error)
      toast.error(error.message || "Unable to send admin update")
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdateTicketMeta = async () => {
    if (!selectedTicketId) return
    try {
      setIsSaving(true)
      const { response, data } = await apiClient.patch(
        `/api/admin/support/tickets/${selectedTicketId}`,
        { status: ticketStatus, priority: ticketPriority },
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to update ticket")
      }
      toast.success("Ticket updated")
      await loadTicketDetail()
    } catch (error) {
      console.error("Admin support ticket update error:", error)
      toast.error(error.message || "Unable to update ticket")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <TabsContent value="support">
      {!selectedTicketId ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
              <input
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search ticket, user, email..."
                className="lg:col-span-2 rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
              />
              <select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                className="rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
              >
                <option value="all">All status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
              <select
                value={filters.priority}
                onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
                className="rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
              >
                <option value="all">All priority</option>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <select
                value={filters.category}
                onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                className="rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
              >
                <option value="all">All category</option>
                <option value="subscription">Subscription</option>
                <option value="services">Services</option>
                <option value="billing">Billing</option>
                <option value="technical">Technical</option>
                <option value="account">Account</option>
                <option value="profile">Profile</option>
                <option value="other">Other</option>
              </select>
              <div className="flex items-center justify-end">
                <Button
                  type="button"
                  onClick={loadTickets}
                  className="bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-2"
                >
                  <RefreshCcw className="w-4 h-4" />
                  Refresh
                </Button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-28 rounded-xl border border-white/10 bg-white/5" />
              <div className="h-28 rounded-xl border border-white/10 bg-white/5" />
              <div className="h-28 rounded-xl border border-white/10 bg-white/5" />
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-gray-300">
              No support tickets found for current filters.
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((item) => (
                <article key={item._id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div>
                      <p className="text-xs text-violet-200">{item.ticketNumber}</p>
                      <p className="text-lg font-semibold text-white mt-1">{item.subject}</p>
                      <p className="text-sm text-gray-300 mt-1 line-clamp-2">
                        {item.latestMessagePreview || item.description}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        User: {item?.user?.name || "Unknown"} ({item?.user?.email || "N/A"})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`text-[11px] px-2 py-1 rounded-full border ${
                          STATUS_BADGE[item.status] || STATUS_BADGE.open
                        }`}
                      >
                        {String(item.status || "open").replaceAll("_", " ")}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-1 rounded-full border ${
                          PRIORITY_BADGE[item.priority] || PRIORITY_BADGE.normal
                        }`}
                      >
                        {String(item.priority || "normal")}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => navigateToSupportTicket(item._id)}
                      className="bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-300/30"
                    >
                      Open Ticket
                    </Button>
                    {item?.user?._id ? (
                      <Button
                        type="button"
                        onClick={() => navigateToUserProfile(item.user._id)}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/15 inline-flex items-center gap-2"
                      >
                        <UserRound className="w-4 h-4" />
                        Open User
                      </Button>
                    ) : null}
                    <span className="text-xs text-gray-400 ml-auto">
                      Last update: {formatDateTime(item.lastMessageAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              onClick={navigateToSupportList}
              className="bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Tickets
            </Button>
            <Button
              type="button"
              onClick={loadTicketDetail}
              className="bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-2"
            >
              <RefreshCcw className="w-4 h-4" />
              Refresh
            </Button>
          </div>

          {isLoading || !ticket ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-28 rounded-xl border border-white/10 bg-white/5" />
              <div className="h-96 rounded-xl border border-white/10 bg-white/5" />
            </div>
          ) : (
            <>
              <article className="rounded-xl border border-white/10 bg-white/5 p-5">
                <p className="text-xs text-violet-200">{ticket.ticketNumber}</p>
                <h3 className="text-2xl font-semibold text-white mt-1">{ticket.subject}</h3>
                <p className="text-sm text-gray-300 mt-2">{ticket.description}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span
                    className={`text-[11px] px-2 py-1 rounded-full border ${
                      STATUS_BADGE[ticket.status] || STATUS_BADGE.open
                    }`}
                  >
                    {String(ticket.status || "open").replaceAll("_", " ")}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-1 rounded-full border ${
                      PRIORITY_BADGE[ticket.priority] || PRIORITY_BADGE.normal
                    }`}
                  >
                    {String(ticket.priority || "normal")}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-3">
                  User: {ticket?.user?.name || "Unknown"} ({ticket?.user?.email || "N/A"})
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ticket?.user?._id ? (
                    <Button
                      type="button"
                      onClick={() => navigateToUserProfile(ticket.user._id)}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/15 inline-flex items-center gap-2"
                    >
                      <UserRound className="w-4 h-4" />
                      Open User Profile
                    </Button>
                  ) : null}
                </div>
              </article>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <article className="xl:col-span-2 rounded-xl border border-white/10 bg-white/5 p-5">
                  <h4 className="text-white font-semibold">Conversation</h4>
                  <div className="mt-4 space-y-3 max-h-[32rem] overflow-y-auto -mr-3 pr-3 [scrollbar-width:thin] [scrollbar-color:rgba(167,139,250,0.55)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-violet-300/50 hover:[&::-webkit-scrollbar-thumb]:bg-violet-300/70">
                    {(ticket.messages || []).map((message, index) => {
                      const isAdmin = String(message.actorType || "").toLowerCase() === "admin"
                      return (
                        <article
                          key={`${message.createdAt || "msg"}-${index}`}
                          className={`rounded-xl border p-4 ${
                            isAdmin
                              ? "border-violet-300/30 bg-violet-500/10"
                              : "border-sky-300/30 bg-sky-500/10"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[11px] px-2 py-0.5 rounded-full border ${
                                  isAdmin
                                    ? "border-violet-300/35 bg-violet-500/20 text-violet-100"
                                    : "border-sky-300/35 bg-sky-500/20 text-sky-100"
                                }`}
                              >
                                {isAdmin ? "Admin Team" : "User"}
                              </span>
                              <p className="text-sm font-semibold text-white">
                                {message.actorName || (isAdmin ? "Admin" : "User")}
                              </p>
                            </div>
                            <p className="text-xs text-gray-300">{formatDateTime(message.createdAt)}</p>
                          </div>
                          {message.text ? <p className="text-sm text-gray-100 mt-2 whitespace-pre-wrap">{message.text}</p> : null}
                          {(message.links || []).length > 0 ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(message.links || []).map((link, linkIndex) => (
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
                            </div>
                          ) : null}
                        </article>
                      )
                    })}
                  </div>
                </article>

                <article className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-4">
                  <h4 className="text-white font-semibold">Admin Actions</h4>
                  <div>
                    <label className="block text-xs text-gray-300 mb-1">Status</label>
                    <select
                      value={ticketStatus}
                      onChange={(e) => setTicketStatus(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-300 mb-1">Priority</label>
                    <select
                      value={ticketPriority}
                      onChange={(e) => setTicketPriority(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                    >
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <Button
                    type="button"
                    onClick={handleUpdateTicketMeta}
                    disabled={isSaving}
                    className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/15"
                  >
                    Save Status / Priority
                  </Button>

                  <div className="pt-3 border-t border-white/10">
                    <h5 className="text-sm font-medium text-white inline-flex items-center gap-2">
                      <MessageSquareText className="w-4 h-4 text-violet-300" />
                      Add Admin Message
                    </h5>
                    <textarea
                      value={adminMessage}
                      onChange={(e) => setAdminMessage(e.target.value)}
                      className="mt-2 w-full min-h-28 rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                      placeholder="Write update for user..."
                    />
                    <textarea
                      value={adminLinksInput}
                      onChange={(e) => setAdminLinksInput(e.target.value)}
                      className="mt-2 w-full min-h-20 rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-xs"
                      placeholder={"Optional links (one per line):\nLabel|https://example.com"}
                    />
                    <Button
                      type="button"
                      onClick={handlePostAdminMessage}
                      disabled={isSaving}
                      className="mt-2 w-full bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-300/30"
                    >
                      Send Admin Update
                    </Button>
                  </div>
                </article>
              </div>
            </>
          )}
        </div>
      )}
    </TabsContent>
  )
}
