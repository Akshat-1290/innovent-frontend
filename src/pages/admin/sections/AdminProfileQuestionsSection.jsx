import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { TabsContent } from "@/components/ui/tabs"
import { Edit, Plus, RefreshCcw, Trash2, X } from "lucide-react"

const INPUT_TYPE_OPTIONS = [
  { value: "text", label: "Single Line" },
  { value: "textarea", label: "Paragraph" },
  { value: "select", label: "Single Select" },
  { value: "multiselect", label: "Multi Select" },
]

export default function AdminProfileQuestionsSection({
  profileQuestions,
  isFetchingProfileQuestions,
  fetchProfileQuestions,
  editingProfileQuestionId,
  profileQuestionForm,
  setProfileQuestionForm,
  profileQuestionErrors,
  isSavingProfileQuestion,
  handleStartCreateProfileQuestion,
  handleEditProfileQuestion,
  handleCancelProfileQuestionEdit,
  handleSaveProfileQuestion,
  handleDeleteProfileQuestion,
}) {
  const isChoiceType = ["select", "multiselect"].includes(profileQuestionForm.inputType)

  return (
    <TabsContent value="profileQuestions">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">Profile Questions</h2>
            <p className="text-sm text-gray-300 mt-1">
              Add or update dynamic questions shown on user profile.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={fetchProfileQuestions}
              disabled={isFetchingProfileQuestions}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
            >
              <RefreshCcw className={`w-4 h-4 mr-2 ${isFetchingProfileQuestions ? "animate-spin" : ""}`} />
              {isFetchingProfileQuestions ? "Refreshing..." : "Refresh"}
            </Button>
            <Button
              onClick={handleStartCreateProfileQuestion}
              className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Question
            </Button>
          </div>
        </div>

        {editingProfileQuestionId ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white">
                {editingProfileQuestionId === "new" ? "Create Profile Question" : "Edit Profile Question"}
              </h3>
              <Button onClick={handleCancelProfileQuestionEdit} className="bg-white/10 hover:bg-white/20 text-white">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid md:grid-cols-1 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Question Label</label>
                <input
                  value={profileQuestionForm.label}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, label: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {profileQuestionErrors.label ? (
                  <p className="text-xs text-rose-300 mt-1">{profileQuestionErrors.label}</p>
                ) : null}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Input Type</label>
                <select
                  value={profileQuestionForm.inputType}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, inputType: e.target.value }))}
                  className="w-full px-4 py-2 bg-gray-900 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                >
                  {INPUT_TYPE_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                {profileQuestionErrors.inputType ? (
                  <p className="text-xs text-rose-300 mt-1">{profileQuestionErrors.inputType}</p>
                ) : null}
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Sort Order</label>
                <input
                  type="number"
                  value={profileQuestionForm.sortOrder}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Placeholder</label>
                <input
                  value={profileQuestionForm.placeholder}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, placeholder: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Helper Text</label>
                <input
                  value={profileQuestionForm.helperText}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, helperText: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Portal Tags (comma separated)</label>
              <input
                value={profileQuestionForm.portalTagsInput}
                onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, portalTagsInput: e.target.value }))}
                placeholder="LinkedIn, Naukri, Greenhouse"
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
              {profileQuestionErrors.portalTagsInput ? (
                <p className="text-xs text-rose-300 mt-1">{profileQuestionErrors.portalTagsInput}</p>
              ) : null}
            </div>

            {isChoiceType ? (
              <div>
                <label className="block text-sm text-gray-300 mb-1">Options (one per line)</label>
                <textarea
                  rows={5}
                  value={profileQuestionForm.optionsInput}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, optionsInput: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {profileQuestionErrors.optionsInput ? (
                  <p className="text-xs text-rose-300 mt-1">{profileQuestionErrors.optionsInput}</p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={Boolean(profileQuestionForm.required)}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, required: e.target.checked }))}
                />
                Required
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={Boolean(profileQuestionForm.isActive)}
                  onChange={(e) => setProfileQuestionForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                />
                Active
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <Button onClick={handleCancelProfileQuestionEdit} className="bg-white/10 hover:bg-white/20 text-white">
                Cancel
              </Button>
              <Button
                onClick={handleSaveProfileQuestion}
                disabled={isSavingProfileQuestion}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
              >
                {isSavingProfileQuestion ? "Saving..." : "Save Question"}
              </Button>
            </div>
          </motion.div>
        ) : null}

        <div className="grid gap-4">
          {profileQuestions.map((question) => (
            <motion.div
              key={question._id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 backdrop-blur-sm rounded-xl p-5 border border-white/10"
            >
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-white">{question.label}</h3>
                  <p className="text-xs text-gray-300">Key: {question.key}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-[11px] px-2 py-1 rounded-full border border-white/20 bg-white/5 text-gray-200">
                      {question.inputType}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-1 rounded-full border ${
                        question.required
                          ? "bg-amber-500/10 border-amber-300/30 text-amber-100"
                          : "bg-white/5 border-white/20 text-gray-200"
                      }`}
                    >
                      {question.required ? "Required" : "Optional"}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-1 rounded-full border ${
                        question.isActive
                          ? "bg-emerald-500/10 border-emerald-300/30 text-emerald-100"
                          : "bg-rose-500/10 border-rose-300/30 text-rose-100"
                      }`}
                    >
                      {question.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  {question.helperText ? <p className="text-sm text-gray-300">{question.helperText}</p> : null}
                  {Array.isArray(question.portalTags) && question.portalTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {question.portalTags.map((tag) => (
                        <span
                          key={`${question._id}-tag-${tag}`}
                          className="text-[11px] px-2 py-1 rounded-md bg-indigo-500/10 border border-indigo-300/30 text-indigo-100"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {Array.isArray(question.options) && question.options.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {question.options.map((option) => (
                        <span
                          key={`${question._id}-${option}`}
                          className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200"
                        >
                          {option}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => handleEditProfileQuestion(question)}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    onClick={() => handleDeleteProfileQuestion(question)}
                    className="bg-rose-600/80 hover:bg-rose-600 text-white"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
          {!isFetchingProfileQuestions && profileQuestions.length === 0 ? (
            <div className="text-center py-8 text-gray-400 border border-dashed border-white/20 rounded-xl bg-white/5">
              No profile questions found.
            </div>
          ) : null}
        </div>
      </div>
    </TabsContent>
  )
}
