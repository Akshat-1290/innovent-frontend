import { useState, useEffect } from 'react'
import defaultConfig from '@/config/site-config.json'
import { toast } from 'react-hot-toast'

export function useSiteConfig() {
  const [config, setConfig] = useState(defaultConfig)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchAndCompareConfig = async () => {
      try {
        const response = await fetch("https://innoventsystembackend.onrender.com/api/site-config")
        const dbConfig = await response.json()

        if (dbConfig) {
          // Deep compare function to check differences
          const hasChanges = (obj1, obj2) => {
            if (obj1 === obj2) return false
            if (typeof obj1 !== typeof obj2) return true
            if (typeof obj1 !== 'object') return true
            if (Array.isArray(obj1) !== Array.isArray(obj2)) return true

            const keys1 = Object.keys(obj1)
            const keys2 = Object.keys(obj2)

            if (keys1.length !== keys2.length) return true

            for (const key of keys1) {
              if (!obj2.hasOwnProperty(key)) return true
              if (hasChanges(obj1[key], obj2[key])) return true
            }

            return false
          }

          // Compare configs excluding MongoDB specific fields
          const dbConfigWithoutMongo = { ...dbConfig }
          delete dbConfigWithoutMongo._id
          delete dbConfigWithoutMongo.__v

          if (hasChanges(defaultConfig, dbConfigWithoutMongo)) {
            console.log('Config differences detected, updating...')
            setConfig(dbConfigWithoutMongo)
            toast.success('Configuration updated from server')
          }
        }
      } catch (error) {
        console.error("Error fetching site config:", error)
        setError(error)
        toast.error('Error fetching configuration')
      } finally {
        setIsLoading(false)
      }
    }

    fetchAndCompareConfig()

    // Set up polling to check for updates every minute
    const interval = setInterval(fetchAndCompareConfig, 60000)

    return () => clearInterval(interval)
  }, [])

  return { config, isLoading, error }
}