import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { campaignsApi, Campaign, Workspace } from "../lib/api";
import { toast } from "sonner";
import { IconPlus, IconLock, IconCalendarEvent, IconCoin, IconFileDescription } from "@tabler/icons-react";

interface CampaignsProps {
  activeWorkspace: Workspace | null;
}

export default function Campaigns({ activeWorkspace }: CampaignsProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [productDescription, setProductDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [budgetTotal, setBudgetTotal] = useState<number>(1000);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentRole = activeWorkspace?.role ?? "viewer";
  const canWrite = currentRole === "owner" || currentRole === "editor";

  useEffect(() => {
    if (!activeWorkspace) return;
    setLoading(true);
    campaignsApi.list(activeWorkspace.id)
      .then((res) => {
        setCampaigns(res);
        setLoading(false);
      })
      .catch((err) => {
        toast.error("Failed to load campaigns");
        setLoading(false);
      });
  }, [activeWorkspace]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace) return;
    if (!canWrite) {
      toast.error("You do not have permission to create campaigns.");
      return;
    }

    setIsSubmitting(true);
    try {
      const newCampaign = await campaignsApi.create({
        workspace_id: activeWorkspace.id,
        product_description: productDescription,
        goal,
        budget_total: Number(budgetTotal),
        start_date: startDate,
        end_date: endDate,
        platforms_json: platforms,
        status: "draft",
      });
      toast.success("Draft campaign created!");
      setCampaigns([newCampaign, ...campaigns]);
      setIsModalOpen(false);
      // Reset form
      setProductDescription("");
      setGoal("");
      setBudgetTotal(1000);
      setStartDate("");
      setEndDate("");
      setPlatforms([]);
    } catch (err) {
      toast.error("Failed to create campaign");
    } finally {
      setIsSubmitting(false);
    }
  }

  const availablePlatforms = ["Meta / Facebook", "Google Search", "LinkedIn", "YouTube", "Twitter / X"];

  function togglePlatform(plat: string) {
    if (platforms.includes(plat)) {
      setPlatforms(platforms.filter((p) => p !== plat));
    } else {
      setPlatforms([...platforms, plat]);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Campaigns Library</h3>
          <p className="text-sm text-slate-500 mt-1">
            Configure your AI marketing campaigns and view active drafts.
          </p>
        </div>
        {canWrite ? (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold py-2 px-4 rounded-lg transition shadow-sm"
          >
            <IconPlus size={16} /> New Campaign
          </button>
        ) : (
          <button
            disabled
            className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-xs font-semibold py-2 px-4 rounded-lg cursor-not-allowed border border-slate-200 dark:border-slate-700/50"
          >
            <IconLock size={14} /> New Campaign
          </button>
        )}
      </div>

      {/* Campaigns Grid/List */}
      {campaigns.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-12 text-center shadow-sm">
          <IconFileDescription size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h4 className="font-semibold text-slate-700 dark:text-slate-300">No campaigns yet</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Get started by creating your first draft marketing campaign. Once configured, you can generate ad copies and personas using AI.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((camp) => (
            <Link key={camp.id} to={`/campaigns/${camp.id}`} className="block group">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-brand-300 dark:hover:border-brand-800 transition">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className={`text-[10px] px-2 py-0.5 rounded font-medium capitalize ${
                      camp.status === "active" 
                        ? "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-400" 
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}>
                      {camp.status}
                    </span>
                    <div className="flex items-center gap-1 text-slate-400 text-xs">
                      <IconCoin size={14} />
                      <span className="font-semibold text-slate-700 dark:text-slate-300">${camp.budget_total}</span>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 line-clamp-1 mb-1">{camp.goal}</h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500 line-clamp-3 mb-4">
                    {camp.product_description}
                  </p>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-850 pt-4 flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-1">
                    <IconCalendarEvent size={12} />
                    <span>{camp.start_date}</span>
                  </div>
                  <span className="text-brand-500 dark:text-brand-400 font-semibold group-hover:underline">
                    {camp.status === "active" ? "View AI Plan →" : "Open →"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-[2px] flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">Create New Campaign</h4>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm">✕</button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Product/Service Description</label>
                <textarea
                  required
                  rows={3}
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  placeholder="e.g. A premium leather wallet with built-in MagSafe tracking capabilities."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Campaign Goal / Target Action</label>
                <input
                  required
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Increase direct website sales by 25% over Q3"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Total Budget ($)</label>
                  <input
                    required
                    type="number"
                    value={budgetTotal}
                    onChange={(e) => setBudgetTotal(Number(e.target.value))}
                    placeholder="1000"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Target Channels</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {availablePlatforms.map((plat) => (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => togglePlatform(plat)}
                        className={`text-[9px] px-2 py-1 rounded transition border ${
                          platforms.includes(plat)
                            ? "bg-brand-50 border-brand-200 text-brand-600 dark:bg-brand-950/20 dark:border-brand-900/50"
                            : "bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-950 dark:border-slate-800"
                        }`}
                      >
                        {plat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Start Date</label>
                  <input
                    required
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">End Date</label>
                  <input
                    required
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 rounded-lg border border-slate-350 dark:border-slate-700 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg bg-brand-600 hover:bg-brand-700 py-2.5 text-xs font-semibold text-white transition flex items-center justify-center gap-2"
                >
                  {isSubmitting && <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />}
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
