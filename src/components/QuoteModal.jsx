import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { toast } from 'react-hot-toast';
import { useNavigate } from "react-router-dom"

const steps = [
  {
    id: 1,
    title: "What is your name?",
    description: "Please provide your full name",
    field: "name",
    placeholder: "Enter your name here",
    validation: z.string().min(2, "Name must be at least 2 characters")
  },
  {
    id: 2,
    title: "What's your email?",
    description: "We'll use this to get back to you",
    field: "email",
    placeholder: "Enter your email",
    validation: z.string().email("Please enter a valid email address")
  },
  {
    id: 3,
    title: "What's your phone number?",
    description: "We might need to call you about your project",
    field: "phone",
    placeholder: "Enter your phone number",
    validation: z.string().min(10, "Please enter a valid phone number")
  },
  {
    id: 4,
    title: "Tell us about your project",
    description: "Please provide us with a brief description of your idea or digital transformation requirement",
    field: "description",
    placeholder: "Describe your project...",
    validation: z.string().min(10, "Description must be at least 10 characters"),
    isTextArea: true
  },
  {
    id: 5,
    title: "Company Details",
    description: "Tell us about your company (optional)",
    field: "company",
    placeholder: "Your company name",
    validation: z.string().optional()
  },
  {
    id: 6,
    title: "Ask us anything",
    description: "Any questions or specific requirements you'd like to discuss?",
    field: "questions",
    placeholder: "Your questions or specific requirements...",
    validation: z.string().optional(),
    isTextArea: true
  }
]

const formSchema = z.object({
  name: steps[0].validation,
  email: steps[1].validation,
  phone: steps[2].validation,
  description: steps[3].validation,
  company: steps[4].validation,
  questions: steps[5].validation
})

export default function QuoteModal({ isOpen, onClose }) {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(1)
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
    trigger,
    watch,
    clearErrors
  } = useForm({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      description: '',
      company: '',
      questions: ''
    }
  })

  // Reset form when modal is opened
  useEffect(() => {
    if (isOpen) {
      reset()
      setCurrentStep(1)
      clearErrors()
    }
  }, [isOpen, reset, clearErrors])

  const onSubmit = async (data) => {
    try {
      // First validate the current step
      const currentField = steps[currentStep - 1].field
      const isValid = await trigger(currentField)

      if (!isValid) return

      // If we're not on the last step, just move to next step
      if (currentStep < steps.length) {
        setCurrentStep(prev => prev + 1)
        return
      }

      // Only submit if all steps are valid
      const isAllValid = await trigger()
      if (!isAllValid) return

      // If we are on the last step and all fields are valid, submit the form
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/quotes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Something went wrong');
      }

      // Show success message with longer duration
      toast.success('Thank you for submitting your quote request!', {
        duration: 3000,
        style: {
          background: '#1F2937',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '16px',
          fontSize: '16px',
        },
      });

      reset();
      onClose();

      // Redirect after toast duration
      setTimeout(() => {
        navigate('/');
      }, 3000);
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error('Failed to submit quote. Please try again.', {
        duration: 4000,
        style: {
          background: '#1F2937',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '16px',
          fontSize: '16px',
        },
      });
    }
  }

  const handleNext = async () => {
    const currentField = steps[currentStep - 1].field
    const isValid = await trigger(currentField)
    if (isValid && currentStep < steps.length) {
      setCurrentStep(prev => prev + 1)
    }
  }

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }

  const currentStepData = steps[currentStep - 1]

  // Custom styles for phone input
  const phoneInputStyle = {
    container: {
      width: '100%',
    },
    input: {
      width: '100%',
      height: '44px',
      backgroundColor: 'rgba(255, 255, 255, 0.05)',
      border: errors.phone ? '1px solid rgb(239, 68, 68)' : '1px solid rgba(255, 255, 255, 0.1)',
      color: 'white',
      borderRadius: '0.5rem',
      padding: '0.75rem 0.75rem 0.75rem 48px',
    },
    dropdownContainer: {
      backgroundColor: '#1f2937',
      border: '1px solid rgba(255, 255, 255, 0.1)',
    },
    dropdown: {
      backgroundColor: '#1f2937',
      border: '1px solid rgba(255, 255, 255, 0.1)',
    },
    search: {
      backgroundColor: '#374151',
      color: 'white',
    },
    searchInput: {
      backgroundColor: '#374151',
      color: 'white',
    },
    countryList: {
      backgroundColor: '#1f2937',
    },
    highlight: {
      backgroundColor: '#374151',
    },
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-lg bg-gray-900 rounded-2xl shadow-xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Progress bar */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gray-800 rounded-t-2xl overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-300"
                style={{ width: `${(currentStep / steps.length) * 100}%` }}
              />
            </div>

            {/* Step indicators */}
            <div className="pt-8 px-6 pb-4">
              <div className="flex justify-center mb-8">
                {steps.map((step, index) => (
                  <div
                    key={step.id}
                    className={`w-8 h-8 rounded-full flex items-center justify-center mx-1 transition-colors ${
                      index + 1 === currentStep
                        ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white'
                        : index + 1 < currentStep
                        ? 'bg-violet-500/20 text-violet-400'
                        : 'bg-gray-800 text-gray-500'
                    }`}
                  >
                    {step.id}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-white mb-2">
                    {currentStepData.title}
                  </h2>
                  <p className="text-gray-400">
                    {currentStepData.description}
                  </p>
                </div>

                <div className="space-y-4">
                  {currentStepData.field === 'phone' ? (
                    <div>
                      <PhoneInput
                        country={'us'}
                        value={watch('phone')}
                        onChange={(phone) => setValue('phone', phone)}
                        containerStyle={phoneInputStyle.container}
                        inputStyle={phoneInputStyle.input}
                        dropdownStyle={phoneInputStyle.dropdown}
                        buttonStyle={{
                          backgroundColor: 'transparent',
                          borderRight: '1px solid rgba(255, 255, 255, 0.1)',
                          borderRadius: '0.5rem 0 0 0.5rem',
                        }}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-sm text-red-500">
                          {errors.phone.message}
                        </p>
                      )}
                    </div>
                  ) : currentStepData.isTextArea ? (
                    <textarea
                      {...register(currentStepData.field)}
                      placeholder={currentStepData.placeholder}
                      rows={4}
                      className={`w-full px-4 py-3 bg-white/5 border ${
                        errors[currentStepData.field] ? 'border-red-500' : 'border-white/10'
                      } rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-500 transition-colors duration-300`}
                    />
                  ) : (
                    <input
                      {...register(currentStepData.field)}
                      type={currentStepData.field === 'email' ? 'email' : 'text'}
                      placeholder={currentStepData.placeholder}
                      className={`w-full px-4 py-3 bg-white/5 border ${
                        errors[currentStepData.field] ? 'border-red-500' : 'border-white/10'
                      } rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-500 transition-colors duration-300`}
                    />
                  )}
                  {errors[currentStepData.field] && (
                    <p className="text-sm text-red-500">
                      {errors[currentStepData.field].message}
                    </p>
                  )}
                </div>

                <div className="flex justify-between pt-6">
                  <Button
                    type="button"
                    onClick={handlePrevious}
                    disabled={currentStep === 1}
                    className="bg-white/5 hover:bg-white/10 text-white px-6 py-2 rounded-lg transition-colors"
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    onClick={currentStep === steps.length ? handleSubmit(onSubmit) : handleNext}
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-6 py-2 rounded-lg"
                  >
                    {isSubmitting
                      ? "Submitting..."
                      : currentStep === steps.length
                        ? "Submit Quote"
                        : "Continue"
                    }
                  </Button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}