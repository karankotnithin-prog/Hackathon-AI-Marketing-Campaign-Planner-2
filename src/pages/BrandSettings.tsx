import { useState, useEffect } from "react";
import { campaignsApi, Workspace } from "../lib/api";
import { toast } from "sonner";
import { IconSettings, IconLock } from "@tabler/icons-react";

interface BrandSettingsProps {
  activeWorkspace: Workspace | null;
  setActiveWorkspace: (ws: Workspace | null) => void;
  workspaces: Workspace[];
  setWorkspaces: (ws: Workspace[]) => void;
}

export default function BrandSettings({ 
  activeWorkspace, 
  setActiveWorkspace,
  workspaces,
  setWorkspaces 
}: BrandSettingsProps) {
  const [industry, setIndustry] = useState("");
  const [brandTone, setBrandTone] = useState("professional");
  const [targetAudience, setTargetAudience] = useState("");
  const [targetCac, setTargetCac] = useState<number>(50);
  const [isSaving, setIsSaving] = useState(false);

  const currentRole = activeWorkspace?.role ?? "viewer";
  const canEdit = currentRole === "owner" || currentRole === "editor";

  useEffect(() => {
    if (!activeWorkspace) return;
    setIndustry(activeWorkspace.industry || "");
    const info = activeWorkspace.brand_info_json || {};
    setBrandTone(info.tone || "professional");
    setTargetAudience(info.target_audience || "");
    const benchmark = activeWorkspace.benchmark_data_json || {};
    setTargetCac(benchmark.target_cac || 50);
  }, [activeWorkspace]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace) return;
    if (!canEdit) {
      toast.error("You do not have permission to modify brand settings.");
      return;
    }

    setIsSaving(true);
    try {
      const updated = await campaignsApi.updateBrand(activeWorkspace.id, {
        industry,
        brand_info_json: {
          tone: brandTone,
          target_audience: targetAudience,
        },
        benchmark_data_json: {
          target_cac: Number(targetCac),
        },
      });

      toast.success("Brand configurations updated!");
      
      // Update active workspace state
      const nextWs = {
        ...activeWorkspace,
        industry,
        brand_info_json: {
          tone: brandTone,
          target_audience: targetAudience,
        },
        benchmark_data_json: {
          target_cac: Number(targetCac),
        },
      };
      
      setActiveWorkspace(nextWs);
      setWorkspaces(workspaces.map((w) => w.id === activeWorkspace.id ? nextWs : w));
    } catch (err) {
      toast.error("Failed to update brand settings");
    } finally {
      setIsSaving(false);
    }
  }

  if (!activeWorkspace) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Brand Settings</h3>
        <p className="text-sm text-slate-500 mt-1">
          Configure industry guidelines, target goals, and brand tone. These settings guide Gemini during AI creation.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm relative overflow-hidden">
        {!canEdit && (
          <div className="absolute inset-0 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-[1px] flex flex-col items-center justify-center p-6 text-center z-10">
            <IconLock size={32} className="text-slate-400 mb-2" />
            <p className="font-semibold text-sm">Editor/Owner Permission Required</p>
            <p className="text-xs text-slate-400 mt-1 max-w-[240px]">
              Only workspace owners or editors can save configuration modifications.
            </p>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Industry / Market Sector</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. SaaS, E-commerce, Retail"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Brand Voice & Tone</label>
              <select
                value={brandTone}
                onChange={(e) => setBrandTone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
              >
                <option value="professional">Professional & Authoritative</option>
                <option value="friendly">Friendly & Casual</option>
                <option value="witty">Humorous & Witty</option>
                <option value="bold">Bold & Disruptive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Detailed Target Audience Description</label>
            <textarea
              rows={4}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Describe your ideal customers (e.g. Tech-savvy professionals aged 25-40 interested in productivity hacks and remote work setup tools...)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
            />
          </div>

          <div className="border-t border-slate-100 dark:border-slate-850 pt-6">
            <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-200 mb-4">Benchmark Goals</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Target Customer Acquisition Cost (CAC) ($)</label>
                <input
                  type="number"
                  value={targetCac}
                  onChange={(e) => setTargetCac(Number(e.target.value))}
                  placeholder="50"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 focus:ring-brand-200"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold py-2.5 px-6 rounded-lg transition shadow-sm"
          >
            {isSaving && <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />}
            Save Configuration
          </button>
        </form>
      </div>
    </div>
  );
}
