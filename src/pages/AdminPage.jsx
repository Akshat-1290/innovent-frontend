import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { toast } from "react-hot-toast"
import { Lock, Mail, Phone, Building2, Calendar, FileText, User, Plus, Edit, Trash2, Save, X } from "lucide-react"
import siteConfig from '@/config/site-config.json'

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [contacts, setContacts] = useState([])
  const [applications, setApplications] = useState([])
  const [quotes, setQuotes] = useState([])
  const [activeTab, setActiveTab] = useState("contacts")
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

  useEffect(() => {
    const authStatus = localStorage.getItem("adminAuth")
    if (authStatus === "true") {
      setIsAuthenticated(true)
      fetchData()
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      })

      const data = await response.json()

      if (data.success) {
        localStorage.setItem("adminAuth", "true")
        setIsAuthenticated(true)
        fetchData()
        toast.success("Login successful!")
      } else {
        toast.error("Invalid password")
      }
    } catch (error) {
      console.error("Login error:", error)
      toast.error("Login failed")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchData = async () => {
    try {
      const [contactsRes, applicationsRes, quotesRes, jobListingsRes, siteConfigRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/contacts`),
        fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/applications`),
        fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/quotes`),
        fetch(`${import.meta.env.VITE_BACKEND_URL}/api/job-listings`),
        fetch(`${import.meta.env.VITE_BACKEND_URL}/api/site-config`)
      ])

      const [contactsData, applicationsData, quotesData, jobListingsData, siteConfigData] = await Promise.all([
        contactsRes.json(),
        applicationsRes.json(),
        quotesRes.json(),
        jobListingsRes.json(),
        siteConfigRes.json()
      ])

      setContacts(contactsData)
      setApplications(applicationsData)
      setQuotes(quotesData)
      setJobListings(jobListingsData)
      if (siteConfigData) {
        setSiteConfiguration(siteConfigData)
      }
      console.log(siteConfigData)
    } catch (error) {
      console.error("Error fetching data:", error)
      toast.error("Error fetching data")
    }
  }

  const handleCreateJob = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/job-listings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jobForm),
      })

      const data = await response.json()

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
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/job-listings/${editingJobId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jobForm),
      })

      const data = await response.json()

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
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/job-listings/${id}`, {
        method: "DELETE",
      })

      const data = await response.json()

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

  const handleUpdateSiteConfig = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/admin/site-config`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(siteConfiguration),
      })

      const data = await response.json()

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

  if (!isAuthenticated) {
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
          <h2 className="text-2xl font-bold text-white text-center mb-6">Admin Login</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                required
              />
            </div>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-medium py-3 rounded-lg transition-all duration-300"
            >
              {isLoading ? "Logging in..." : "Login"}
            </Button>
          </form>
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-white/5 border border-white/10 p-1 rounded-lg mb-8">
              <TabsTrigger
                value="contacts"
                className="flex-1 data-[state=active]:bg-violet-500 data-[state=active]:text-white text-gray-400 px-4 py-2 rounded-md transition-all"
              >
                Contacts
              </TabsTrigger>
              <TabsTrigger
                value="applications"
                className="flex-1 data-[state=active]:bg-violet-500 data-[state=active]:text-white text-gray-400 px-4 py-2 rounded-md transition-all"
              >
                Job Applications
              </TabsTrigger>
              <TabsTrigger
                value="quotes"
                className="flex-1 data-[state=active]:bg-violet-500 data-[state=active]:text-white text-gray-400 px-4 py-2 rounded-md transition-all"
              >
                Quotes
              </TabsTrigger>
              <TabsTrigger
                value="jobs"
                className="flex-1 data-[state=active]:bg-violet-500 data-[state=active]:text-white text-gray-400 px-4 py-2 rounded-md transition-all"
              >
                Job Listings
              </TabsTrigger>
              <TabsTrigger
                value="siteConfig"
                className="flex-1 data-[state=active]:bg-violet-500 data-[state=active]:text-white text-gray-400 px-4 py-2 rounded-md transition-all"
              >
                Site Config
              </TabsTrigger>
            </TabsList>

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

            <TabsContent value="jobs">
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-white">Manage Job Listings</h2>
                  <Button
                    onClick={() => setIsEditingJob(true)}
                    className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Job
                  </Button>
                </div>

                {isEditingJob && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
                  >
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-semibold text-white">
                        {editingJobId ? "Edit Job Listing" : "Create New Job Listing"}
                      </h3>
                      <button
                        onClick={() => {
                          setIsEditingJob(false)
                          setEditingJobId(null)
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
                        }}
                        className="text-gray-400 hover:text-white transition-colors"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <form onSubmit={(e) => {
                      e.preventDefault()
                      editingJobId ? handleUpdateJob() : handleCreateJob()
                    }} className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Job Title
                          </label>
                          <input
                            value={jobForm.title}
                            onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Department
                          </label>
                          <input
                            value={jobForm.department}
                            onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Location
                          </label>
                          <input
                            value={jobForm.location}
                            onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Type
                          </label>
                          <input
                            value={jobForm.type}
                            onChange={(e) => setJobForm({ ...jobForm, type: e.target.value })}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Experience
                          </label>
                          <input
                            value={jobForm.experience}
                            onChange={(e) => setJobForm({ ...jobForm, experience: e.target.value })}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">
                          Description
                        </label>
                        <textarea
                          value={jobForm.description}
                          onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                          rows={4}
                          className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                          required
                        />
                      </div>

                      {jobForm.sections.map((section, sectionIndex) => (
                        <div key={sectionIndex} className="space-y-4">
                          <div className="flex justify-between items-center">
                            <input
                              value={section.title}
                              onChange={(e) => {
                                const newSections = [...jobForm.sections]
                                newSections[sectionIndex].title = e.target.value
                                setJobForm({ ...jobForm, sections: newSections })
                              }}
                              className="text-lg font-semibold text-white bg-transparent border-b border-white/10 focus:outline-none focus:border-violet-500 pb-1"
                              placeholder="Section Title"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const newSections = jobForm.sections.filter((_, i) => i !== sectionIndex)
                                setJobForm({ ...jobForm, sections: newSections })
                              }}
                              className="text-red-400 hover:text-red-300 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {section.points.map((point, pointIndex) => (
                            <div key={pointIndex} className="flex gap-2">
                              <input
                                value={point}
                                onChange={(e) => {
                                  const newSections = [...jobForm.sections]
                                  newSections[sectionIndex].points[pointIndex] = e.target.value
                                  setJobForm({ ...jobForm, sections: newSections })
                                }}
                                className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                                placeholder="Add point"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const newSections = [...jobForm.sections]
                                  newSections[sectionIndex].points = section.points.filter(
                                    (_, i) => i !== pointIndex
                                  )
                                  setJobForm({ ...jobForm, sections: newSections })
                                }}
                                className="text-red-400 hover:text-red-300 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}

                          <Button
                            type="button"
                            onClick={() => {
                              const newSections = [...jobForm.sections]
                              newSections[sectionIndex].points.push("")
                              setJobForm({ ...jobForm, sections: newSections })
                            }}
                            className="bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-lg"
                          >
                            Add Point
                          </Button>
                        </div>
                      ))}

                      <Button
                        type="button"
                        onClick={() => {
                          setJobForm({
                            ...jobForm,
                            sections: [...jobForm.sections, { title: "", points: [""] }]
                          })
                        }}
                        className="bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-lg"
                      >
                        Add Section
                      </Button>

                      <div className="flex justify-end gap-4">
                        <Button
                          type="button"
                          onClick={() => {
                            setIsEditingJob(false)
                            setEditingJobId(null)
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
                          }}
                          className="bg-white/5 hover:bg-white/10 text-white px-6 py-2 rounded-lg"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-6 py-2 rounded-lg"
                        >
                          {editingJobId ? "Update" : "Create"} Job Listing
                        </Button>
                      </div>
                    </form>
                  </motion.div>
                )}

                <div className="grid gap-6">
                  {jobListings.map((job) => (
                    <motion.div
                      key={job._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-xl font-semibold text-white">{job.title}</h3>
                          <div className="flex gap-4 text-gray-400 mt-2">
                            <span>{job.department}</span>
                            <span>{job.location}</span>
                            <span>{job.type}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditJob(job)}
                            className="text-violet-400 hover:text-violet-300 transition-colors"
                          >
                            <Edit className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDeleteJob(job._id)}
                            className="text-red-400 hover:text-red-300 transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-gray-400 mb-4">{job.description}</p>

                      {job.sections.map((section, index) => (
                        <div key={index} className="mt-4">
                          <h4 className="text-white font-semibold mb-2">{section.title}:</h4>
                          <ul className="list-disc list-inside text-gray-400 space-y-1">
                            {section.points.map((point, pointIndex) => (
                              <li key={pointIndex}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </motion.div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="siteConfig">
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-white">Site Configuration</h2>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        if (isEditingSiteConfig) {
                          handleUpdateSiteConfig()
                        } else {
                          setIsEditingSiteConfig(true)
                        }
                      }}
                      className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                      {isEditingSiteConfig ? (
                        <>
                          <Save className="w-4 h-4" />
                          Save All Changes
                        </>
                      ) : (
                        <>
                          <Edit className="w-4 h-4" />
                          Edit Configuration
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-6 max-h-[calc(100vh-200px)] overflow-y-auto pr-4">
                  {/* Company Section */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
                  >
                    <h3 className="text-xl font-semibold text-white mb-4">Company Information</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Company Name</label>
                          <input
                            type="text"
                            value={siteConfiguration.company.name}
                            onChange={(e) => updateConfigValue('company.name', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                          <textarea
                            value={siteConfiguration.company.description}
                            onChange={(e) => updateConfigValue('company.description', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            rows={3}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Logo Text</label>
                          <input
                            type="text"
                            value={siteConfiguration.company.logo.text}
                            onChange={(e) => updateConfigValue('company.logo.text', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Full Logo Text</label>
                          <input
                            type="text"
                            value={siteConfiguration.company.logo.fullText}
                            onChange={(e) => updateConfigValue('company.logo.fullText', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                      </div>
                    </div>

                                        {/* Contact Information Section */}
                                        <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 mt-6"
                    >
                      <h3 className="text-xl font-semibold text-white mb-4">Contact Information</h3>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Primary Email</label>
                            <input
                              type="email"
                              value={siteConfiguration.company.contact.email.primary}
                              onChange={(e) => updateConfigValue('company.contact.email.primary', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Support Email</label>
                            <input
                              type="email"
                              value={siteConfiguration.company.contact.email.support}
                              onChange={(e) => updateConfigValue('company.contact.email.support', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Primary Phone</label>
                            <input
                              type="tel"
                              value={siteConfiguration.company.contact.phone.primary}
                              onChange={(e) => updateConfigValue('company.contact.phone.primary', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Support Phone</label>
                            <input
                              type="tel"
                              value={siteConfiguration.company.contact.phone.support}
                              onChange={(e) => updateConfigValue('company.contact.phone.support', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Street Address</label>
                            <input
                              type="text"
                              value={siteConfiguration.company.contact.address.street}
                              onChange={(e) => updateConfigValue('company.contact.address.street', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">City</label>
                            <input
                              type="text"
                              value={siteConfiguration.company.contact.address.city}
                              onChange={(e) => updateConfigValue('company.contact.address.city', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-1">State</label>
                              <input
                                type="text"
                                value={siteConfiguration.company.contact.address.state}
                                onChange={(e) => updateConfigValue('company.contact.address.state', e.target.value)}
                                disabled={!isEditingSiteConfig}
                                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-1">ZIP Code</label>
                              <input
                                type="text"
                                value={siteConfiguration.company.contact.address.zip}
                                onChange={(e) => updateConfigValue('company.contact.address.zip', e.target.value)}
                                disabled={!isEditingSiteConfig}
                                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Country</label>
                            <input
                              type="text"
                              value={siteConfiguration.company.contact.address.country}
                              onChange={(e) => updateConfigValue('company.contact.address.country', e.target.value)}
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>

                    {/* Social Media Links Section */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 mt-6"
                    >
                      <h3 className="text-xl font-semibold text-white mb-4">Social Media Links</h3>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Facebook</label>
                          <input
                            type="url"
                            value={siteConfiguration.company.social.facebook}
                            onChange={(e) => updateConfigValue('company.social.facebook', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Twitter</label>
                          <input
                            type="url"
                            value={siteConfiguration.company.social.twitter}
                            onChange={(e) => updateConfigValue('company.social.twitter', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">LinkedIn</label>
                          <input
                            type="url"
                            value={siteConfiguration.company.social.linkedin}
                            onChange={(e) => updateConfigValue('company.social.linkedin', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">Instagram</label>
                          <input
                            type="url"
                            value={siteConfiguration.company.social.instagram}
                            onChange={(e) => updateConfigValue('company.social.instagram', e.target.value)}
                            disabled={!isEditingSiteConfig}
                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                          />
                        </div>
                      </div>
                    </motion.div>

                    {/* Navigation Section */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 mt-6"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-white">Navigation</h3>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="text-lg font-medium text-white">Company Links</h4>
                            {isEditingSiteConfig && (
                              <Button
                                onClick={() => {
                                  const newConfig = { ...siteConfiguration }
                                  newConfig.navigation.company.push({ name: "", href: "" })
                                  setSiteConfiguration(newConfig)
                                }}
                                className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                              >
                                <Plus className="w-4 h-4" /> Add Link
                              </Button>
                            )}
                          </div>
                          <div className="space-y-3">
                            {siteConfiguration.navigation.company.map((link, index) => (
                              <div key={index} className="flex items-center gap-3">
                                <input
                                  type="text"
                                  value={link.name}
                                  onChange={(e) => {
                                    const newConfig = { ...siteConfiguration }
                                    newConfig.navigation.company[index].name = e.target.value
                                    setSiteConfiguration(newConfig)
                                  }}
                                  placeholder="Link Name"
                                  disabled={!isEditingSiteConfig}
                                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                />
                                <input
                                  type="text"
                                  value={link.href}
                                  onChange={(e) => {
                                    const newConfig = { ...siteConfiguration }
                                    newConfig.navigation.company[index].href = e.target.value
                                    setSiteConfiguration(newConfig)
                                  }}
                                  placeholder="Link URL"
                                  disabled={!isEditingSiteConfig}
                                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                />
                                {isEditingSiteConfig && (
                                  <Button
                                    onClick={() => {
                                      const newConfig = { ...siteConfiguration }
                                      newConfig.navigation.company.splice(index, 1)
                                      setSiteConfiguration(newConfig)
                                    }}
                                    className="text-red-400 hover:text-red-300 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="text-lg font-medium text-white">Service Links</h4>
                            {isEditingSiteConfig && (
                              <Button
                                onClick={() => {
                                  const newConfig = { ...siteConfiguration }
                                  newConfig.navigation.services.push({ name: "" })
                                  setSiteConfiguration(newConfig)
                                }}
                                className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                              >
                                <Plus className="w-4 h-4" /> Add Link
                              </Button>
                            )}
                          </div>
                          <div className="space-y-3">
                            {siteConfiguration.navigation.services.map((link, index) => (
                              <div key={index} className="flex items-center gap-3">
                                <input
                                  type="text"
                                  value={link.name}
                                  onChange={(e) => {
                                    const newConfig = { ...siteConfiguration }
                                    newConfig.navigation.services[index].name = e.target.value
                                    setSiteConfiguration(newConfig)
                                  }}
                                  placeholder="Link Name"
                                  disabled={!isEditingSiteConfig}
                                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                />
                                {isEditingSiteConfig && (
                                  <Button
                                    onClick={() => {
                                      const newConfig = { ...siteConfiguration }
                                      newConfig.navigation.services.splice(index, 1)
                                      setSiteConfiguration(newConfig)
                                    }}
                                    className="text-red-400 hover:text-red-300 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>

                    {/* Services Section */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-white">Services</h3>
                        {isEditingSiteConfig && (
                          <Button
                            onClick={() => {
                              const newConfig = { ...siteConfiguration }
                              newConfig.services.push({
                                icon: "",
                                title: "",
                                description: ""
                              })
                              setSiteConfiguration(newConfig)
                            }}
                            className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" /> Add Service
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-4">
                        {siteConfiguration.services.map((service, index) => (
                          <div key={index} className="bg-white/5 rounded-lg p-4 space-y-3">
                            <div className="flex justify-between items-start">
                              <div className="flex-1 space-y-3">
                                <div>
                                  <label className="block text-sm font-medium text-gray-300 mb-1">Icon Name</label>
                                  <input
                                    type="text"
                                    value={service.icon}
                                    onChange={(e) => {
                                      const newConfig = { ...siteConfiguration }
                                      newConfig.services[index].icon = e.target.value
                                      setSiteConfiguration(newConfig)
                                    }}
                                    disabled={!isEditingSiteConfig}
                                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-300 mb-1">Title</label>
                                  <input
                                    type="text"
                                    value={service.title}
                                    onChange={(e) => {
                                      const newConfig = { ...siteConfiguration }
                                      newConfig.services[index].title = e.target.value
                                      setSiteConfiguration(newConfig)
                                    }}
                                    disabled={!isEditingSiteConfig}
                                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                                  <textarea
                                    value={service.description}
                                    onChange={(e) => {
                                      const newConfig = { ...siteConfiguration }
                                      newConfig.services[index].description = e.target.value
                                      setSiteConfiguration(newConfig)
                                    }}
                                    disabled={!isEditingSiteConfig}
                                    rows={2}
                                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                  />
                                </div>
                              </div>
                              {isEditingSiteConfig && (
                                <Button
                                  onClick={() => {
                                    const newConfig = { ...siteConfiguration }
                                    newConfig.services.splice(index, 1)
                                    setSiteConfiguration(newConfig)
                                  }}
                                  className="text-red-400 hover:text-red-300 transition-colors ml-4"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>

                    {/* Products Section */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-white">Products</h3>
                        {isEditingSiteConfig && (
                          <Button
                            onClick={() => {
                              const newConfig = { ...siteConfiguration }
                              newConfig.products.push({
                                id: "",
                                name: "",
                                shortDescription: "",
                                description: "",
                                features: [],
                                image: "",
                                technologies: [],
                                category: "",
                                tags: [],
                                learnMoreLink: ""
                              })
                              setSiteConfiguration(newConfig)
                            }}
                            className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" /> Add Product
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-6">
                        {siteConfiguration.products.map((product, index) => (
                          <div key={index} className="bg-white/5 rounded-lg p-4 space-y-4">
                            <div className="flex justify-between items-start">
                              <div className="flex-1 grid md:grid-cols-2 gap-4">
                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Product ID</label>
                                    <input
                                      type="text"
                                      value={product.id}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].id = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                                    <input
                                      type="text"
                                      value={product.name}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].name = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Short Description</label>
                                    <input
                                      type="text"
                                      value={product.shortDescription}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].shortDescription = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                                    <textarea
                                      value={product.description}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].description = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      rows={3}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Image URL</label>
                                    <input
                                      type="text"
                                      value={product.image}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].image = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                </div>
                              </div>
                              {isEditingSiteConfig && (
                                <Button
                                  onClick={() => {
                                    const newConfig = { ...siteConfiguration }
                                    newConfig.products.splice(index, 1)
                                    setSiteConfiguration(newConfig)
                                  }}
                                  className="text-red-400 hover:text-red-300 transition-colors ml-4"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>

                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Features</label>
                                <div className="space-y-2">
                                  {product.features.map((feature, featureIndex) => (
                                    <div key={featureIndex} className="flex gap-2">
                                      <input
                                        type="text"
                                        value={feature}
                                        onChange={(e) => {
                                          const newConfig = { ...siteConfiguration }
                                          newConfig.products[index].features[featureIndex] = e.target.value
                                          setSiteConfiguration(newConfig)
                                        }}
                                        disabled={!isEditingSiteConfig}
                                        className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                      />
                                      {isEditingSiteConfig && (
                                        <Button
                                          onClick={() => {
                                            const newConfig = { ...siteConfiguration }
                                            newConfig.products[index].features.splice(featureIndex, 1)
                                            setSiteConfiguration(newConfig)
                                          }}
                                          className="text-red-400 hover:text-red-300 transition-colors"
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
                                      )}
                                    </div>
                                  ))}
                                  {isEditingSiteConfig && (
                                    <Button
                                      onClick={() => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].features.push("")
                                        setSiteConfiguration(newConfig)
                                      }}
                                      className="w-full bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md"
                                    >
                                      Add Feature
                                    </Button>
                                  )}
                                </div>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Technologies</label>
                                <div className="space-y-2">
                                  {product.technologies.map((tech, techIndex) => (
                                    <div key={techIndex} className="flex gap-2">
                                      <input
                                        type="text"
                                        value={tech.name}
                                        onChange={(e) => {
                                          const newConfig = { ...siteConfiguration }
                                          newConfig.products[index].technologies[techIndex] = e.target.value
                                          setSiteConfiguration(newConfig)
                                        }}
                                        disabled={!isEditingSiteConfig}
                                        className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                      />
                                      {isEditingSiteConfig && (
                                        <Button
                                          onClick={() => {
                                            const newConfig = { ...siteConfiguration }
                                            newConfig.products[index].technologies.splice(techIndex, 1)
                                            setSiteConfiguration(newConfig)
                                          }}
                                          className="text-red-400 hover:text-red-300 transition-colors"
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
                                      )}
                                    </div>
                                  ))}
                                  {isEditingSiteConfig && (
                                    <Button
                                      onClick={() => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.products[index].technologies.push("")
                                        setSiteConfiguration(newConfig)
                                      }}
                                      className="w-full bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md"
                                    >
                                      Add Technology
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>

                    {/* Tech Stack Section */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-white">Tech Stack</h3>
                        {isEditingSiteConfig && (
                          <Button
                            onClick={() => {
                              const newConfig = { ...siteConfiguration }
                              newConfig.techStack.categories.push({
                                name: "",
                                icon: "",
                                technologies: []
                              })
                              setSiteConfiguration(newConfig)
                            }}
                            className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" /> Add Category
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-6">
                        {siteConfiguration.techStack.categories.map((category, categoryIndex) => (
                          <div key={categoryIndex} className="bg-white/5 rounded-lg p-4 space-y-4">
                            <div className="flex justify-between items-start">
                              <div className="flex-1 space-y-3">
                                <div className="grid md:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Category Name</label>
                                    <input
                                      type="text"
                                      value={category.name}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.techStack.categories[categoryIndex].name = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Icon</label>
                                    <input
                                      type="text"
                                      value={category.icon}
                                      onChange={(e) => {
                                        const newConfig = { ...siteConfiguration }
                                        newConfig.techStack.categories[categoryIndex].icon = e.target.value
                                        setSiteConfiguration(newConfig)
                                      }}
                                      disabled={!isEditingSiteConfig}
                                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <div className="flex justify-between items-center mb-2">
                                    <label className="block text-sm font-medium text-gray-300">Technologies</label>
                                    {isEditingSiteConfig && (
                                      <Button
                                        onClick={() => {
                                          const newConfig = { ...siteConfiguration }
                                          newConfig.techStack.categories[categoryIndex].technologies.push({
                                            name: "",
                                            logo: ""
                                          })
                                          setSiteConfiguration(newConfig)
                                        }}
                                        className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-2 py-1 rounded-md flex items-center gap-1 text-sm"
                                      >
                                        <Plus className="w-3 h-3" /> Add Tech
                                      </Button>
                                    )}
                                  </div>
                                  <div className="space-y-3">
                                    {category.technologies.map((tech, techIndex) => (
                                      <div key={techIndex} className="flex gap-3">
                                        <div className="flex-1">
                                          <input
                                            type="text"
                                            value={tech.name}
                                            onChange={(e) => {
                                              const newConfig = { ...siteConfiguration }
                                              newConfig.techStack.categories[categoryIndex].technologies[techIndex].name = e.target.value
                                              setSiteConfiguration(newConfig)
                                            }}
                                            placeholder="Technology Name"
                                            disabled={!isEditingSiteConfig}
                                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <input
                                            type="text"
                                            value={tech.logo}
                                            onChange={(e) => {
                                              const newConfig = { ...siteConfiguration }
                                              newConfig.techStack.categories[categoryIndex].technologies[techIndex].logo = e.target.value
                                              setSiteConfiguration(newConfig)
                                            }}
                                            placeholder="Logo URL"
                                            disabled={!isEditingSiteConfig}
                                            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                                          />
                                        </div>
                                        {isEditingSiteConfig && (
                                          <Button
                                            onClick={() => {
                                              const newConfig = { ...siteConfiguration }
                                              newConfig.techStack.categories[categoryIndex].technologies.splice(techIndex, 1)
                                              setSiteConfiguration(newConfig)
                                            }}
                                            className="text-red-400 hover:text-red-300 transition-colors"
                                          >
                                            <X className="w-4 h-4" />
                                          </Button>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                              {isEditingSiteConfig && (
                                <Button
                                  onClick={() => {
                                    const newConfig = { ...siteConfiguration }
                                    newConfig.techStack.categories.splice(categoryIndex, 1)
                                    setSiteConfiguration(newConfig)
                                  }}
                                  className="text-red-400 hover:text-red-300 transition-colors ml-4"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </motion.div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}