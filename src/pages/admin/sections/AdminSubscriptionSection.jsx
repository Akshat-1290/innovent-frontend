import { motion } from "framer-motion"
import { BadgeDollarSign, CreditCard, Edit, Plus, RefreshCcw, Trash2, X } from "lucide-react"
import { TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"

export default function AdminSubscriptionSection({
  fetchSubscriptionPlans,
  isFetchingPlans,
  handleStartCreatePlan,
  editingSubscriptionPlanId,
  subscriptionPlanFormRef,
  handleCancelPlanEdit,
  subscriptionPlanForm,
  setSubscriptionPlanForm,
  subscriptionPlanErrors,
  handleAddPlanLimit,
  handlePlanLimitChange,
  handleRemovePlanLimit,
  generateLimitKeyFromLabel,
  handleSaveSubscriptionPlan,
  isSavingPlan,
  subscriptionPlans,
  handleEditPlan,
  handleTogglePlanActivation,
}) {
  return (
    <TabsContent value="subscriptionPlans">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">Subscription Plans</h2>
            <p className="text-sm text-gray-300 mt-1">
              Create and update plans with Stripe-backed pricing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={fetchSubscriptionPlans}
              disabled={isFetchingPlans}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
            >
              <RefreshCcw className={`w-4 h-4 mr-2 ${isFetchingPlans ? "animate-spin" : ""}`} />
              {isFetchingPlans ? "Refreshing..." : "Refresh Stripe Plans"}
            </Button>
            <Button
              onClick={handleStartCreatePlan}
              className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Plan
            </Button>
          </div>
        </div>

        {editingSubscriptionPlanId ? (
          <motion.div
            ref={subscriptionPlanFormRef}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white">
                {editingSubscriptionPlanId === "new" ? "Create Subscription Plan" : "Edit Subscription Plan"}
              </h3>
              <Button onClick={handleCancelPlanEdit} className="bg-white/10 hover:bg-white/20 text-white">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Plan Name</label>
                <input
                  value={subscriptionPlanForm.name}
                  onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {subscriptionPlanErrors.name ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.name}</p> : null}
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Slug</label>
                <input
                  value={subscriptionPlanForm.slug}
                  onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, slug: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {subscriptionPlanErrors.slug ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.slug}</p> : null}
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Description</label>
              <textarea
                rows={3}
                value={subscriptionPlanForm.description}
                onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
              {subscriptionPlanErrors.description ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.description}</p> : null}
            </div>

            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Monthly Price</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={subscriptionPlanForm.monthlyPrice}
                  onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, monthlyPrice: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {subscriptionPlanErrors.monthlyPrice ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.monthlyPrice}</p> : null}
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Currency</label>
                <input
                  value={subscriptionPlanForm.currency}
                  onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, currency: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {subscriptionPlanErrors.currency ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.currency}</p> : null}
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Sort Order</label>
                <input
                  type="number"
                  value={subscriptionPlanForm.sortOrder}
                  onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Trial Days</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={subscriptionPlanForm.trialDays}
                  onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, trialDays: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                {subscriptionPlanErrors.trialDays ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.trialDays}</p> : null}
              </div>
              <div className="space-y-2 mt-6">
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={subscriptionPlanForm.isFeatured}
                    onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={subscriptionPlanForm.trialEnabled}
                    onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, trialEnabled: e.target.checked }))}
                  />
                  Trial Enabled
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={subscriptionPlanForm.isPublic}
                    onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, isPublic: e.target.checked }))}
                  />
                  Public
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={subscriptionPlanForm.isArchived}
                    onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, isArchived: e.target.checked }))}
                  />
                  Archived
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm text-gray-300">Usage Limits</label>
                <Button
                  type="button"
                  onClick={handleAddPlanLimit}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Limit
                </Button>
              </div>
              <div className="space-y-2">
                {(subscriptionPlanForm.limits || []).map((limitItem, index) => (
                  <div key={limitItem._uiId || `limit-${index}`} className="grid md:grid-cols-12 gap-2">
                    <input
                      value={limitItem.label}
                      onChange={(e) => handlePlanLimitChange(index, "label", e.target.value)}
                      placeholder="Label"
                      className="md:col-span-7 w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                    />
                    <input
                      type="number"
                      min="0"
                      value={limitItem.limit}
                      onChange={(e) => handlePlanLimitChange(index, "limit", e.target.value)}
                      className="md:col-span-3 w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                    />
                    <Button
                      type="button"
                      onClick={() => handleRemovePlanLimit(index)}
                      disabled={(subscriptionPlanForm.limits || []).length <= 1}
                      className="md:col-span-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <p className="md:col-span-12 text-[11px] text-gray-400 px-1">
                      Key: <span className="text-gray-300">{limitItem.key || generateLimitKeyFromLabel(limitItem.label) || "(auto)"}</span>
                    </p>
                  </div>
                ))}
              </div>
              {subscriptionPlanErrors.limits ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.limits}</p> : null}
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Services (one per line)</label>
              <textarea
                rows={6}
                value={subscriptionPlanForm.servicesInput}
                onChange={(e) => setSubscriptionPlanForm((prev) => ({ ...prev, servicesInput: e.target.value }))}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              />
              {subscriptionPlanErrors.servicesInput ? <p className="text-xs text-rose-300 mt-1">{subscriptionPlanErrors.servicesInput}</p> : null}
            </div>

            <div className="flex justify-end gap-2">
              <Button onClick={handleCancelPlanEdit} className="bg-white/10 hover:bg-white/20 text-white">
                Cancel
              </Button>
              <Button
                onClick={handleSaveSubscriptionPlan}
                disabled={isSavingPlan}
                className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600 text-white"
              >
                {isSavingPlan ? "Saving..." : "Save Plan"}
              </Button>
            </div>
          </motion.div>
        ) : null}

        <div className="grid gap-4">
          {subscriptionPlans.map((plan) => (
            <motion.div
              key={plan._id || `${plan.stripeProductId}-${plan.stripeMonthlyPriceId}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 backdrop-blur-sm rounded-xl p-5 border border-white/10"
            >
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-violet-300" />
                    <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                    {plan.isFeatured ? (
                      <span className="text-[11px] px-2 py-1 rounded-full bg-violet-500/20 text-violet-100 border border-violet-300/30">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-gray-300">
                    <BadgeDollarSign className="w-4 h-4 inline mr-1 text-violet-300" />
                    ${Number(plan.monthlyPrice || 0)} / month ({String(plan.currency || "usd").toUpperCase()})
                  </p>
                  <p className="text-xs text-gray-300">Slug: {plan.slug || "-"}</p>
                  {Array.isArray(plan?.limits) && plan.limits.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-2">
                      {plan.limits.slice(0, 8).map((item, idx) => (
                        <span
                          key={`${item?.key || "limit"}-${idx}`}
                          className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200"
                        >
                          {item?.label || item?.key}: {Number(item?.limit || 0)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`text-[11px] px-2 py-1 rounded-full border ${
                        plan.isArchived
                          ? "bg-rose-500/10 text-rose-100 border-rose-300/30"
                          : "bg-emerald-500/10 text-emerald-100 border-emerald-300/30"
                      }`}
                    >
                      {plan.isArchived ? "Inactive" : "Active"}
                    </span>
                    <span className="text-[11px] px-2 py-1 rounded-full border border-white/20 bg-white/5 text-gray-200">
                      {plan.isPublic ? "Public" : "Hidden"}
                    </span>
                    <span className="text-[11px] px-2 py-1 rounded-full border border-cyan-300/30 bg-cyan-500/10 text-cyan-100">
                      Active Subscribers: {Number(plan?.activeSubscribers || 0)}
                    </span>
                    {plan?.trialEnabled ? (
                      <span className="text-[11px] px-2 py-1 rounded-full border border-indigo-300/30 bg-indigo-500/10 text-indigo-100">
                        Trial: {Number(plan?.trialDays || 0)} days
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-gray-400">
                    Trialing: {Number(plan?.subscriberStats?.trialing || 0)} | Past due:{" "}
                    {Number(plan?.subscriberStats?.past_due || 0)} | Cancel scheduled:{" "}
                    {Number(plan?.subscriberStats?.cancelScheduled || 0)}
                  </p>
                  <p className="text-xs text-gray-400 break-all">Stripe Product: {plan.stripeProductId || "-"}</p>
                  <p className="text-xs text-gray-400 break-all">Stripe Monthly Price: {plan.stripeMonthlyPriceId || "-"}</p>
                  {Array.isArray(plan.services) && plan.services.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {plan.services.slice(0, 8).map((service) => (
                        <span key={service} className="text-[11px] px-2 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200">
                          {service}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {Array.isArray(plan.changeLog) && plan.changeLog.length > 0 ? (
                    <div className="mt-3 rounded-lg border border-white/10 bg-gray-900/35 p-3">
                      <p className="text-xs uppercase tracking-wide text-gray-400 mb-2">Recent Plan Changes</p>
                      <ul className="space-y-2">
                        {plan.changeLog
                          .slice(-3)
                          .reverse()
                          .map((entry, idx) => (
                            <li key={`${entry.action || "change"}-${entry.at || idx}-${idx}`} className="text-xs text-gray-300">
                              <span className="text-violet-200">{entry.action || "plan_updated"}</span>
                              {entry.note ? ` - ${entry.note}` : ""}
                              {entry.at ? (
                                <span className="text-gray-500"> ({new Date(entry.at).toLocaleString()})</span>
                              ) : null}
                            </li>
                          ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
                {plan._id ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => handleEditPlan(plan)}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Plan
                    </Button>
                    <Button
                      onClick={() => handleTogglePlanActivation(plan)}
                      className={`${
                        plan.isArchived
                          ? "bg-emerald-600/80 hover:bg-emerald-600 text-white"
                          : "bg-rose-600/80 hover:bg-rose-600 text-white"
                      }`}
                    >
                      {plan.isArchived ? "Activate" : "Deactivate"}
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-amber-200 bg-amber-500/10 border border-amber-300/30 rounded-md px-2 py-1 h-fit">
                    Stripe-only plan (not in DB yet)
                  </span>
                )}
              </div>
            </motion.div>
          ))}
          {!isFetchingPlans && subscriptionPlans.length === 0 ? (
            <div className="text-center py-8 text-gray-400 border border-dashed border-white/20 rounded-xl bg-white/5">
              No subscription plans found.
            </div>
          ) : null}
        </div>
      </div>
    </TabsContent>
  )
}
