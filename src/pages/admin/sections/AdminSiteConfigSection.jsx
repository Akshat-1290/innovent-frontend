import { motion } from "framer-motion"
import { Edit, Plus, Save, Trash2, X } from "lucide-react"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"

export default function AdminSiteConfigSection({
  isEditingSiteConfig,
  handleUpdateSiteConfig,
  setIsEditingSiteConfig,
  siteConfiguration,
  updateConfigValue,
  setSiteConfiguration,
}) {
  return (
    <TabsContent value="siteConfig">
<div className="space-y-6">
  <div className="flex justify-between items-center">
    <h2 className="text-2xl font-bold text-white">Site Configuration</h2>
    <div className="flex gap-2">
      <Button
        onClick={() => {
          if (isEditingSiteConfig) {
            handleUpdateSiteConfig()
          } else {
            setIsEditingSiteConfig(true)
          }
        }}
        className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
      >
        {isEditingSiteConfig ? (
          <>
            <Save className="w-4 h-4" />
            Save All Changes
          </>
        ) : (
          <>
            <Edit className="w-4 h-4" />
            Edit Configuration
          </>
        )}
      </Button>
    </div>
  </div>

  <div className="grid gap-6 max-h-[calc(100vh-200px)] overflow-y-auto pr-4">
    {/* Company Section */}
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
    >
      <h3 className="text-xl font-semibold text-white mb-4">Company Information</h3>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Company Name</label>
            <input
              type="text"
              value={siteConfiguration.company.name}
              onChange={(e) => updateConfigValue('company.name', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
            <textarea
              value={siteConfiguration.company.description}
              onChange={(e) => updateConfigValue('company.description', e.target.value)}
              disabled={!isEditingSiteConfig}
              rows={3}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Logo Text</label>
            <input
              type="text"
              value={siteConfiguration.company.logo.text}
              onChange={(e) => updateConfigValue('company.logo.text', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Full Logo Text</label>
            <input
              type="text"
              value={siteConfiguration.company.logo.fullText}
              onChange={(e) => updateConfigValue('company.logo.fullText', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
        </div>
      </div>

                          {/* Contact Information Section */}
                          <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 mt-6"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Contact Information</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Primary Email</label>
              <input
                type="email"
                value={siteConfiguration.company.contact.email.primary}
                onChange={(e) => updateConfigValue('company.contact.email.primary', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Support Email</label>
              <input
                type="email"
                value={siteConfiguration.company.contact.email.support}
                onChange={(e) => updateConfigValue('company.contact.email.support', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Primary Phone</label>
              <input
                type="tel"
                value={siteConfiguration.company.contact.phone.primary}
                onChange={(e) => updateConfigValue('company.contact.phone.primary', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Support Phone</label>
              <input
                type="tel"
                value={siteConfiguration.company.contact.phone.support}
                onChange={(e) => updateConfigValue('company.contact.phone.support', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Street Address</label>
              <input
                type="text"
                value={siteConfiguration.company.contact.address.street}
                onChange={(e) => updateConfigValue('company.contact.address.street', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">City</label>
              <input
                type="text"
                value={siteConfiguration.company.contact.address.city}
                onChange={(e) => updateConfigValue('company.contact.address.city', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">State</label>
                <input
                  type="text"
                  value={siteConfiguration.company.contact.address.state}
                  onChange={(e) => updateConfigValue('company.contact.address.state', e.target.value)}
                  disabled={!isEditingSiteConfig}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">ZIP Code</label>
                <input
                  type="text"
                  value={siteConfiguration.company.contact.address.zip}
                  onChange={(e) => updateConfigValue('company.contact.address.zip', e.target.value)}
                  disabled={!isEditingSiteConfig}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Country</label>
              <input
                type="text"
                value={siteConfiguration.company.contact.address.country}
                onChange={(e) => updateConfigValue('company.contact.address.country', e.target.value)}
                disabled={!isEditingSiteConfig}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Social Media Links Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 mt-6"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Social Media Links</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Facebook</label>
            <input
              type="url"
              value={siteConfiguration.company.social.facebook}
              onChange={(e) => updateConfigValue('company.social.facebook', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Twitter</label>
            <input
              type="url"
              value={siteConfiguration.company.social.twitter}
              onChange={(e) => updateConfigValue('company.social.twitter', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">LinkedIn</label>
            <input
              type="url"
              value={siteConfiguration.company.social.linkedin}
              onChange={(e) => updateConfigValue('company.social.linkedin', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Instagram</label>
            <input
              type="url"
              value={siteConfiguration.company.social.instagram}
              onChange={(e) => updateConfigValue('company.social.instagram', e.target.value)}
              disabled={!isEditingSiteConfig}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
            />
          </div>
        </div>
      </motion.div>

      {/* Navigation Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 mt-6"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Navigation</h3>
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-lg font-medium text-white">Company Links</h4>
              {isEditingSiteConfig && (
                <Button
                  onClick={() => {
                    const newConfig = { ...siteConfiguration }
                    newConfig.navigation.company.push({ name: "", href: "" })
                    setSiteConfiguration(newConfig)
                  }}
                  className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Link
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {siteConfiguration.navigation.company.map((link, index) => (
                <div key={index} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={link.name}
                    onChange={(e) => {
                      const newConfig = { ...siteConfiguration }
                      newConfig.navigation.company[index].name = e.target.value
                      setSiteConfiguration(newConfig)
                    }}
                    placeholder="Link Name"
                    disabled={!isEditingSiteConfig}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                  />
                  <input
                    type="text"
                    value={link.href}
                    onChange={(e) => {
                      const newConfig = { ...siteConfiguration }
                      newConfig.navigation.company[index].href = e.target.value
                      setSiteConfiguration(newConfig)
                    }}
                    placeholder="Link URL"
                    disabled={!isEditingSiteConfig}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                  />
                  {isEditingSiteConfig && (
                    <Button
                      onClick={() => {
                        const newConfig = { ...siteConfiguration }
                        newConfig.navigation.company.splice(index, 1)
                        setSiteConfiguration(newConfig)
                      }}
                      className="text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-lg font-medium text-white">Service Links</h4>
              {isEditingSiteConfig && (
                <Button
                  onClick={() => {
                    const newConfig = { ...siteConfiguration }
                    newConfig.navigation.services.push({ name: "" })
                    setSiteConfiguration(newConfig)
                  }}
                  className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Link
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {siteConfiguration.navigation.services.map((link, index) => (
                <div key={index} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={link.name}
                    onChange={(e) => {
                      const newConfig = { ...siteConfiguration }
                      newConfig.navigation.services[index].name = e.target.value
                      setSiteConfiguration(newConfig)
                    }}
                    placeholder="Link Name"
                    disabled={!isEditingSiteConfig}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                  />
                  {isEditingSiteConfig && (
                    <Button
                      onClick={() => {
                        const newConfig = { ...siteConfiguration }
                        newConfig.navigation.services.splice(index, 1)
                        setSiteConfiguration(newConfig)
                      }}
                      className="text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Services Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Services</h3>
          {isEditingSiteConfig && (
            <Button
              onClick={() => {
                const newConfig = { ...siteConfiguration }
                newConfig.services.push({
                  icon: "",
                  title: "",
                  description: ""
                })
                setSiteConfiguration(newConfig)
              }}
              className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Service
            </Button>
          )}
        </div>

        <div className="grid gap-4">
          {siteConfiguration.services.map((service, index) => (
            <div key={index} className="bg-white/5 rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div className="flex-1 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Icon Name</label>
                    <input
                      type="text"
                      value={service.icon}
                      onChange={(e) => {
                        const newConfig = { ...siteConfiguration }
                        newConfig.services[index].icon = e.target.value
                        setSiteConfiguration(newConfig)
                      }}
                      disabled={!isEditingSiteConfig}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Title</label>
                    <input
                      type="text"
                      value={service.title}
                      onChange={(e) => {
                        const newConfig = { ...siteConfiguration }
                        newConfig.services[index].title = e.target.value
                        setSiteConfiguration(newConfig)
                      }}
                      disabled={!isEditingSiteConfig}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                    <textarea
                      value={service.description}
                      onChange={(e) => {
                        const newConfig = { ...siteConfiguration }
                        newConfig.services[index].description = e.target.value
                        setSiteConfiguration(newConfig)
                      }}
                      disabled={!isEditingSiteConfig}
                      rows={2}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                    />
                  </div>
                </div>
                {isEditingSiteConfig && (
                  <Button
                    onClick={() => {
                      const newConfig = { ...siteConfiguration }
                      newConfig.services.splice(index, 1)
                      setSiteConfiguration(newConfig)
                    }}
                    className="text-red-400 hover:text-red-300 transition-colors ml-4"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Subscription FAQ Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Subscription FAQs</h3>
          {isEditingSiteConfig && (
            <Button
              onClick={() => {
                const newConfig = { ...siteConfiguration }
                if (!newConfig.subscription) newConfig.subscription = {}
                if (!Array.isArray(newConfig.subscription.faqs)) newConfig.subscription.faqs = []
                newConfig.subscription.faqs.push({ q: "", a: "" })
                setSiteConfiguration(newConfig)
              }}
              className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add FAQ
            </Button>
          )}
        </div>

        <div className="space-y-4">
          {(Array.isArray(siteConfiguration?.subscription?.faqs) ? siteConfiguration.subscription.faqs : []).map(
            (faq, index) => (
              <div key={index} className="bg-white/5 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Question</label>
                      <input
                        type="text"
                        value={faq?.q || ""}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          if (!newConfig.subscription) newConfig.subscription = {}
                          if (!Array.isArray(newConfig.subscription.faqs)) newConfig.subscription.faqs = []
                          newConfig.subscription.faqs[index].q = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Answer</label>
                      <textarea
                        value={faq?.a || ""}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          if (!newConfig.subscription) newConfig.subscription = {}
                          if (!Array.isArray(newConfig.subscription.faqs)) newConfig.subscription.faqs = []
                          newConfig.subscription.faqs[index].a = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        rows={3}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                  </div>
                  {isEditingSiteConfig && (
                    <Button
                      onClick={() => {
                        const newConfig = { ...siteConfiguration }
                        if (!newConfig.subscription) newConfig.subscription = {}
                        if (!Array.isArray(newConfig.subscription.faqs)) newConfig.subscription.faqs = []
                        newConfig.subscription.faqs.splice(index, 1)
                        setSiteConfiguration(newConfig)
                      }}
                      className="text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ),
          )}

          {(Array.isArray(siteConfiguration?.subscription?.faqs) ? siteConfiguration.subscription.faqs.length : 0) === 0 ? (
            <div className="rounded-lg border border-white/10 bg-white/5 p-4 text-sm text-gray-300">
              No subscription FAQs configured.
            </div>
          ) : null}
        </div>
      </motion.div>

      {/* Profile Options Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
      >
        <h3 className="text-xl font-semibold text-white mb-4">Profile Options</h3>
        <p className="text-sm text-gray-300 mb-4">
          Configure selectable options for profile preferences.
        </p>

        <div className="space-y-6">
          {[
            {
              key: "preferredLocations",
              label: "Preferred Locations",
              placeholder: "Location option",
            },
            {
              key: "preferredJobTypes",
              label: "Preferred Job Types",
              placeholder: "Job type option",
            },
            {
              key: "preferredWorkModes",
              label: "Preferred Work Modes",
              placeholder: "Work mode option",
            },
          ].map((section) => (
            <div key={section.key}>
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-lg font-medium text-white">{section.label}</h4>
                {isEditingSiteConfig && (
                  <Button
                    onClick={() => {
                      const newConfig = { ...siteConfiguration }
                      if (!newConfig.profileOptions) newConfig.profileOptions = {}
                      if (!Array.isArray(newConfig.profileOptions[section.key])) newConfig.profileOptions[section.key] = []
                      newConfig.profileOptions[section.key].push("")
                      setSiteConfiguration(newConfig)
                    }}
                    className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Add Option
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                {(Array.isArray(siteConfiguration?.profileOptions?.[section.key])
                  ? siteConfiguration.profileOptions[section.key]
                  : []
                ).map((value, index) => (
                  <div key={`${section.key}-${index}`} className="flex items-center gap-3">
                    <input
                      type="text"
                      value={value || ""}
                      onChange={(e) => {
                        const newConfig = { ...siteConfiguration }
                        if (!newConfig.profileOptions) newConfig.profileOptions = {}
                        if (!Array.isArray(newConfig.profileOptions[section.key])) newConfig.profileOptions[section.key] = []
                        newConfig.profileOptions[section.key][index] = e.target.value
                        setSiteConfiguration(newConfig)
                      }}
                      placeholder={section.placeholder}
                      disabled={!isEditingSiteConfig}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                    />
                    {isEditingSiteConfig && (
                      <Button
                        onClick={() => {
                          const newConfig = { ...siteConfiguration }
                          if (!newConfig.profileOptions) newConfig.profileOptions = {}
                          if (!Array.isArray(newConfig.profileOptions[section.key])) newConfig.profileOptions[section.key] = []
                          newConfig.profileOptions[section.key].splice(index, 1)
                          setSiteConfiguration(newConfig)
                        }}
                        className="text-red-400 hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Products Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Products</h3>
          {isEditingSiteConfig && (
            <Button
              onClick={() => {
                const newConfig = { ...siteConfiguration }
                newConfig.products.push({
                  id: "",
                  name: "",
                  shortDescription: "",
                  description: "",
                  features: [],
                  image: "",
                  technologies: [],
                  category: "",
                  tags: [],
                  learnMoreLink: ""
                })
                setSiteConfiguration(newConfig)
              }}
              className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Product
            </Button>
          )}
        </div>

        <div className="grid gap-6">
          {siteConfiguration.products.map((product, index) => (
            <div key={index} className="bg-white/5 rounded-lg p-4 space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex-1 grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Product ID</label>
                      <input
                        type="text"
                        value={product.id}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].id = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                      <input
                        type="text"
                        value={product.name}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].name = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Short Description</label>
                      <input
                        type="text"
                        value={product.shortDescription}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].shortDescription = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                      <textarea
                        value={product.description}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].description = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        rows={3}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Image URL</label>
                      <input
                        type="text"
                        value={product.image}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].image = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>
                {isEditingSiteConfig && (
                  <Button
                    onClick={() => {
                      const newConfig = { ...siteConfiguration }
                      newConfig.products.splice(index, 1)
                      setSiteConfiguration(newConfig)
                    }}
                    className="text-red-400 hover:text-red-300 transition-colors ml-4"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Features</label>
                  <div className="space-y-2">
                    {product.features.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex gap-2">
                        <input
                          type="text"
                          value={feature}
                          onChange={(e) => {
                            const newConfig = { ...siteConfiguration }
                            newConfig.products[index].features[featureIndex] = e.target.value
                            setSiteConfiguration(newConfig)
                          }}
                          disabled={!isEditingSiteConfig}
                          className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                        />
                        {isEditingSiteConfig && (
                          <Button
                            onClick={() => {
                              const newConfig = { ...siteConfiguration }
                              newConfig.products[index].features.splice(featureIndex, 1)
                              setSiteConfiguration(newConfig)
                            }}
                            className="text-red-400 hover:text-red-300 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {isEditingSiteConfig && (
                      <Button
                        onClick={() => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].features.push("")
                          setSiteConfiguration(newConfig)
                        }}
                        className="w-full bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md"
                      >
                        Add Feature
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Technologies</label>
                  <div className="space-y-2">
                    {product.technologies.map((tech, techIndex) => (
                      <div key={techIndex} className="flex gap-2">
                        <input
                          type="text"
                          value={tech.name}
                          onChange={(e) => {
                            const newConfig = { ...siteConfiguration }
                            newConfig.products[index].technologies[techIndex] = e.target.value
                            setSiteConfiguration(newConfig)
                          }}
                          disabled={!isEditingSiteConfig}
                          className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                        />
                        {isEditingSiteConfig && (
                          <Button
                            onClick={() => {
                              const newConfig = { ...siteConfiguration }
                              newConfig.products[index].technologies.splice(techIndex, 1)
                              setSiteConfiguration(newConfig)
                            }}
                            className="text-red-400 hover:text-red-300 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {isEditingSiteConfig && (
                      <Button
                        onClick={() => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.products[index].technologies.push("")
                          setSiteConfiguration(newConfig)
                        }}
                        className="w-full bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md"
                      >
                        Add Technology
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Tech Stack Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Tech Stack</h3>
          {isEditingSiteConfig && (
            <Button
              onClick={() => {
                const newConfig = { ...siteConfiguration }
                newConfig.techStack.categories.push({
                  name: "",
                  icon: "",
                  technologies: []
                })
                setSiteConfiguration(newConfig)
              }}
              className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1 rounded-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Category
            </Button>
          )}
        </div>

        <div className="grid gap-6">
          {siteConfiguration.techStack.categories.map((category, categoryIndex) => (
            <div key={categoryIndex} className="bg-white/5 rounded-lg p-4 space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex-1 space-y-3">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Category Name</label>
                      <input
                        type="text"
                        value={category.name}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.techStack.categories[categoryIndex].name = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Icon</label>
                      <input
                        type="text"
                        value={category.icon}
                        onChange={(e) => {
                          const newConfig = { ...siteConfiguration }
                          newConfig.techStack.categories[categoryIndex].icon = e.target.value
                          setSiteConfiguration(newConfig)
                        }}
                        disabled={!isEditingSiteConfig}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium text-gray-300">Technologies</label>
                      {isEditingSiteConfig && (
                        <Button
                          onClick={() => {
                            const newConfig = { ...siteConfiguration }
                            newConfig.techStack.categories[categoryIndex].technologies.push({
                              name: "",
                              logo: ""
                            })
                            setSiteConfiguration(newConfig)
                          }}
                          className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-2 py-1 rounded-md flex items-center gap-1 text-sm"
                        >
                          <Plus className="w-3 h-3" /> Add Tech
                        </Button>
                      )}
                    </div>
                    <div className="space-y-3">
                      {category.technologies.map((tech, techIndex) => (
                        <div key={techIndex} className="flex gap-3">
                          <div className="flex-1">
                            <input
                              type="text"
                              value={tech.name}
                              onChange={(e) => {
                                const newConfig = { ...siteConfiguration }
                                newConfig.techStack.categories[categoryIndex].technologies[techIndex].name = e.target.value
                                setSiteConfiguration(newConfig)
                              }}
                              placeholder="Technology Name"
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          <div className="flex-1">
                            <input
                              type="text"
                              value={tech.logo}
                              onChange={(e) => {
                                const newConfig = { ...siteConfiguration }
                                newConfig.techStack.categories[categoryIndex].technologies[techIndex].logo = e.target.value
                                setSiteConfiguration(newConfig)
                              }}
                              placeholder="Logo URL"
                              disabled={!isEditingSiteConfig}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-white disabled:opacity-50"
                            />
                          </div>
                          {isEditingSiteConfig && (
                            <Button
                              onClick={() => {
                                const newConfig = { ...siteConfiguration }
                                newConfig.techStack.categories[categoryIndex].technologies.splice(techIndex, 1)
                                setSiteConfiguration(newConfig)
                              }}
                              className="text-red-400 hover:text-red-300 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {isEditingSiteConfig && (
                  <Button
                    onClick={() => {
                      const newConfig = { ...siteConfiguration }
                      newConfig.techStack.categories.splice(categoryIndex, 1)
                      setSiteConfiguration(newConfig)
                    }}
                    className="text-red-400 hover:text-red-300 transition-colors ml-4"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  </div>
</div>
                </TabsContent>
  )
}
