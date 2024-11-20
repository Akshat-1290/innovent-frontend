import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import QuoteModal from "./QuoteModal"

export default function HeroSection() {
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false)

  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        {/* Geometric shapes with CSS animations */}
        <div className="absolute inset-0">
          <div
            className="absolute top-20 right-10 w-48 md:w-72 h-48 md:h-72 bg-gradient-to-r from-violet-500/10 to-transparent rounded-full blur-3xl animate-pulse-slow"
          />
          <div
            className="absolute bottom-20 left-10 w-64 md:w-96 h-64 md:h-96 bg-gradient-to-r from-indigo-500/10 to-transparent rounded-full blur-3xl animate-float-slow"
          />
        </div>

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
          style={{ backgroundSize: '50px 50px' }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-screen flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center pb-12 pt-20 lg:py-0">
          {/* Text Content */}
          <div className="text-center lg:text-left">
            <div className="inline-block px-3 sm:px-4 py-1.5 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 rounded-full mb-4 sm:mb-6 animate-fade-in">
              <span className="text-sm sm:text-base text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400 font-medium">
                Welcome to Innovent Systems
              </span>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-xl mx-auto lg:mx-0"
            >
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight">
                Build Your Next
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                  Digital Product
                </span>
              </h1>

              <p className="text-base sm:text-lg md:text-xl text-gray-300 mb-6 sm:mb-8">
                Partner with expert developers to transform your ideas into
                powerful digital solutions that drive business growth.
              </p>

              <Button
                onClick={() => setIsQuoteModalOpen(true)}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-lg text-base sm:text-lg font-medium shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
              >
                Get Quote
              </Button>
            </motion.div>
          </div>

          {/* Right Side Illustration */}
          <div className="flex justify-center lg:justify-end animate-fade-in-up">
            <div className="relative w-full max-w-[400px] lg:max-w-[500px] aspect-square">
              <img
                src="/hero-section.svg"
                alt="Hero Illustration"
                className="w-full h-full object-contain"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>

      <QuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
      />
    </div>
  )
}
