import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { toast } from "react-hot-toast"
import { MapPin, Briefcase, FileText, UserRound, Sparkles, ImagePlus } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { apiClient } from "@/lib/apiClient"
import { useBeforeUnload, useBlocker } from "react-router-dom"
import { useConfig } from "@/hooks/useConfig"
import PhoneInput from "react-phone-input-2"
import "react-phone-input-2/lib/style.css"


const DEFAULT_JOB_TYPE_OPTIONS = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
]

const DEFAULT_WORK_MODE_OPTIONS = [
  "Remote",
  "Hybrid",
  "On-site",
]

const MAX_PROFILE_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024
const ALLOWED_RESUME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
]

const normalizeCommaList = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .join(", ")

const normalizeCountryCodeList = (value) =>
  value
    .split(",")
    .map((item) => String(item || "").trim().toUpperCase())
    .filter((item) => /^[A-Z]{2}$/.test(item))
    .join(", ")

const normalizePhone = (value) => (value || "").replace(/\D/g, "")
const isValidPhoneNumber = (value) => !value || /^[1-9]\d{7,14}$/.test(normalizePhone(value))

const normalizeCustomAnswerForSnapshot = (value) =>
  Array.isArray(value)
    ? value.map((item) => String(item || "").trim()).filter(Boolean)
    : String(value || "").trim()

const buildCustomAnswersState = (questions, answersArray) => {
  const answerMap = new Map(
    (Array.isArray(answersArray) ? answersArray : [])
      .map((item) => [String(item?.questionKey || ""), item?.value])
      .filter(([key]) => Boolean(key))
  )

  return (Array.isArray(questions) ? questions : []).reduce((acc, question) => {
    const key = String(question?.key || "")
    if (!key) return acc
    const inputType = String(question?.inputType || "text")
    const rawValue = answerMap.get(key)
    acc[key] =
      inputType === "multiselect"
        ? Array.isArray(rawValue)
          ? rawValue.map((item) => String(item || "").trim()).filter(Boolean)
          : []
        : String(rawValue || "")
    return acc
  }, {})
}

const buildSnapshot = (values) => ({
  fullName: (values.fullName || "").trim(),
  email: (values.email || "").trim().toLowerCase(),
  phone: normalizePhone(values.phone || ""),
  summary: (values.summary || "").trim(),
  experienceYears: values.experienceYears === "" ? "" : String(values.experienceYears),
  skills: normalizeCommaList(values.skills || ""),
  targetRoles: normalizeCommaList(values.targetRoles || ""),
  preferredLocations: Array.isArray(values.preferredLocations) ? [...values.preferredLocations] : [],
  preferredJobTypes: Array.isArray(values.preferredJobTypes) ? [...values.preferredJobTypes] : [],
  preferredWorkModes: Array.isArray(values.preferredWorkModes) ? [...values.preferredWorkModes] : [],
  preferredCountryCodes: normalizeCountryCodeList(values.preferredCountryCodes || ""),
  minSalaryUsd: values.minSalaryUsd === "" ? "" : String(values.minSalaryUsd || ""),
  maxSalaryUsd: values.maxSalaryUsd === "" ? "" : String(values.maxSalaryUsd || ""),
  jobSearchMaxAgeDays: values.jobSearchMaxAgeDays === "" ? "" : String(values.jobSearchMaxAgeDays || ""),
  resumeUrl: values.resumeUrl || "",
  resumeFileName: values.resumeFileName || "",
  profilePhotoUrl: values.profilePhotoUrl || "",
  customProfileAnswers: Object.entries(values.customProfileAnswers || {}).reduce((acc, [key, value]) => {
    acc[key] = normalizeCustomAnswerForSnapshot(value)
    return acc
  }, {}),
})

