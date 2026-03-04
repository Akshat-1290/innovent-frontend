import { motion } from "framer-motion"
import { Edit, Plus, Trash2, X } from "lucide-react"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"

export default function AdminJobsSection({
  setIsEditingJob,
  isEditingJob,
  editingJobId,
  setEditingJobId,
  setJobForm,
  handleUpdateJob,
  handleCreateJob,
  jobForm,
  handleEditJob,
  handleDeleteJob,
  jobListings,
}) {
  return (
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
  )
}
