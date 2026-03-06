import { useState, useEffect, useRef } from 'react'
import defaultConfig from '@/config/site-config.json'
import { toast } from 'react-hot-toast'
import { apiClient } from '@/lib/apiClient'

function hasChanges(obj1, obj2) {
  if (obj1 === obj2) return false
  if (typeof obj1 !== typeof obj2) return true
  if (obj1 === null || obj2 === null) return obj1 !== obj2
  if (typeof obj1 !== 'object') return obj1 !== obj2
  if (Array.isArray(obj1) !== Array.isArray(obj2)) return true

  const keys1 = Object.keys(obj1)
  const keys2 = Object.keys(obj2)
  if (keys1.length !== keys2.length) return true

  for (const key of keys1) {
    if (!Object.prototype.hasOwnProperty.call(obj2, key)) return true
    if (hasChanges(obj1[key], obj2[key])) return true
  }
  return false
}

export function useSiteConfig() {
  const [config, setConfig] = useState(defaultConfig)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const didShowErrorToastRef = useRef(false)

  useEffect(() => {
    const fetchAndCompareConfig = async () => {
      try {
        const { response, data } = await apiClient.get('/api/site-config')
        if (!response.ok || !data) throw new Error('Unable to fetch site config')

        const dbConfigWithoutMongo = { ...data }
        delete dbConfigWithoutMongo._id
        delete dbConfigWithoutMongo.__v

        setConfig((prevConfig) => {
          if (hasChanges(prevConfig, dbConfigWithoutMongo)) {
            console.log('Config differences detected, updating...')
            return dbConfigWithoutMongo
          }
          return prevConfig
        })
        if (error) {
          setError(null)
          didShowErrorToastRef.current = false
        }
      } catch (error) {
        console.error("Error fetching site config:", error)
        setError(error)
        if (!didShowErrorToastRef.current) {
          toast.error('Using local configuration (server config unavailable)')
          didShowErrorToastRef.current = true
        }
      } finally {
        setIsLoading(false)
      }
    }

    fetchAndCompareConfig()

    // Set up polling to check for updates every minute
    const interval = setInterval(fetchAndCompareConfig, 60000)

    return () => clearInterval(interval)
  }, [error])

  return { config, isLoading, error }
}
