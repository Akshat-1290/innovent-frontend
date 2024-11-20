import { motion } from "framer-motion"
import { useEffect } from "react"
import { useConfig } from "@/hooks/useConfig"

export default function Terms() {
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
                Legal Information
              </span>
            </div>
            <h1 className="text-4xl font-bold text-white mb-4">
              Terms and{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                Conditions
              </span>
            </h1>
            <p className="text-gray-400">Effective Date: March 14, 2024</p>
          </div>

          {/* Terms Content */}
          <div className="space-y-8 text-gray-300">
            <p className="text-lg">
              Welcome to {config.company.name}. By using our website and services, you agree to the following terms and conditions.
            </p>

            {[
              {
                title: "1. Services Overview",
                content: "We provide digital solutions, including custom software development, mobile apps, web development, cloud solutions, and more. All services are subject to project-specific agreements."
              },
              {
                title: "2. Intellectual Property",
                content: `All content on this website, including text, images, logos, and code, is the property of ${config.company.name} and is protected under copyright laws. You may not reproduce, distribute, or use any content without prior written consent.`
              },
              {
                title: "3. Use of the Website",
                content: "You agree to:\n• Use the website for lawful purposes only.\n• Not engage in activities that harm the website or its functionality."
              },
              {
                title: "4. Careers and Job Applications",
                content: "By submitting an application through our Careers Page, you agree that the information provided is accurate and may be retained for recruitment purposes."
              },
              {
                title: "5. Limitations of Liability",
                content: "We strive to ensure the accuracy of our content and services but are not liable for:\n• Errors or omissions in website content.\n• Losses resulting from the use of our website or services."
              },
              {
                title: "6. Changes to Terms",
                content: "We may update these terms at any time. Continued use of the website signifies acceptance of the updated terms."
              },
              {
                title: "7. Governing Law",
                content: "These terms are governed by the laws of United States."
              },
              {
                title: "8. Contact Us",
                content: `For any questions about these Terms and Conditions, please contact:\nEmail: ${config.company.contact.email.primary}\nPhone: ${config.company.contact.phone.primary}`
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
              By using our website and services, you agree to these Terms and Conditions.
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}