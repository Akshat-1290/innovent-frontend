import { motion } from "framer-motion"
import { useEffect } from "react"
import { useConfig } from "@/hooks/useConfig"

export default function PrivacyPage() {
  const config = useConfig()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="relative min-h-screen bg-gray-900">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute inset-0">
          <div className="absolute top-20 right-10 w-48 md:w-72 h-48 md:h-72 bg-gradient-to-r from-violet-500/10 to-transparent rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-20 left-10 w-64 md:w-96 h-64 md:h-96 bg-gradient-to-r from-indigo-500/10 to-transparent rounded-full blur-3xl animate-float-slow" />
        </div>

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
          style={{ backgroundSize: '50px 50px' }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-block px-4 py-1.5 mb-4 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 rounded-full">
              <span className="text-sm text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400 font-medium">
                Data Protection
              </span>
            </div>
            <h1 className="text-4xl font-bold text-white mb-4">
              Privacy{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                Policy
              </span>
            </h1>
            <p className="text-gray-400">Effective Date: March 14, 2024</p>
          </div>

          {/* Privacy Content */}
          <div className="space-y-8 text-gray-300">
            <p className="text-lg">
              At {config.company.name}, we are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and protect your information when you interact with our website and services.
            </p>

            {[
              {
                title: "1. Information We Collect",
                content: "We may collect the following types of information:\n\n• Personal Information: Name, email address, phone number, and other details provided through forms (e.g., Get a Quote or job applications).\n• Project Information: Details shared about your business needs or technical challenges.\n• Technical Data: Browser type, IP address, and device information collected for website optimization."
              },
              {
                title: "2. How We Use Your Information",
                content: "We use the information we collect to:\n\n• Respond to inquiries, project requests, or job applications.\n• Deliver and improve our services, including software development, cloud solutions, and other offerings.\n• Ensure the security and functionality of our website."
              },
              {
                title: "3. Data Sharing",
                content: "We do not sell or share your personal information with third parties, except:\n\n• When required to provide services (e.g., subcontractors or tools).\n• To comply with legal obligations."
              },
              {
                title: "4. Careers Page",
                content: "If you submit a job application through our Careers Page, the information provided will only be used for recruitment purposes and will not be shared externally without your consent."
              },
              {
                title: "5. Data Security",
                content: "We implement industry-standard measures to protect your information against unauthorized access or misuse."
              },
              {
                title: "6. Contact Us",
                content: `For questions or concerns about this Privacy Policy, please contact us at:\nEmail: ${config.company.contact.email.primary}\nPhone: ${config.company.contact.phone.primary}`
              }
            ].map((section, index) => (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/5 backdrop-blur-sm rounded-lg p-6 border border-white/10 hover:border-violet-500/50 transition-all duration-300"
              >
                <h2 className="text-xl font-semibold text-white mb-3">{section.title}</h2>
                <p className="text-gray-300 whitespace-pre-line">{section.content}</p>
              </motion.div>
            ))}

            <div className="text-center text-gray-400 mt-8">
              By using our website, you consent to the terms of this Privacy Policy.
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
