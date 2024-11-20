import { motion } from "framer-motion"
import { useConfig } from "@/hooks/useConfig"
import { Link } from "react-router-dom"

export default function ProductsPage() {
  const config = useConfig()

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
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto"
          >
            <div className="inline-block px-4 py-1.5 mb-4 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 rounded-full">
              <span className="text-sm text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400 font-medium">
                Our Solutions
              </span>
            </div>
            <h1 className="text-4xl font-bold text-white mb-6">
              Enterprise-Grade
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400"> Products</span>
            </h1>
            <p className="text-gray-400 text-lg">
              Discover our suite of powerful products designed to transform your business
            </p>
          </motion.div>
        </div>

        {/* Products Grid */}
        <div className="grid md:grid-cols-2 gap-8">
          {config.products.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl overflow-hidden border border-white/10 hover:border-violet-500/50 transition-all duration-300"
            >
              <div className="aspect-w-16 aspect-h-9">
                <img
                  src={product.image}
                  alt={product.name}
                  className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6">
                <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-violet-400 transition-colors duration-300">
                  {product.name}
                </h3>
                <p className="text-gray-400 mb-4">
                  {product.shortDescription}
                </p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {product.tags.map(tag => (
                    <span
                      key={tag}
                      className="px-3 py-1 text-sm bg-white/5 rounded-full text-gray-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-white">Key Features:</h4>
                  <ul className="space-y-2">
                    {product.features.slice(0, 3).map((feature, idx) => (
                      <li key={idx} className="text-gray-400 flex items-center">
                        <span className="w-1.5 h-1.5 bg-violet-400 rounded-full mr-2" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6 flex justify-between items-center">
                  <div className="flex gap-2">
                    {product.technologies.map(tech => (
                      <span
                        key={tech}
                        className="px-2 py-1 text-xs bg-violet-500/10 rounded text-violet-400"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <Link
                    to={product.learnMoreLink}
                    className="inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-violet-500 to-indigo-500 text-white rounded-lg hover:from-violet-600 hover:to-indigo-600 transition-all duration-300"
                  >
                    Learn More →
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}