export default function ProfilePage() {
  const config = useConfig()
  const { user, isAuthChecking } = useAuth()
  const [form, setForm] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    phone: "",
    summary: "",
    experienceYears: "",
    targetRoles: "",
    skills: "",
    preferredLocations: [],
    preferredJobTypes: [],
    preferredWorkModes: [],
    preferredCountryCodes: "",
    minSalaryUsd: "",
    maxSalaryUsd: "",
    jobSearchMaxAgeDays: "14",
    resume: null,
    resumeUrl: "",
    resumeFileName: "",
    profilePhoto: null,
    profilePhotoUrl: "",
    customProfileAnswers: {},
  })
  const [profileQuestions, setProfileQuestions] = useState([])
  const [profilePhotoPreview, setProfilePhotoPreview] = useState("")
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDownloadingResume, setIsDownloadingResume] = useState(false)
  const [errors, setErrors] = useState({})
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false)
  const [savedProfileCompletion, setSavedProfileCompletion] = useState(0)
  const [profileAuthProviders, setProfileAuthProviders] = useState({
    password: true,
    google: false,
    linkedin: false,
  })
  const [initialSnapshot, setInitialSnapshot] = useState(null)
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)
    const skillsTimer = useRef(null)
  const rolesTimer = useRef(null)
  const[activeSuggestionField, setActiveSuggestionField] = useState(null) // 'skills' or 'targetRoles'
  const[suggestions, setSuggestions] = useState([])
    const[highlightedIndex, setHighlightedIndex] = useState(-1)
    const [locationInput, setLocationInput] = useState("")
  const locationsTimer = useRef(null)

  const isSaveAndLeaveRef = useRef(false)
  const jobTypeOptions = useMemo(() => {
    const options = Array.isArray(config?.profileOptions?.preferredJobTypes)
      ? config.profileOptions.preferredJobTypes
      : []
    const normalized = options.map((item) => String(item || "").trim()).filter(Boolean)
    return normalized.length > 0 ? normalized : DEFAULT_JOB_TYPE_OPTIONS
  }, [config?.profileOptions?.preferredJobTypes])
  const workModeOptions = useMemo(() => {
    const options = Array.isArray(config?.profileOptions?.preferredWorkModes)
      ? config.profileOptions.preferredWorkModes
      : []
    const normalized = options.map((item) => String(item || "").trim()).filter(Boolean)
    return normalized.length > 0 ? normalized : DEFAULT_WORK_MODE_OPTIONS
  }, [config?.profileOptions?.preferredWorkModes])

  useEffect(() => {
    if (!form.profilePhoto) {
      setProfilePhotoPreview("")
      return
    }
    const previewUrl = URL.createObjectURL(form.profilePhoto)
    setProfilePhotoPreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [form.profilePhoto])

  useEffect(() => {
    const loadProfile = async () => {
      if (isAuthChecking) return
      try {
        setIsLoadingProfile(true)
        const { response, data } = await apiClient.get("/api/profile", { auth: true })
        if (!response.ok || !data?.success) {
          throw new Error(data?.message || "Unable to load profile")
        }

        const profile = data.profile
        const fetchedProfileQuestions = Array.isArray(profile.profileQuestions) ? profile.profileQuestions : []
        const nextCustomProfileAnswers = buildCustomAnswersState(
          fetchedProfileQuestions,
          profile.customProfileAnswers
        )
        const nextFormValues = {
          fullName: profile.fullName || user?.name || "",
          email: profile.email || user?.email || "",
          phone: normalizePhone(profile.phone || ""),
          summary: profile.summary || "",
          experienceYears:
            profile.experienceYears === null || profile.experienceYears === undefined
              ? ""
              : String(profile.experienceYears),
          skills: Array.isArray(profile.skills) ? profile.skills.join(", ") : "",
          targetRoles: Array.isArray(profile.targetRoles) ? profile.targetRoles.join(", ") : "",
          preferredLocations: Array.isArray(profile.preferredLocations) ? profile.preferredLocations : [],
          preferredJobTypes: Array.isArray(profile.preferredJobTypes) ? profile.preferredJobTypes : [],
          preferredWorkModes: Array.isArray(profile.preferredWorkModes) ? profile.preferredWorkModes : [],
          preferredCountryCodes: Array.isArray(profile.preferredCountryCodes)
            ? profile.preferredCountryCodes.join(", ")
            : "",
          minSalaryUsd:
            profile.minSalaryUsd === null || profile.minSalaryUsd === undefined
              ? ""
              : String(profile.minSalaryUsd),
          maxSalaryUsd:
            profile.maxSalaryUsd === null || profile.maxSalaryUsd === undefined
              ? ""
              : String(profile.maxSalaryUsd),
          jobSearchMaxAgeDays:
            profile.jobSearchMaxAgeDays === null || profile.jobSearchMaxAgeDays === undefined
              ? "14"
              : String(profile.jobSearchMaxAgeDays),
          resume: null,
          resumeUrl: profile.resumeUrl || "",
          resumeFileName: profile.resumeFileName || "",
          profilePhoto: null,
          profilePhotoUrl: profile.profilePhotoUrl || "",
          customProfileAnswers: nextCustomProfileAnswers,
        }
        setProfileQuestions(fetchedProfileQuestions)
        setForm((prev) => ({
          ...prev,
          ...nextFormValues,
        }))
        setProfileAuthProviders({
          password: true,
          google: Boolean(profile?.authProviders?.google),
          linkedin: Boolean(profile?.authProviders?.linkedin),
        })
        setInitialSnapshot(buildSnapshot(nextFormValues))
        setSavedProfileCompletion(Number(profile.profileCompletion) || 0)
      } catch (error) {
        console.error("Load profile error:", error)
        toast.error(error.message || "Unable to load profile")
      } finally {
        setIsLoadingProfile(false)
      }
    }

    loadProfile()
  }, [isAuthChecking, user?.email, user?.name])





  const getLastTerm = (value) => {
    const parts = value.split(",")
    return parts[parts.length - 1].trim()
  }

  const handleSkillsChange = (e) => {
    const val = e.target.value
    updateField("skills", val)

    const term = getLastTerm(val)

    // Clear previous timer if user is still typing
    if (skillsTimer.current) clearTimeout(skillsTimer.current)

    if (term.length >= 2) {
      // Debounce: Wait 300ms after user stops typing to call API
      skillsTimer.current = setTimeout(async () => {
        try {
          const { response, data } = await apiClient.get(`/api/taxonomy/skills?q=${encodeURIComponent(term)}`)
          if (response.ok && data.success) {
            setSuggestions(data.suggestions)
            setActiveSuggestionField(data.suggestions.length > 0 ? "skills" : null)
            setHighlightedIndex(-1)
          }
        } catch (error) {
          console.error("Failed to fetch skills", error)
        }
      }, 300)
    } else {
      setActiveSuggestionField(null)
      setSuggestions([])
      setHighlightedIndex(-1)
    }
  }

  const handleRolesChange = (e) => {
    const val = e.target.value
    updateField("targetRoles", val)

    const term = getLastTerm(val)

    if (rolesTimer.current) clearTimeout(rolesTimer.current)

    if (term.length >= 2) {
      rolesTimer.current = setTimeout(async () => {
        try {
          const { response, data } = await apiClient.get(`/api/taxonomy/roles?q=${encodeURIComponent(term)}`)
          if (response.ok && data.success) {
            setSuggestions(data.suggestions)
            setActiveSuggestionField(data.suggestions.length > 0 ? "targetRoles" : null)
            setHighlightedIndex(-1)
          }
        } catch (error) {
          console.error("Failed to fetch roles", error)
        }
      }, 300)
    } else {
      setActiveSuggestionField(null)
      setSuggestions([])
      setHighlightedIndex(-1)
    }
  }
const handleLocationChange = (e) => {
    const val = e.target.value
    setLocationInput(val)

    if (locationsTimer.current) clearTimeout(locationsTimer.current)

    if (val.length >= 3) {
      locationsTimer.current = setTimeout(async () => {
        try {
          const res = await fetch(
            `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(val)}&type=city&format=json&apiKey=${import.meta.env.VITE_GEOAPIFY_KEY}`
          )
          const data = await res.json()

          if (data.results) {
            const uniqueSuggestions =[]
            const seen = new Set()

            data.results.forEach((item) => {

              const cityName = item.city || item.name

              if (cityName && !seen.has(cityName)) {
                seen.add(cityName)
                uniqueSuggestions.push({
                  display: item.state
                    ? `${cityName}, ${item.state}, ${item.country}`
                    : `${cityName}, ${item.country}`, // What the user sees in the dropdown
                  value: cityName // What actually goes to the Database
                })
              }
            })

            const limitedSuggestions = uniqueSuggestions.slice(0, 7)

            setSuggestions(limitedSuggestions)
            setActiveSuggestionField(limitedSuggestions.length > 0 ? "locations" : null)
            setHighlightedIndex(-1)
          }
        } catch (error) {
          console.error("Failed to fetch locations", error)
        }
      }, 300)
    } else {
      setActiveSuggestionField(null)
      setSuggestions([])
      setHighlightedIndex(-1)
    }
  }

  const acceptLocation = (locationText) => {
    if (!form.preferredLocations.includes(locationText)) {
      updateField("preferredLocations",[...form.preferredLocations, locationText])
    }
    setLocationInput("") // Clear input after selection
    setActiveSuggestionField(null)
    setSuggestions([])
    setHighlightedIndex(-1)
  }

  const removeLocation = (locationToRemove) => {
    updateField(
      "preferredLocations",
      form.preferredLocations.filter((loc) => loc !== locationToRemove)
    )
  }

const handleKeyDown = (e, field) => {
    // If the dropdown isn't open for this field, do nothing
    if (activeSuggestionField !== field || suggestions.length === 0) return

    if (e.key === "ArrowDown") {
      e.preventDefault() // Prevents cursor from moving in the input
      setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0))
    } else if (e.key === "Enter" && highlightedIndex >= 0) {
      e.preventDefault() // Prevents form submission or new line in textarea

      if (field === "locations") {
        acceptLocation(suggestions[highlightedIndex].value)
      } else {
        acceptSuggestion(field, suggestions[highlightedIndex])
      }

    } else if (e.key === "Escape") {
      setActiveSuggestionField(null)
      setHighlightedIndex(-1)
    }
  }

  const acceptSuggestion = (field, suggestionText) => {
    const currentVal = form[field]
    const parts = currentVal.split(",")
    parts.pop()

    const newVal = parts.length > 0
      ? parts.map((p) => p.trim()).join(", ") + `, ${suggestionText}, `
      : `${suggestionText}, `

    updateField(field, newVal)
    setActiveSuggestionField(null)
    setHighlightedIndex(-1) // Reset after selection
  }

  const completion = useMemo(() => {
    let basePoints = 0
    if (form.fullName.trim()) basePoints += 15
    if (form.email.trim()) basePoints += 15
    if (form.summary.trim()) basePoints += 15
    if (form.skills.trim()) basePoints += 15
    if (form.targetRoles.trim()) basePoints += 15
    if (form.preferredLocations.length > 0) basePoints += 10
    if (form.preferredJobTypes.length > 0) basePoints += 10
    if (form.resume || form.resumeUrl) basePoints += 5
    const baseCompletion = Math.min(100, basePoints)

    const requiredQuestions = profileQuestions.filter((question) => question.required)
    if (requiredQuestions.length === 0) {
      return baseCompletion
    }

    const answeredRequired = requiredQuestions.reduce((count, question) => {
      const value = form.customProfileAnswers?.[question.key]
      if (question.inputType === "multiselect") {
        return count + (Array.isArray(value) && value.length > 0 ? 1 : 0)
      }
      return count + (String(value || "").trim() ? 1 : 0)
    }, 0)

    const customWeight = 5
    const customPoints = Math.round((answeredRequired / requiredQuestions.length) * customWeight)
    const scaledBasePoints = Math.round((baseCompletion / 100) * (100 - customWeight))
    return Math.min(100, scaledBasePoints + customPoints)
  }, [form, profileQuestions])

  const currentSnapshot = useMemo(() => buildSnapshot(form), [form])
  const requiredCustomProgress = useMemo(() => {
    const requiredQuestions = profileQuestions.filter((question) => question.required)
    const answered = requiredQuestions.reduce((count, question) => {
      const value = form.customProfileAnswers?.[question.key]
      if (question.inputType === "multiselect") {
        return count + (Array.isArray(value) && value.length > 0 ? 1 : 0)
      }
      return count + (String(value || "").trim() ? 1 : 0)
    }, 0)
    return {
      total: requiredQuestions.length,
      answered,
    }
  }, [profileQuestions, form.customProfileAnswers])

  const isDirty = useMemo(() => {
    if (!initialSnapshot) return false
    return (
      JSON.stringify(currentSnapshot) !== JSON.stringify(initialSnapshot) ||
      Boolean(form.resume) ||
      Boolean(form.profilePhoto)
    )
  }, [currentSnapshot, form.profilePhoto, form.resume, initialSnapshot])

  const blocker = useBlocker(isDirty && !isSaving)

  useBeforeUnload((event) => {
    if (!isDirty || isSaveAndLeaveRef.current) return
    event.preventDefault()
    event.returnValue = ""
  })

  useEffect(() => {
    if (blocker.state === "blocked") {
      setIsLeaveDialogOpen(true)
    }
  }, [blocker.state])

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: "" }))
  }

  const toggleSelection = (field, value) => {
    setForm((prev) => {
      const exists = prev[field].includes(value)
      return {
        ...prev,
        [field]: exists ? prev[field].filter((item) => item !== value) : [...prev[field], value],
      }
    })
  }

  const updateCustomQuestionAnswer = (questionKey, nextValue) => {
    setForm((prev) => ({
      ...prev,
      customProfileAnswers: {
        ...(prev.customProfileAnswers || {}),
        [questionKey]: nextValue,
      },
    }))
    setErrors((prev) => ({ ...prev, [`custom:${questionKey}`]: "" }))
  }

  const toggleCustomMultiSelectOption = (questionKey, option) => {
    setForm((prev) => {
      const current = Array.isArray(prev.customProfileAnswers?.[questionKey])
        ? prev.customProfileAnswers[questionKey]
        : []
      const exists = current.includes(option)
      const next = exists ? current.filter((item) => item !== option) : [...current, option]
      return {
        ...prev,
        customProfileAnswers: {
          ...(prev.customProfileAnswers || {}),
          [questionKey]: next,
        },
      }
    })
    setErrors((prev) => ({ ...prev, [`custom:${questionKey}`]: "" }))
  }

  const handleResumeChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!ALLOWED_RESUME_TYPES.includes(file.type)) {
      setErrors((prev) => ({ ...prev, resume: "Only PDF or DOC/DOCX files are allowed" }))
      toast.error("Only PDF or DOC/DOCX files are allowed")
      event.target.value = ""
      return
    }
    if (file.size > MAX_RESUME_SIZE_BYTES) {
      setErrors((prev) => ({ ...prev, resume: "Resume file must be 10MB or smaller" }))
      toast.error("Resume file must be 10MB or smaller")
      event.target.value = ""
      return
    }
    setErrors((prev) => ({ ...prev, resume: "" }))
    updateField("resume", file)
  }

  const handleProfilePhotoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, profilePhoto: "Please upload an image file" }))
      toast.error("Please upload an image file")
      event.target.value = ""
      return
    }
    if (file.size > MAX_PROFILE_IMAGE_SIZE_BYTES) {
      setErrors((prev) => ({ ...prev, profilePhoto: "Profile image must be 5MB or smaller" }))
      toast.error("Profile image must be smaller than 5MB")
      event.target.value = ""
      return
    }
    setErrors((prev) => ({ ...prev, profilePhoto: "" }))
    updateField("profilePhoto", file)
  }

  const handleDownloadResume = async () => {
    if (!form.resumeUrl) {
      toast.error("No resume found for this profile")
      return
    }
    try {
      setIsDownloadingResume(true)
      const { response, data } = await apiClient.get("/api/profile/resume/download", {
        auth: true,
        parseAs: "blob",
      })
      if (!response.ok) {
        throw new Error("Unable to download resume")
      }
      const objectUrl = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = form.resumeFileName || "resume"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
    } catch (error) {
      console.error("Resume download error:", error)
      toast.error("Unable to download resume right now")
    } finally {
      setIsDownloadingResume(false)
    }
  }

  const validateProfileForm = () => {
    const nextErrors = {}

    if (!form.fullName.trim()) {
      nextErrors.fullName = "Full name is required"
    } else if (form.fullName.trim().length < 2) {
      nextErrors.fullName = "Full name should be at least 2 characters"
    }

    if (!isValidPhoneNumber(form.phone)) {
      nextErrors.phone = "Enter a valid phone number with country code"
    }

    if (form.experienceYears !== "") {
      const value = Number(form.experienceYears)
      if (!Number.isFinite(value) || value < 0) {
        nextErrors.experienceYears = "Experience must be a valid number"
      } else if (value > 50) {
        nextErrors.experienceYears = "Experience looks too high"
      }
    }

    if (form.summary.trim().length > 1200) {
      nextErrors.summary = "Summary must be under 1200 characters"
    }

    if (!form.skills.trim()) {
      nextErrors.skills = "Please add at least one skill"
    }

    if (!form.targetRoles.trim()) {
      nextErrors.targetRoles = "Please add at least one target role"
    }

    if (form.preferredLocations.length === 0) {
      nextErrors.preferredLocations = "Select at least one preferred location"
    }

    if (form.preferredJobTypes.length === 0) {
      nextErrors.preferredJobTypes = "Select at least one preferred job type"
    }

    if (form.preferredWorkModes.length === 0) {
      nextErrors.preferredWorkModes = "Select at least one preferred work mode"
    }

    const normalizedCountryCodes = normalizeCountryCodeList(form.preferredCountryCodes || "")
    if (form.preferredCountryCodes.trim() && !normalizedCountryCodes) {
      nextErrors.preferredCountryCodes = "Use valid 2-letter country codes like IN, US"
    }

    if (form.minSalaryUsd !== "") {
      const value = Number(form.minSalaryUsd)
      if (!Number.isFinite(value) || value < 0) {
        nextErrors.minSalaryUsd = "Minimum salary must be a valid positive number"
      }
    }

    if (form.maxSalaryUsd !== "") {
      const value = Number(form.maxSalaryUsd)
      if (!Number.isFinite(value) || value < 0) {
        nextErrors.maxSalaryUsd = "Maximum salary must be a valid positive number"
      }
    }

    if (
      form.minSalaryUsd !== "" &&
      form.maxSalaryUsd !== "" &&
      Number(form.minSalaryUsd) > Number(form.maxSalaryUsd)
    ) {
      nextErrors.maxSalaryUsd = "Maximum salary must be greater than or equal to minimum salary"
    }

    if (form.jobSearchMaxAgeDays !== "") {
      const value = Number(form.jobSearchMaxAgeDays)
      if (!Number.isFinite(value) || value < 1 || value > 90) {
        nextErrors.jobSearchMaxAgeDays = "Recency must be between 1 and 90 days"
      }
    }

    if (form.profilePhoto && !form.profilePhoto.type.startsWith("image/")) {
      nextErrors.profilePhoto = "Profile photo must be an image file"
    } else if (form.profilePhoto && form.profilePhoto.size > MAX_PROFILE_IMAGE_SIZE_BYTES) {
      nextErrors.profilePhoto = "Profile image must be 5MB or smaller"
    }

    if (form.resume && !ALLOWED_RESUME_TYPES.includes(form.resume.type)) {
      nextErrors.resume = "Resume must be PDF or DOC/DOCX"
    } else if (form.resume && form.resume.size > MAX_RESUME_SIZE_BYTES) {
      nextErrors.resume = "Resume must be 10MB or smaller"
    }

    profileQuestions
      .filter((question) => question.required)
      .forEach((question) => {
        const key = String(question.key || "")
        if (!key) return
        const value = form.customProfileAnswers?.[key]
        const hasValue =
          question.inputType === "multiselect"
            ? Array.isArray(value) && value.length > 0
            : Boolean(String(value || "").trim())
        if (!hasValue) {
          nextErrors[`custom:${key}`] = `${question.label} is required`
        }
      })

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const saveProfile = async () => {
    if (!validateProfileForm()) {
      toast.error("Please fix profile validation errors")
      return false
    }

    try {
      setIsSaving(true)
      const payload = new FormData()
      payload.append("fullName", form.fullName)
      payload.append("phone", normalizePhone(form.phone))
      payload.append("summary", form.summary)
      payload.append("experienceYears", form.experienceYears.trim())
      payload.append("skills", form.skills)
      payload.append("targetRoles", form.targetRoles)
      payload.append("preferredLocations", JSON.stringify(form.preferredLocations))
      payload.append("preferredJobTypes", JSON.stringify(form.preferredJobTypes))
      payload.append("preferredWorkModes", JSON.stringify(form.preferredWorkModes))
      payload.append("preferredCountryCodes", JSON.stringify(
        normalizeCountryCodeList(form.preferredCountryCodes || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      ))
      payload.append("minSalaryUsd", form.minSalaryUsd.trim())
      payload.append("maxSalaryUsd", form.maxSalaryUsd.trim())
      payload.append("jobSearchMaxAgeDays", form.jobSearchMaxAgeDays.trim())
      payload.append("customProfileAnswers", JSON.stringify(form.customProfileAnswers || {}))

      if (form.profilePhoto) {
        payload.append("profilePhoto", form.profilePhoto)
      }
      if (form.resume) {
        payload.append("resume", form.resume)
      }

      const { response, data } = await apiClient.put("/api/profile", payload, { auth: true })
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to save profile")
      }

      const profile = data.profile
      const fetchedProfileQuestions = Array.isArray(profile.profileQuestions) ? profile.profileQuestions : []
      const nextCustomProfileAnswers = buildCustomAnswersState(
        fetchedProfileQuestions,
        profile.customProfileAnswers
      )
      const nextFormValues = {
        fullName: profile.fullName || form.fullName,
        email: profile.email || form.email,
        phone: normalizePhone(profile.phone || ""),
        summary: profile.summary || "",
        experienceYears:
          profile.experienceYears === null || profile.experienceYears === undefined
            ? ""
            : String(profile.experienceYears),
        skills: Array.isArray(profile.skills) ? profile.skills.join(", ") : form.skills,
        targetRoles: Array.isArray(profile.targetRoles) ? profile.targetRoles.join(", ") : form.targetRoles,
        preferredLocations: Array.isArray(profile.preferredLocations) ? profile.preferredLocations : form.preferredLocations,
        preferredJobTypes: Array.isArray(profile.preferredJobTypes) ? profile.preferredJobTypes : form.preferredJobTypes,
        preferredWorkModes: Array.isArray(profile.preferredWorkModes) ? profile.preferredWorkModes : form.preferredWorkModes,
        preferredCountryCodes: Array.isArray(profile.preferredCountryCodes)
          ? profile.preferredCountryCodes.join(", ")
          : form.preferredCountryCodes,
        minSalaryUsd:
          profile.minSalaryUsd === null || profile.minSalaryUsd === undefined
            ? ""
            : String(profile.minSalaryUsd),
        maxSalaryUsd:
          profile.maxSalaryUsd === null || profile.maxSalaryUsd === undefined
            ? ""
            : String(profile.maxSalaryUsd),
        jobSearchMaxAgeDays:
          profile.jobSearchMaxAgeDays === null || profile.jobSearchMaxAgeDays === undefined
            ? form.jobSearchMaxAgeDays
            : String(profile.jobSearchMaxAgeDays),
        profilePhoto: null,
        profilePhotoUrl: profile.profilePhotoUrl || form.profilePhotoUrl,
        resume: null,
        resumeUrl: profile.resumeUrl || form.resumeUrl,
        resumeFileName: profile.resumeFileName || form.resumeFileName,
        customProfileAnswers: nextCustomProfileAnswers,
      }
      setProfileQuestions(fetchedProfileQuestions)
      setForm((prev) => ({
        ...prev,
        ...nextFormValues,
      }))
      setProfileAuthProviders({
        password: true,
        google: Boolean(profile?.authProviders?.google),
        linkedin: Boolean(profile?.authProviders?.linkedin),
      })
      setInitialSnapshot(buildSnapshot(nextFormValues))
      setSavedProfileCompletion(Number(profile.profileCompletion) || completion)
      setProfilePhotoPreview("")
      toast.success("Profile updated successfully")
      return true
    } catch (error) {
      console.error("Save profile error:", error)
      toast.error(error.message || "Unable to save profile")
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    await saveProfile()
  }

  const handleStayOnPage = () => {
    setIsLeaveDialogOpen(false)
    blocker.reset()
  }

  const handleLeaveWithoutSaving = () => {
    isSaveAndLeaveRef.current = false
    setIsLeaveDialogOpen(false)
    blocker.proceed()
  }

  const handleSaveAndLeave = async () => {
    isSaveAndLeaveRef.current = true
    const saved = await saveProfile()
    if (saved) {
      setIsLeaveDialogOpen(false)
      blocker.proceed()
      return
    }
    isSaveAndLeaveRef.current = false
  }

  const cardClasses = "bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6"
  const inputClasses =
    "w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
  const effectiveProfilePhoto = profilePhotoPreview || form.profilePhotoUrl

  if (isLoadingProfile) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center pt-20">
        <div className="w-10 h-10 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-gray-900 overflow-hidden pt-24 pb-16">
      <div className="absolute inset-0">
        <div className="absolute top-8 right-8 w-60 h-60 bg-violet-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-6 left-6 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl animate-float" />
      </div>
      <div
        className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"
        style={{ backgroundSize: "50px 50px" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className={`${cardClasses} mb-6`}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white">My Profile</h1>
                <p className="text-gray-400 mt-2">Complete your profile to get better role matches.</p>
              </div>
              <div className="min-w-[220px]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-300">Profile completion</span>
                  <span className="text-sm text-violet-300">{completion}%</span>
                </div>
                <p className="text-[11px] text-gray-300 mb-2">Saved completion: {savedProfileCompletion}%</p>
                {requiredCustomProgress.total > 0 ? (
                  <p className="text-[11px] text-gray-300 mb-2">
                    Required custom questions: {requiredCustomProgress.answered}/{requiredCustomProgress.total}
                  </p>
                ) : null}
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500"
                    style={{ width: `${completion}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <section className="xl:col-span-2 space-y-6">
              <div className={cardClasses}>
                <div className="flex items-center gap-2 mb-4">
                  <UserRound className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Personal Details</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Full Name</label>
                    <input
                      className={inputClasses}
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Your full name"
                    />
                    {errors.fullName && <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Email</label>
                    <input
                      className={`${inputClasses} opacity-80 cursor-not-allowed`}
                      value={form.email}
                      readOnly
                      disabled
                      placeholder="you@example.com"
                    />
                    {/* <p className="mt-1 text-xs text-gray-500">Contact Us if you want to change your mail.</p> */}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Phone</label>
                    <PhoneInput
                      country="us"
                      value={form.phone}
                      onChange={(phoneValue) => updateField("phone", normalizePhone(phoneValue))}
                      containerClass="!w-full"
                      inputClass={`!w-full !h-[42px] !bg-gray-800 !rounded-lg !text-white !pl-14 !border ${
                        errors.phone ? "!border-red-500" : "!border-gray-700"
                      } focus:!outline-none focus:!ring-1 focus:!ring-violet-500 focus:!border-violet-500`}
                      buttonClass={`!bg-gray-800 !border !rounded-l-lg ${
                        errors.phone ? "!border-red-500" : "!border-gray-700"
                      }`}
                      dropdownClass="!bg-gray-900 !text-white"
                      searchClass="!bg-gray-800 !text-white"
                      enableSearch
                      disableSearchIcon
                    />
                    {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone}</p>}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Experience (years)</label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      step="1"
                      className={inputClasses}
                      value={form.experienceYears}
                      onChange={(e) => updateField("experienceYears", e.target.value)}
                      placeholder="e.g. 3 (leave blank if fresher)"
                    />
                    {errors.experienceYears && <p className="mt-1 text-xs text-red-400">{errors.experienceYears}</p>}
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-sm text-gray-300 mb-2">Professional Summary</label>
                  <textarea
                    className={`${inputClasses} min-h-[120px]`}
                    value={form.summary}
                    onChange={(e) => updateField("summary", e.target.value)}
                    placeholder="Tell us about your background, strengths, and interests."
                  />
                  {errors.summary && <p className="mt-1 text-xs text-red-400">{errors.summary}</p>}
                </div>
              </div>

              <div className={`${cardClasses} relative z-30`}>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Skills & Role Preferences</h2>
                  <p className="mt-1 text-xs text-gray-500">(Use the suggested skills and roles for better results in job matching.)</p>
                </div>
            <div className="space-y-4">
                  {/* SKILLS FIELD */}
                  <div className="relative">
                    <label className="block text-sm text-gray-300 mb-2">Skills</label>
                    <textarea
                      className={`${inputClasses} min-h-[90px]`}
                      value={form.skills}
                      onChange={handleSkillsChange}
                      onKeyDown={(e) => handleKeyDown(e, "skills")}
                      onBlur={() => setTimeout(() => {
                        setActiveSuggestionField(null)
                        setHighlightedIndex(-1)
                      }, 200)}
                      placeholder="React, Node.js, TypeScript, MongoDB, AWS..."
                    />

                    {errors.skills && <p className="mt-1 text-xs text-red-400">{errors.skills}</p>}

                    {/* Skills Dropdown */}
                    {activeSuggestionField === "skills" && suggestions.length > 0 && (
                      <ul className="absolute z-[100] w-full mt-1 bg-gray-900 border border-violet-500/50 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)] max-h-60 overflow-y-auto divide-y divide-gray-800 [&::-webkit-scrollbar]:w-2[&::-webkit-scrollbar-thumb]:bg-violet-500/30 [&::-webkit-scrollbar-thumb]:rounded-full">
                        {suggestions.map((suggestion, idx) => (
                          <li
                            key={idx}
                            onMouseDown={(e) => {
                              e.preventDefault()
                              acceptSuggestion("skills", suggestion)
                            }}
                            className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                              highlightedIndex === idx
                                ? "bg-violet-500/30 text-violet-100" // Keyboard focus color
                                : "text-gray-300 hover:text-violet-200 hover:bg-violet-500/20"
                            }`}
                          >
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* TARGET ROLES FIELD */}
                  <div className="relative">
                    <label className="block text-sm text-gray-300 mb-2">Target Roles</label>
                    <input
                      className={inputClasses}
                      value={form.targetRoles}
                      onChange={handleRolesChange}
                      onKeyDown={(e) => handleKeyDown(e, "targetRoles")}
                      onBlur={() => setTimeout(() => {
                        setActiveSuggestionField(null)
                        setHighlightedIndex(-1)
                      }, 200)}
                      placeholder="Frontend Developer, Full Stack Engineer..."
                    />
                    {errors.targetRoles && <p className="mt-1 text-xs text-red-400">{errors.targetRoles}</p>}

                    {/* Target Roles Dropdown */}
                    {activeSuggestionField === "targetRoles" && suggestions.length > 0 && (
                      <ul className="absolute z-[100] w-full mt-1 bg-gray-900 border border-violet-500/50 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)] max-h-60 overflow-y-auto divide-y divide-gray-800[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-violet-500/30[&::-webkit-scrollbar-thumb]:rounded-full">
                        {suggestions.map((suggestion, idx) => (
                          <li
                            key={idx}
                            onMouseDown={(e) => {
                              e.preventDefault()
                              acceptSuggestion("targetRoles", suggestion)
                            }}
                            className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                              highlightedIndex === idx
                                ? "bg-violet-500/30 text-violet-100" // Keyboard focus color
                                : "text-gray-300 hover:text-violet-200 hover:bg-violet-500/20"
                            }`}
                          >
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

             <div className={`${cardClasses} relative z-20`}>
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Preferred Locations</h2>
                </div>

                {/* Selected Locations Chips */}
                {form.preferredLocations.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {form.preferredLocations.map((location) => (
                      <span
                        key={location}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-violet-500/20 text-violet-200 border border-violet-400/40"
                      >
                        {location}
                        <button
                          type="button"
                          onClick={() => removeLocation(location)}
                          className="text-violet-400 hover:text-white hover:bg-violet-500/40 rounded-full p-0.5 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Location Search Input */}
                <div className="relative">
                  <input
                    className={inputClasses}
                    value={locationInput}
                    onChange={handleLocationChange}
                    onKeyDown={(e) => handleKeyDown(e, "locations")}
                    onBlur={() => setTimeout(() => {
                      setActiveSuggestionField(null)
                      setHighlightedIndex(-1)
                    }, 200)}
                    placeholder="Type a city to search (e.g. New York)..."
                  />
                  {errors.preferredLocations && <p className="mt-2 text-xs text-red-400">{errors.preferredLocations}</p>}

                  {/* Location Dropdown */}
                  {activeSuggestionField === "locations" && suggestions.length > 0 && (
                    <ul className="absolute z-[100] w-full mt-1 bg-gray-900 border border-violet-500/50 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)] max-h-60 overflow-y-auto divide-y divide-gray-800 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-violet-500/30[&::-webkit-scrollbar-thumb]:rounded-full">
                      {suggestions.map((suggestion, idx) => (
                        <li
                          key={idx}
                          onMouseDown={(e) => {
                            e.preventDefault()
                            // Pass only the city name to the array!
                            acceptLocation(suggestion.value)
                          }}
                          className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                            highlightedIndex === idx
                              ? "bg-violet-500/30 text-violet-100"
                              : "text-gray-300 hover:text-violet-200 hover:bg-violet-500/20"
                          }`}
                        >
                          {/* Show the full context (City, State, Country) to the user */}
                          {suggestion.display}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className={cardClasses}>
                <div className="flex items-center gap-2 mb-4">
                  <Briefcase className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Preferred Job Types</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {jobTypeOptions.map((jobType) => {
                    const selected = form.preferredJobTypes.includes(jobType)
                    return (
                      <button
                        key={jobType}
                        type="button"
                        onClick={() => toggleSelection("preferredJobTypes", jobType)}
                        className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                          selected
                            ? "bg-indigo-500/20 text-indigo-300 border-indigo-400"
                            : "bg-gray-800 text-gray-300 border-gray-700 hover:border-indigo-500/60"
                        }`}
                      >
                        {jobType}
                      </button>
                    )
                  })}
                </div>
                {errors.preferredJobTypes && <p className="mt-2 text-xs text-red-400">{errors.preferredJobTypes}</p>}
              </div>

              <div className={cardClasses}>
                <div className="flex items-center gap-2 mb-4">
                  <Briefcase className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Preferred Work Modes</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {workModeOptions.map((workMode) => {
                    const selected = form.preferredWorkModes.includes(workMode)
                    return (
                      <button
                        key={workMode}
                        type="button"
                        onClick={() => toggleSelection("preferredWorkModes", workMode)}
                        className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                          selected
                            ? "bg-sky-500/20 text-sky-300 border-sky-400"
                            : "bg-gray-800 text-gray-300 border-gray-700 hover:border-sky-500/60"
                        }`}
                      >
                        {workMode}
                      </button>
                    )
                  })}
                </div>
                {errors.preferredWorkModes && <p className="mt-2 text-xs text-red-400">{errors.preferredWorkModes}</p>}
              </div>

              <div className={cardClasses}>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Job Match Preferences</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Preferred Country Codes</label>
                    <input
                      className={inputClasses}
                      value={form.preferredCountryCodes}
                      onChange={(e) => updateField("preferredCountryCodes", e.target.value.toUpperCase())}
                      placeholder="IN, US, AE"
                    />
                    <p className="mt-1 text-xs text-gray-500">Optional. Use 2-letter ISO country codes for more accurate matching.</p>
                    {errors.preferredCountryCodes && <p className="mt-1 text-xs text-red-400">{errors.preferredCountryCodes}</p>}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Search Recent Jobs From Last</label>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      className={inputClasses}
                      value={form.jobSearchMaxAgeDays}
                      onChange={(e) => updateField("jobSearchMaxAgeDays", e.target.value)}
                      placeholder="14"
                    />
                    <p className="mt-1 text-xs text-gray-500">This keeps automated matching focused on recent openings.</p>
                    {errors.jobSearchMaxAgeDays && <p className="mt-1 text-xs text-red-400">{errors.jobSearchMaxAgeDays}</p>}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Minimum Salary in USD</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      className={inputClasses}
                      value={form.minSalaryUsd}
                      onChange={(e) => updateField("minSalaryUsd", e.target.value)}
                      placeholder="e.g. 50000"
                    />
                    {errors.minSalaryUsd && <p className="mt-1 text-xs text-red-400">{errors.minSalaryUsd}</p>}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Maximum Salary in USD</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      className={inputClasses}
                      value={form.maxSalaryUsd}
                      onChange={(e) => updateField("maxSalaryUsd", e.target.value)}
                      placeholder="e.g. 120000"
                    />
                    {errors.maxSalaryUsd && <p className="mt-1 text-xs text-red-400">{errors.maxSalaryUsd}</p>}
                  </div>
                </div>
              </div>

              {profileQuestions.length > 0 ? (
                <div className={cardClasses}>
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-violet-400" />
                    <h2 className="text-xl font-semibold text-white">Portal-Specific Questions</h2>
                  </div>
                  <div className="space-y-4">
                    {profileQuestions.map((question, questionIndex) => {
                      const questionKey = String(question.key || "")
                      if (!questionKey) return null
                      const fieldError = errors[`custom:${questionKey}`]
                      const isRequired = Boolean(question.required)
                      const value = form.customProfileAnswers?.[questionKey]

                      return (
                        <div
                          key={question._id || questionKey}
                          className="rounded-xl border border-white/10 bg-gray-900/35 p-4"
                        >
                          <div className="flex items-start gap-3 mb-3">
                            <span className="mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full bg-violet-500/20 text-violet-200 text-xs font-semibold">
                              {questionIndex + 1}
                            </span>
                            <div className="flex-1">
                              <label className="block text-sm text-gray-200">
                                {question.label}
                                {isRequired ? <span className="text-red-400 ml-1">*</span> : null}
                              </label>
                              {Array.isArray(question.portalTags) && question.portalTags.length > 0 ? (
                                <div className="mt-1 flex flex-wrap gap-1.5">
                                  {question.portalTags.map((tag) => (
                                    <span
                                      key={`${questionKey}-tag-${tag}`}
                                      className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-300/30 text-indigo-100"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                              {question.helperText ? (
                                <p className="mt-1 text-xs text-gray-500">{question.helperText}</p>
                              ) : null}
                            </div>
                          </div>

                          {question.inputType === "textarea" ? (
                            <textarea
                              className={`${inputClasses} min-h-[100px]`}
                              value={String(value || "")}
                              onChange={(e) => updateCustomQuestionAnswer(questionKey, e.target.value)}
                              placeholder={question.placeholder || "Type your answer"}
                            />
                          ) : null}

                          {question.inputType === "select" ? (
                            <select
                              className={inputClasses}
                              value={String(value || "")}
                              onChange={(e) => updateCustomQuestionAnswer(questionKey, e.target.value)}
                            >
                              <option value="">Select an option</option>
                              {(question.options || []).map((option) => (
                                <option key={`${questionKey}-${option}`} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          ) : null}

                          {question.inputType === "multiselect" ? (
                            <div className="flex flex-wrap gap-2">
                              {(question.options || []).map((option) => {
                                const selected =
                                  Array.isArray(value) && value.includes(option)
                                return (
                                  <button
                                    key={`${questionKey}-${option}`}
                                    type="button"
                                    onClick={() => toggleCustomMultiSelectOption(questionKey, option)}
                                    className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                                      selected
                                        ? "bg-violet-500/20 text-violet-300 border-violet-400"
                                        : "bg-gray-800 text-gray-300 border-gray-700 hover:border-violet-500/60"
                                    }`}
                                  >
                                    {option}
                                  </button>
                                )
                              })}
                            </div>
                          ) : null}

                          {(!question.inputType || question.inputType === "text") ? (
                            <input
                              className={inputClasses}
                              value={String(value || "")}
                              onChange={(e) => updateCustomQuestionAnswer(questionKey, e.target.value)}
                              placeholder={question.placeholder || "Type your answer"}
                            />
                          ) : null}

                          {fieldError ? <p className="mt-1 text-xs text-red-400">{fieldError}</p> : null}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : null}
            </section>

            <aside className="space-y-6">
              <div className={cardClasses}>
                <div className="flex items-center gap-2 mb-4">
                  <ImagePlus className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Profile Picture</h2>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="w-20 h-20 rounded-full border border-violet-400/40 bg-gray-900/70 overflow-hidden flex items-center justify-center">
                    {effectiveProfilePhoto ? (
                      <button
                        type="button"
                        onClick={() => setIsPhotoPreviewOpen(true)}
                        className="w-full h-full"
                        title="Preview profile photo"
                      >
                        <img src={effectiveProfilePhoto} alt="Profile preview" className="w-full h-full object-cover" />
                      </button>
                    ) : (
                      <UserRound className="w-8 h-8 text-gray-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="block">
                      <input type="file" className="hidden" accept="image/*" onChange={handleProfilePhotoChange} />
                      <div className="w-full border border-dashed border-violet-400/40 rounded-xl p-3 text-center bg-gray-900/60 hover:border-violet-400 cursor-pointer transition-colors">
                        <p className="text-gray-300 text-sm">Upload profile photo</p>
                        <p className="text-gray-500 text-xs mt-1">JPG, PNG, WEBP - Max 5MB</p>
                      </div>
                    </label>
                    <p className="text-[11px] text-gray-500 mt-1">Cloudinary image max is 10MB. We keep a stricter 5MB app limit.</p>
                    {errors.profilePhoto && <p className="mt-1 text-xs text-red-400">{errors.profilePhoto}</p>}

                  </div>
                </div>
              </div>

              <div className={cardClasses}>
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">Resume Upload</h2>
                </div>
                <p className="text-sm text-gray-400 mb-2">Supported formats: PDF, DOC, DOCX - Max 10MB</p>
                <p className="text-xs text-gray-500 mb-4">Cloudinary max raw upload is 10MB. Files above 10MB are rejected.</p>
                <label className="block">
                  <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={handleResumeChange} />
                  <div className="w-full border border-dashed border-violet-400/40 rounded-xl p-5 text-center bg-gray-900/60 hover:border-violet-400 cursor-pointer transition-colors">
                    <p className="text-gray-300 text-sm">Click to upload resume</p>
                    <p className="text-gray-500 text-xs mt-1">Files over 10MB will be rejected</p>
                  </div>
                </label>
                {errors.resume && <p className="mt-1 text-xs text-red-400">{errors.resume}</p>}
                {form.resume && (
                  <div className="mt-3 rounded-lg bg-violet-500/10 border border-violet-400/30 px-3 py-2">
                    <p className="text-xs uppercase tracking-wide text-violet-300/70">Selected New Resume</p>
                    <p className="text-sm text-violet-300 truncate">{form.resume.name}</p>
                  </div>
                )}
                {form.resumeUrl && (
                  <div className="mt-3 rounded-lg bg-violet-500/10 border border-violet-400/30 px-3 py-2">
                    <p className="text-xs uppercase break-keep tracking-wide text-violet-300/70 mb-1">Current Resume</p>
                    <button
                      type="button"
                      onClick={handleDownloadResume}
                      disabled={isDownloadingResume}
                      className="text-sm text-violet-300 hover:text-violet-200 transition-colors disabled:opacity-60 w-full truncate"
                    >
                      {isDownloadingResume
                        ? "Downloading..."
                        : form.resumeFileName
                          ? `Download ${form.resumeFileName}`
                          : "Download uploaded resume"}
                    </button>
                  </div>
                )}
              </div>

              <div className={cardClasses}>
                <h3 className="text-lg text-white font-semibold mb-2">Quick Tips</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li>Use role-specific skills instead of generic terms.</li>
                  <li>Keep your summary focused and outcome-oriented.</li>
                  <li>Add at least 2 preferred locations/job types for better match.</li>
                </ul>
              </div>

              <div className={cardClasses}>
                <h3 className="text-lg text-white font-semibold mb-2">Connected Accounts</h3>
                <div className="flex flex-wrap gap-2">
                  <span className="text-[11px] px-2 py-1 rounded-full border border-emerald-300/35 bg-emerald-500/10 text-emerald-100">
                    Password enabled
                  </span>
                  {profileAuthProviders.google ? (
                    <span className="text-[11px] px-2 py-1 rounded-full border border-violet-300/35 bg-violet-500/10 text-violet-100">
                      Google connected
                    </span>
                  ) : (
                    <span className="text-[11px] px-2 py-1 rounded-full border border-white/20 bg-white/5 text-gray-300">
                      Google not connected
                    </span>
                  )}
                  {profileAuthProviders.linkedin ? (
                    <span className="text-[11px] px-2 py-1 rounded-full border border-sky-300/35 bg-sky-500/10 text-sky-100">
                      LinkedIn connected
                    </span>
                  ) : (
                    <span className="text-[11px] px-2 py-1 rounded-full border border-white/20 bg-white/5 text-gray-300">
                      LinkedIn not connected
                    </span>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSaving}
                className="w-full bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white font-semibold py-3 rounded-lg transition-all"
              >
                {isSaving ? "Saving..." : "Save Profile"}
              </Button>
            </aside>
          </form>
        </motion.div>
      </div>

      {isPhotoPreviewOpen && effectiveProfilePhoto && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsPhotoPreviewOpen(false)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setIsPhotoPreviewOpen(false)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white"
            >
              x
            </button>
            <img
              src={effectiveProfilePhoto}
              alt="Profile full preview"
              className="w-full max-h-[80vh] object-contain rounded-xl border border-white/20"
            />
          </div>
        </div>
      )}

      {isLeaveDialogOpen && blocker.state === "blocked" && (
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-gray-900 p-5">
            <h3 className="text-white text-lg font-semibold">Unsaved changes</h3>
            <p className="text-sm text-gray-400 mt-2">
              You have unsaved profile changes. Do you want to save before leaving this page?
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleSaveAndLeave}
                disabled={isSaving}
                className="px-3 py-2 rounded-lg bg-violet-500 hover:bg-violet-600 text-white text-sm disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save & Leave"}
              </button>
              <button
                type="button"
                onClick={handleLeaveWithoutSaving}
                className="px-3 py-2 rounded-lg bg-red-500/90 hover:bg-red-500 text-white text-sm"
              >
                Leave
              </button>
              <button
                type="button"
                onClick={handleStayOnPage}
                className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm"
              >
                Stay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

