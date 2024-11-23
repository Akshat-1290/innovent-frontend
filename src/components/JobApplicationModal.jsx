import { useState } from "react"
import { motion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { X, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from 'react-hot-toast'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { useNavigate } from "react-router-dom"

const formSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  portfolio: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
})

export default function JobApplicationModal({ isOpen, onClose, job }) {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(formSchema)
  })

  const handleFileChange = (event) => {
    const file = event.target.files[0]
    if (file && file.type === 'application/pdf') {
      if (file.size <= 5 * 1024 * 1024) { // 5MB limit
        setSelectedFile(file)
      } else {
        toast.error('PDF file must be less than 5MB')
      }
    } else {
      toast.error('Please upload a PDF file')
    }
  }

  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true)

      if (!selectedFile) {
        toast.error('Please upload your resume')
        return
      }

      // First, upload the PDF to file.io
      const formData = new FormData()
      formData.append('file', selectedFile)

      const fileResponse = await fetch('https://file.io', {
        method: 'POST',
        body: formData
      })

      const fileData = await fileResponse.json()

      if (!fileData.success) {
        throw new Error('Failed to upload resume')
      }

      // Then submit the application with the file URL
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/job-applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          jobId: job._id,
          jobTitle: job.title,
          resume: fileData.link
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Something went wrong')
      }

      toast.success('Thank you for your application! We will review it and get back to you soon.', {
        duration: 3000,
        style: {
          background: '#1F2937',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '16px',
          fontSize: '16px',
        },
      });
      reset()
      setSelectedFile(null)
      onClose()

      // Wait for 3 seconds then redirect
      setTimeout(() => {
        navigate('/')
      }, 3000)
    } catch (error) {
      console.error("Error submitting application:", error)
      toast.error('Failed to submit application. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen || !job) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-900/75" onClick={onClose} />

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative inline-block px-4 pt-5 pb-4 overflow-hidden text-left align-bottom transition-all transform bg-gray-900 rounded-lg shadow-xl sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6"
        >
          <div className="absolute top-0 right-0 pt-4 pr-4">
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-300 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="sm:flex sm:items-start">
            <div className="w-full">
              <h3 className="text-2xl font-bold text-white mb-4">
                Apply for {job.title}
              </h3>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      First Name
                    </label>
                    <input
                      {...register("firstName")}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                    />
                    {errors.firstName && (
                      <p className="mt-1 text-sm text-red-500">{errors.firstName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Last Name
                    </label>
                    <input
                      {...register("lastName")}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                    />
                    {errors.lastName && (
                      <p className="mt-1 text-sm text-red-500">{errors.lastName.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Email
                  </label>
                  <input
                    {...register("email")}
                    type="email"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Phone
                  </label>
                  <PhoneInput
                    country={'us'}
                    onChange={(phone) => setValue('phone', phone)}
                    containerClass="!w-full"
                    inputClass="!w-full !h-10 !bg-white/5 !border !border-white/10 !text-white !rounded-lg focus:!outline-none focus:!ring-2 focus:!ring-violet-500/50"
                    buttonClass="!bg-white/5 !border !border-white/10 !rounded-l-lg !text-white"
                    dropdownClass="!bg-gray-900 !text-white"
                    searchClass="!bg-gray-800 !text-white"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-sm text-red-500">{errors.phone.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Portfolio URL (Optional)
                  </label>
                  <input
                    {...register("portfolio")}
                    type="url"
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white"
                  />
                  {errors.portfolio && (
                    <p className="mt-1 text-sm text-red-500">{errors.portfolio.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Resume (PDF)
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                      id="resume-upload"
                    />
                    <label
                      htmlFor="resume-upload"
                      className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg cursor-pointer hover:bg-white/10 transition-colors"
                    >
                      <Upload className="w-4 h-4 text-violet-400" />
                      <span className="text-white">
                        {selectedFile ? selectedFile.name : 'Upload PDF'}
                      </span>
                    </label>
                    {selectedFile && (
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-400">Maximum file size: 5MB</p>
                </div>

                <div className="mt-5 sm:mt-6">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-medium py-2 rounded-lg transition-all duration-300"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}