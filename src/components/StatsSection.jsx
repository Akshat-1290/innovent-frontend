import { motion, useInView } from "framer-motion"
import { useRef, useEffect, useState } from "react"

const stats = [
  {
    number: 45,
    suffix: "+",
    title: "Happy Clients",
    description: "Trusted by businesses worldwide"
  },
  {
    number: 100,
    suffix: "%",
    title: "Success Rate",
    description: "Delivering excellence consistently"
  },
  {
    number: 50,
    suffix: "K+",
    title: "Active Users",
    description: "Engaging with our solutions"
  },
  {
    number: 80,
    suffix: "+",
    title: "Technologies",
    description: "Cutting-edge tech stack"
  }
]

function AnimatedCounter({ value, suffix }) {
  const [counter, setCounter] = useState(0)
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  useEffect(() => {
    if (isInView) {
      const duration = 2000 // 2 seconds
      const steps = 60
      const stepTime = duration / steps
      let currentStep = 0

      const timer = setInterval(() => {
        currentStep += 1
        const progress = currentStep / steps
        // Easing function for smooth animation
        const easeOutQuad = 1 - Math.pow(1 - progress, 2)
        setCounter(Math.floor(value * easeOutQuad))

        if (currentStep >= steps) {
          clearInterval(timer)
          setCounter(value)
        }
      }, stepTime)

      return () => clearInterval(timer)
    }
  }, [value, isInView])

  return (
    <span ref={ref} className="text-5xl sm:text-6xl lg:text-7xl font-bold">
      {counter}{suffix}
    </span>
  )
}

export default function StatsSection() {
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
                Our Impact
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
              Let&apos;s develop your
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400"> Ideas into Reality</span>
            </h2>
            <p className="text-gray-400 text-lg">
              We focus on driving growth through Innovation!
            </p>
          </motion.div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-indigo-500/5 rounded-2xl -m-2 group-hover:from-violet-500/10 group-hover:to-indigo-500/10 transition-all duration-300" />
              <div className="relative text-center p-6">
                <div className="text-white mb-3">
                  <AnimatedCounter value={stat.number} suffix={stat.suffix} />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {stat.title}
                </h3>
                <p className="text-gray-400 text-sm">
                  {stat.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}