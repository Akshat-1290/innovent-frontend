import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Search, MapPin, Building2, Clock, Briefcase, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import JobApplicationModal from "@/components/JobApplicationModal"
import { toast } from "react-hot-toast"

export default function CareersPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedJob, setSelectedJob] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [jobListings, setJobListings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [expandedJobs, setExpandedJobs] = useState({})

  useEffect(() => {
    fetchJobListings()
  }, [])

  const fetchJobListings = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/job-listings`)
      const data = await response.json()
      setJobListings(data)
    } catch (error) {
      console.error('Error fetching job listings:', error)
      toast.error('Failed to load job listings')
    } finally {
      setIsLoading(false)
    }
  }

  const toggleJobExpansion = (jobId) => {
    setExpandedJobs(prev => ({
      ...prev,
      [jobId]: !prev[jobId]
    }))
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  const filteredJobs = jobListings.filter(job =>
    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.location.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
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

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-3xl mx-auto"
            >
              <h1 className="text-4xl font-bold text-white mb-6">
                Join Our
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400"> Team</span>
              </h1>
              <p className="text-gray-400 text-lg mb-8">
                Be part of our mission to build innovative solutions that transform businesses
              </p>

              {/* Search Bar */}
              <div className="relative max-w-xl mx-auto">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search for jobs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-12 py-4 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-400"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Job Listings Section */}
      <section className="relative py-12">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6">
            {filteredJobs.map((job) => (
              <motion.div
                key={job._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="bg-white/5 backdrop-blur-sm rounded-xl p-6 hover:bg-white/10 transition-all duration-300 border border-white/10 group"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-violet-400 transition-colors">
                      {job.title}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-gray-400 text-sm">
                      <div className="flex items-center gap-1">
                        <Building2 className="w-4 h-4" />
                        {job.department}
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {job.location}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {job.type}
                      </div>
                      <div className="flex items-center gap-1">
                        <Briefcase className="w-4 h-4" />
                        {job.experience}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      onClick={() => toggleJobExpansion(job._id)}
                      variant="ghost"
                      className="text-gray-400 hover:text-black flex items-center gap-2"
                    >
                      {expandedJobs[job._id] ? (
                        <>
                          <ChevronUp className="w-4 h-4" />
                          Hide Details
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4" />
                          View Details
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedJob(job)
                        setIsModalOpen(true)
                      }}
                      className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-6 py-2 rounded-lg transition-all duration-300"
                    >
                      Apply Now
                    </Button>
                  </div>
                </div>

                {expandedJobs[job._id] && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-6 border-t border-white/10 pt-6"
                  >
                    <div>
                      <p className="text-gray-400 mb-4">{job.description}</p>

                      {job.sections?.map((section, index) => (
                        <div key={index} className="mt-4">
                          <h4 className="text-white font-semibold mb-2">{section.title}:</h4>
                          <ul className="list-disc list-inside text-gray-400 space-y-1">
                            {section.points.map((point, pointIndex) => (
                              <li key={pointIndex}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}

            {filteredJobs.length === 0 && (
              <div className="text-center text-gray-400 py-8">
                No job listings found matching your search criteria.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Job Application Modal */}
      <JobApplicationModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedJob(null)
        }}
        job={selectedJob}
      />
    </div>
  )
}