import { motion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Mail, Phone, MapPin, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from 'react-hot-toast';
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { useConfig } from "@/hooks/useConfig"
import { useNavigate } from "react-router-dom"

// Form validation schema
const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number"),
  company: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters")
})

export default function ContactSection() {
  const config = useConfig()
  const navigate = useNavigate()

  const contactInfo = [
    {
      icon: Phone,
      label: "Phone",
      value: config.company.contact.phone.primary,
      href: `tel:${config.company.contact.phone.primary.replace(/\D/g, '')}`
    },
    {
      icon: Mail,
      label: "Email",
      value: config.company.contact.email.primary,
      href: `mailto:${config.company.contact.email.primary}`
    },
    {
      icon: MapPin,
      label: "Address",
      value: `${config.company.contact.address.street}, ${config.company.contact.address.city}, ${config.company.contact.address.state}`,
      href: "https://maps.google.com"
    }
  ]

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
    reset
  } = useForm({
    resolver: zodResolver(formSchema)
  })

  const onSubmit = async (data) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/contacts`, {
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

      toast.success('Thank you for your message! We will get back to you soon.', {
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

      // Wait for 3 seconds then redirect
      setTimeout(() => {
        navigate('/');
      }, 3000);
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error('Failed to send message. Please try again.', {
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

  return (
    <section className="relative py-20 bg-gray-900">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute w-full h-full">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-float-slow" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]" style={{ backgroundSize: '50px 50px' }} />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto"
          >
            <div className="inline-block px-4 py-1.5 mb-4 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 rounded-full">
              <span className="text-sm text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400 font-medium">
                Get in Touch
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
              Let&apos;s Discuss Your
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400"> Project</span>
            </h2>
            <p className="text-gray-400 text-lg">
              Have a project in mind? We&apos;d love to hear about it. Let&apos;s chat and see how we can help.
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10"
          >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Name Field */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                    Name <span className="text-violet-400">*</span>
                  </label>
                  <input
                    {...register("name")}
                    type="text"
                    className={`w-full px-4 py-3 bg-white/5 border ${errors.name ? 'border-red-500' : 'border-white/10'} rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-500 transition-colors duration-300`}
                    placeholder="John Doe"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>
                  )}
                </div>

                {/* Email Field */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                    Email <span className="text-violet-400">*</span>
                  </label>
                  <input
                    {...register("email")}
                    type="email"
                    className={`w-full px-4 py-3 bg-white/5 border ${errors.email ? 'border-red-500' : 'border-white/10'} rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-500 transition-colors duration-300`}
                    placeholder="john@example.com"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>
                  )}
                </div>

                {/* Phone Field */}
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-300 mb-2">
                    Phone <span className="text-violet-400">*</span>
                  </label>
                  <PhoneInput
                    country={'us'}
                    onChange={(phone) => setValue('phone', phone)}
                    containerClass="!w-full"
                    inputClass="!w-full !h-12 !bg-white/5 !border !border-white/10 !text-white !rounded-lg focus:!outline-none focus:!ring-2 focus:!ring-violet-500/50"
                    buttonClass="!bg-white/5 !border !border-white/10 !rounded-l-lg !text-white"
                    dropdownClass="!bg-gray-900 !text-white"
                    searchClass="!bg-gray-800 !text-white"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-sm text-red-500">{errors.phone.message}</p>
                  )}
                </div>

                {/* Company Field */}
                <div>
                  <label htmlFor="company" className="block text-sm font-medium text-gray-300 mb-2">
                    Company
                  </label>
                  <input
                    {...register("company")}
                    type="text"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-500 transition-colors duration-300"
                    placeholder="Your Company"
                  />
                </div>
              </div>

              {/* Message Field */}
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">
                  Message <span className="text-violet-400">*</span>
                </label>
                <textarea
                  {...register("message")}
                  rows={4}
                  className={`w-full px-4 py-3 bg-white/5 border ${errors.message ? 'border-red-500' : 'border-white/10'} rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white placeholder-gray-500 transition-colors duration-300`}
                  placeholder="Tell us about your project..."
                />
                {errors.message && (
                  <p className="mt-1 text-sm text-red-500">{errors.message.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-medium py-3 rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  "Sending..."
                ) : (
                  <>
                    Send Message
                    <Send className="w-4 h-4" />
                  </>
                )}
              </Button>
            </form>
          </motion.div>

          {/* Contact Information - Modified Layout */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex flex-col justify-center space-y-8"
          >
            {contactInfo.map((item, index) => (
              <a
                key={index}
                href={item.href}
                target={item.icon === MapPin ? "_blank" : undefined}
                rel={item.icon === MapPin ? "noopener noreferrer" : undefined}
                className="group flex items-start gap-4 p-6 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors duration-300"
              >
                <div className="p-3 rounded-lg bg-gradient-to-br from-violet-500/10 to-indigo-500/10 group-hover:from-violet-500/20 group-hover:to-indigo-500/20">
                  <item.icon className="w-6 h-6 text-violet-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">{item.label}</h3>
                  <p className="text-gray-400">{item.value}</p>
                </div>
              </a>
            ))}

            {/* Additional Text */}
            <div className="text-center lg:text-left mt-8 p-6 rounded-xl bg-white/5 border border-white/10">
              <p className="text-gray-300">
                Ready to start your project? We&apos;re here to help turn your vision into reality.
                Reach out to us through any of these channels or fill out the form.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}