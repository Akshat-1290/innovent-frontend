import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { useConfig } from "@/hooks/useConfig"

export default function ServicesSection() {
  const config = useConfig()
  const [showAll, setShowAll] = useState(false)
  const displayedServices = showAll ? config.services : config.services.slice(0, 6)

  return (
    <section className="relative py-20 bg-gray-900">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute w-full h-full">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-float-slow" />
        </div>

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
          style={{ backgroundSize: '50px 50px' }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Enhanced Section Header */}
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
                What We Offer
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
              Our Comprehensive
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400"> Services</span>
            </h2>
            <p className="text-gray-400 text-lg mb-8">
              From concept to deployment, we deliver end-to-end digital solutions that help businesses
              scale and innovate. Our expert team brings together technical excellence and creative
              problem-solving to address your unique challenges.
            </p>
            <div className="w-16 h-1 bg-gradient-to-r from-violet-500 to-indigo-500 mx-auto rounded-full" />
          </motion.div>
        </div>

        {/* Services Grid with Animation */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence>
            {displayedServices.map((service, index) => (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 border border-white/10 hover:border-violet-500/50"
              >
                <div className="relative z-10">
                  <div className="mb-4 inline-block p-3 bg-gradient-to-br from-violet-500/10 to-indigo-500/10 rounded-lg group-hover:from-violet-500/20 group-hover:to-indigo-500/20 transition-all duration-300">
                    <service.icon className="w-6 h-6 text-violet-400 group-hover:text-violet-300 transition-colors duration-300" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-violet-300 transition-colors duration-300">
                    {service.title}
                  </h3>
                  <p className="text-gray-400 group-hover:text-gray-300 transition-colors duration-300">
                    {service.description}
                  </p>
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/0 to-indigo-500/0 group-hover:from-violet-500/5 group-hover:to-indigo-500/5 rounded-2xl transition-all duration-300" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* View More/Less Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex justify-center mt-12"
        >
          <Button
            onClick={() => setShowAll(!showAll)}
            className="bg-gradient-to-r from-violet-500/10 to-indigo-500/10 hover:from-violet-500/20 hover:to-indigo-500/20 text-white border border-violet-500/20 hover:border-violet-500/40 px-8 py-3 rounded-lg text-lg font-medium transition-all duration-300 group"
          >
            {showAll ? (
              <span className="flex items-center">
                View Less
                <motion.span
                  initial={{ rotate: 180 }}
                  animate={{ rotate: 0 }}
                  className="ml-2"
                >
                  ↑
                </motion.span>
              </span>
            ) : (
              <span className="flex items-center">
                View More
                <motion.span
                  initial={{ rotate: 0 }}
                  animate={{ rotate: 180 }}
                  className="ml-2"
                >
                  ↑
                </motion.span>
              </span>
            )}
          </Button>
        </motion.div>
      </div>
    </section>
  )
}