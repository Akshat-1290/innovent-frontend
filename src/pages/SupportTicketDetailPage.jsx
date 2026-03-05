import { useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, ExternalLink, Paperclip, Send } from "lucide-react"
import { toast } from "react-hot-toast"
import { apiClient } from "@/lib/apiClient"
import { Button } from "@/components/ui/button"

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

const SupportTicketDetailPage = () => {
  const navigate = useNavigate()
  const { ticketId } = useParams()
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [ticket, setTicket] = useState(null)
  const [messageText, setMessageText] = useState("")
  const [attachment, setAttachment] = useState(null)

  const loadTicket = useCallback(async () => {
    try {
      setIsLoading(true)
      const { response, data } = await apiClient.get(`/api/support/tickets/${ticketId}`, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load ticket")
      }
      setTicket(data.ticket || null)
    } catch (error) {
      console.error("Load support ticket detail error:", error)
      toast.error(error.message || "Unable to load support ticket")
      navigate("/support")
    } finally {
      setIsLoading(false)
    }
  }, [ticketId, navigate])

  useEffect(() => {
    if (!ticketId) return
    loadTicket()
  }, [ticketId, loadTicket])

  const handleAddMessage = async (event) => {
    event.preventDefault()
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("text", messageText.trim())
      if (attachment) formData.append("attachment", attachment)

      const { response, data } = await apiClient.post(
        `/api/support/tickets/${ticketId}/messages`,
        formData,
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to post update")
      }

      setMessageText("")
      setAttachment(null)
      toast.success("Ticket updated")
      await loadTicket()
    } catch (error) {
      console.error("Add support ticket message error:", error)
      toast.error(error.message || "Unable to post ticket update")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleStatusUpdate = async (nextStatus) => {
    const statusLabel = "resolved"
    const confirmMessage = "Mark this ticket as resolved? This will close the ticket."
    const isConfirmed = window.confirm(confirmMessage)
    if (!isConfirmed) return

    try {
      setIsSubmitting(true)
      const { response, data } = await apiClient.patch(
        `/api/support/tickets/${ticketId}/status`,
        { status: nextStatus },
        { auth: true }
      )
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || `Unable to mark ticket as ${statusLabel}`)
      }

      toast.success(data?.message || `Ticket marked as ${statusLabel}`)
      await loadTicket()
    } catch (error) {
      console.error("Update support ticket status error:", error)
      toast.error(error.message || "Unable to update ticket status")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
          <div className="h-32 rounded-2xl border border-white/10 bg-white/5" />
          <div className="mt-6 h-96 rounded-2xl border border-white/10 bg-white/5" />
        </div>
      </div>
    )
  }

  if (!ticket) return null
  const isResolved = String(ticket.status || "").toLowerCase() === "resolved"

  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-20">
      <div className="absolute inset-0">
        <div className="absolute top-12 right-8 w-72 h-72 bg-violet-500/12 rounded-full blur-3xl" />
        <div className="absolute bottom-8 left-8 w-80 h-80 bg-indigo-500/12 rounded-full blur-3xl" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <button
                type="button"
                onClick={() => navigate("/support")}
                className="inline-flex items-center gap-2 text-xs text-violet-200 hover:text-violet-100"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Support
              </button>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">{ticket.subject}</h1>
              <p className="text-sm text-gray-300 mt-2">
                {ticket.ticketNumber} • {String(ticket.category || "other").replaceAll("_", " ")}
              </p>
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full border ${
                STATUS_STYLES[ticket.status] || STATUS_STYLES.open
              }`}
            >
              {String(ticket.status || "open").replaceAll("_", " ")}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {!isResolved ? (
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleStatusUpdate("resolved")}
                className="bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-100 border border-emerald-300/40"
              >
                Mark as Resolved
              </Button>
            ) : null}
          </div>
          <p className="text-sm text-gray-400 mt-3">Created: {formatDate(ticket.createdAt)}</p>
        </motion.div>

        <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-lg font-semibold text-white">Conversation</h2>
          <div className="mt-4 space-y-3 max-h-[30rem] overflow-y-auto -mr-3 pr-3 [scrollbar-width:thin] [scrollbar-color:rgba(167,139,250,0.55)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-violet-300/50 hover:[&::-webkit-scrollbar-thumb]:bg-violet-300/70">
            {(ticket.messages || []).map((message, index) => {
              const isUser = String(message.actorType || "user").toLowerCase() === "user"
              return (
                <article
                  key={`${message.createdAt || "msg"}-${index}`}
                  className={`rounded-xl border p-4 ${
                    isUser
                      ? "border-violet-300/30 bg-violet-500/10"
                      : "border-sky-300/30 bg-sky-500/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border ${
                          isUser
                            ? "border-violet-300/35 bg-violet-500/20 text-violet-100"
                            : "border-sky-300/35 bg-sky-500/20 text-sky-100"
                        }`}
                      >
                        {isUser ? "You" : "Admin Team"}
                      </span>
                      <p className="text-sm font-semibold text-white">
                        {message.actorName || (isUser ? "You" : "Support Team")}
                      </p>
                    </div>
                    <p className="text-xs text-gray-300">{formatDate(message.createdAt)}</p>
                  </div>
                  {message.text ? <p className="text-sm text-gray-100 mt-2 whitespace-pre-wrap">{message.text}</p> : null}
                  {(message.links || []).length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.links.map((link, linkIndex) => (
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
                  {message.attachment?.url ? (
                    <a
                      href={message.attachment.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-black/20 px-2.5 py-1 text-xs text-white hover:bg-black/35"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {message.attachment.fileName || "Attachment"}
                    </a>
                  ) : null}
                </article>
              )
            })}
          </div>
        </section>

        {isResolved ? (
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-lg font-semibold text-white">Ticket Closed</h2>
            <p className="text-sm text-gray-300 mt-2">
              This ticket is resolved. You can view the full conversation, but no further updates can be added.
            </p>
          </section>
        ) : (
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-lg font-semibold text-white">Add Update</h2>
            <form className="mt-4 space-y-3" onSubmit={handleAddMessage}>
              <textarea
                className="w-full min-h-32 rounded-lg border border-white/10 bg-gray-900/70 text-white px-3 py-2 text-sm"
                placeholder="Share more context or follow-up details..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={6000}
              />
              <div>
                <label className="block text-xs text-gray-300 mb-1">Attachment (PDF only, optional)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="w-full rounded-lg border border-white/10 bg-gray-900/70 text-gray-300 px-3 py-2 text-sm"
                  onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                />
                {attachment ? <p className="text-xs text-violet-200 mt-1">{attachment.name}</p> : null}
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white inline-flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? "Sending..." : "Send Update"}
              </Button>
            </form>
          </section>
        )}
      </div>
    </div>
  )
}

export default SupportTicketDetailPage
