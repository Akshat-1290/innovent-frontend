import { motion } from "framer-motion"
import { Building2, Calendar, FileText, Mail, Phone, User } from "lucide-react"
import { TabsContent } from "@/components/ui/tabs"

export function AdminContactsSection({ contacts }) {
  return (
    <TabsContent value="contacts">
      <div className="grid gap-6">
        {contacts.map((contact) => (
          <motion.div
            key={contact._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
          >
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{contact.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{contact.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{contact.phone}</span>
                </div>
                {contact.company && (
                  <div className="flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-violet-400" />
                    <span className="text-white">{contact.company}</span>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-violet-400" />
                  <span className="text-white">
                    {new Date(contact.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div>
                <h4 className="text-white font-medium mb-2">Message:</h4>
                <p className="text-gray-400">{contact.message}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </TabsContent>
  )
}

export function AdminApplicationsSection({ applications }) {
  return (
    <TabsContent value="applications">
      <div className="grid gap-6">
        {applications.map((application) => (
          <motion.div
            key={application._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
          >
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-white mb-4">
                  {application.jobTitle}
                </h3>
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-violet-400" />
                  <span className="text-white">
                    {application.firstName} {application.lastName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{application.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{application.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-violet-400" />
                  <span className="text-white">
                    {new Date(application.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="space-y-4">
                {application.resume && (
                  <div>
                    <h4 className="text-white font-medium mb-2">Resume:</h4>
                    <a
                      href={application.resume}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      Download Resume
                    </a>
                  </div>
                )}
                {application.portfolio && (
                  <div>
                    <h4 className="text-white font-medium mb-2">Portfolio:</h4>
                    <a
                      href={application.portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-violet-400 hover:text-violet-300 transition-colors"
                    >
                      View Portfolio
                    </a>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </TabsContent>
  )
}

export function AdminQuotesSection({ quotes }) {
  return (
    <TabsContent value="quotes">
      <div className="grid gap-6">
        {quotes.map((quote) => (
          <motion.div
            key={quote._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
          >
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{quote.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{quote.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-violet-400" />
                  <span className="text-white">{quote.phone}</span>
                </div>
                {quote.company && (
                  <div className="flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-violet-400" />
                    <span className="text-white">{quote.company}</span>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-violet-400" />
                  <span className="text-white">
                    {new Date(quote.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div>
                <h4 className="text-white font-medium mb-2">Project Description:</h4>
                <p className="text-gray-400">{quote.description}</p>
                {quote.questions && (
                  <div className="mt-4">
                    <h4 className="text-white font-medium mb-2">Additional Questions:</h4>
                    <p className="text-gray-400">{quote.questions}</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </TabsContent>
  )
}

