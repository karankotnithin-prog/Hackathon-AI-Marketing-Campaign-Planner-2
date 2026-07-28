import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { campaignsApi, ApiError } from "../lib/api";
import { toast } from "sonner";
import {
  IconSparkles, IconUser, IconSpeakerphone, IconCoin,
  IconCalendar, IconKey, IconArrowLeft, IconLoader2
} from "@tabler/icons-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

async function apiFetch<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = localStorage.getItem("access_token") ?? sessionStorage.getItem("access_token");
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json();
  if (!res.ok || json.ok === false) throw new Error(json.error ?? "Request failed");
  return json.data as T;
}

type Tab = "personas" | "ad_copy" | "budget" | "keywords" | "schedule";

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState<any>(null);
  const [results, setResults] = useState<any>(null);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("personas");

  useEffect(() => {
    if (!id) return;
    Promise.all([
      apiFetch<any>(`/campaigns/${id}`).catch(() => null),
      apiFetch<any>(`/ai/campaigns/${id}/results`).catch(() => null),
    ]).then(([camp, res]) => {
      setCampaign(camp?.campaign ?? camp);
      if (res && (res.personas?.length || res.ad_copy?.length)) setResults(res);
      setLoading(false);
    });
  }, [id]);

  async function handleGenerate() {
    if (!id) return;
    setGenerating(true);
    try {
      const data = await apiFetch<any>(`/ai/campaigns/${id}/generate`, "POST");
      toast.success("✨ AI plan generated successfully!");
      // Reload results
      const res = await apiFetch<any>(`/ai/campaigns/${id}/results`);
      setResults(res);
      if (campaign) setCampaign({ ...campaign, status: "active" });
    } catch (e: any) {
      toast.error(e.message || "Generation failed. Check your Gemini API key.");
    } finally {
      setGenerating(false);
    }
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "personas", label: "Target Personas", icon: <IconUser size={16} /> },
    { key: "ad_copy", label: "Ad Copy", icon: <IconSpeakerphone size={16} /> },
    { key: "budget", label: "Budget Split", icon: <IconCoin size={16} /> },
    { key: "keywords", label: "Keywords", icon: <IconKey size={16} /> },
    { key: "schedule", label: "Schedule", icon: <IconCalendar size={16} /> },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <IconLoader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  const hasResults = results && (results.personas?.length || results.ad_copy?.length);
  const personas = results?.personas?.flatMap((p: any) => p.ai_original_json || p.edited_json || []) ?? [];
  const adCopy = results?.ad_copy?.map((a: any) => a.ai_original_json || a.edited_json) ?? [];
  const budgetAlloc = results?.budget_allocation?.flatMap((b: any) => b.ai_original_json || b.edited_json || []) ?? [];
  const keywords = results?.keywords?.flatMap((k: any) => k.ai_original_json || k.edited_json || []) ?? [];
  const schedule = results?.schedule ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate("/campaigns")}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-brand-600 mb-2 transition"
          >
            <IconArrowLeft size={14} /> Back to campaigns
          </button>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">
            {campaign?.goal || "Campaign Detail"}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {campaign?.product_description} · ${campaign?.budget_total} · {campaign?.start_date} → {campaign?.end_date}
          </p>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white text-sm font-semibold py-2.5 px-5 rounded-xl transition shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {generating ? (
            <IconLoader2 size={18} className="animate-spin" />
          ) : (
            <IconSparkles size={18} />
          )}
          {generating ? "Generating with Gemini…" : hasResults ? "Regenerate Plan" : "Generate with AI ✨"}
        </button>
      </div>

      {/* No results yet */}
      {!hasResults && !generating && (
        <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-brand-200 dark:border-brand-900/40 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-brand-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <IconSparkles size={32} className="text-white" />
          </div>
          <h4 className="font-bold text-lg text-slate-800 dark:text-slate-200">Ready for AI generation</h4>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Click <strong>"Generate with AI ✨"</strong> above to let Gemini create your full marketing plan —
            personas, ad copy, budget allocation, keywords, and a content schedule.
          </p>
        </div>
      )}

      {/* Generating spinner */}
      {generating && (
        <div className="bg-gradient-to-r from-brand-50 to-indigo-50 dark:from-brand-950/20 dark:to-indigo-950/20 border border-brand-200 dark:border-brand-900/40 rounded-2xl p-8 text-center">
          <IconLoader2 size={40} className="animate-spin text-brand-600 mx-auto mb-3" />
          <p className="font-semibold text-brand-700 dark:text-brand-400">Gemini is crafting your campaign plan…</p>
          <p className="text-xs text-slate-500 mt-1">This takes 10–20 seconds. Hang tight!</p>
        </div>
      )}

      {/* Results tabs */}
      {hasResults && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-100 dark:border-slate-800/60 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold whitespace-nowrap transition border-b-2 ${
                  activeTab === tab.key
                    ? "border-brand-600 text-brand-600 dark:text-brand-400"
                    : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Personas Tab */}
            {activeTab === "personas" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {personas.map((p: any, i: number) => (
                  <div key={i} className="border border-slate-200 dark:border-slate-700/60 rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-indigo-500 flex items-center justify-center text-white font-bold text-sm">
                        {p.name?.[0] ?? "P"}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{p.name}</p>
                        <p className="text-[10px] text-slate-400">{p.job_title} · {p.age_range}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{p.summary}</p>
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase mb-1">Pain Points</p>
                      <ul className="space-y-0.5">
                        {(p.pain_points || []).map((pt: string, j: number) => (
                          <li key={j} className="text-[11px] text-red-600 dark:text-red-400 flex gap-1"><span>•</span>{pt}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase mb-1">Motivations</p>
                      <ul className="space-y-0.5">
                        {(p.motivations || []).map((m: string, j: number) => (
                          <li key={j} className="text-[11px] text-emerald-600 dark:text-emerald-400 flex gap-1"><span>•</span>{m}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(p.preferred_channels || []).map((c: string, j: number) => (
                        <span key={j} className="text-[9px] px-2 py-0.5 bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400 rounded-full">{c}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Ad Copy Tab */}
            {activeTab === "ad_copy" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {adCopy.map((ad: any, i: number) => (
                  <div key={i} className="border border-slate-200 dark:border-slate-700/60 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded">{ad.platform}</span>
                      <span className="text-[10px] text-slate-400">{ad.character_count} chars</span>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase">Headline</p>
                      <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{ad.headline}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase">Body Copy</p>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{ad.body}</p>
                    </div>
                    <div className="bg-brand-50 dark:bg-brand-950/20 rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 dark:text-brand-400">
                      CTA: {ad.cta}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Budget Tab */}
            {activeTab === "budget" && (
              <div className="space-y-3">
                {budgetAlloc.map((b: any, i: number) => (
                  <div key={i} className="flex items-center gap-4 border border-slate-200 dark:border-slate-700/60 rounded-xl p-4">
                    <div className="w-16 text-center">
                      <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{b.percentage}%</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{b.platform}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{b.rationale}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800 dark:text-slate-200">${b.amount?.toFixed(2)}</p>
                      <p className="text-[10px] text-slate-400">allocated</p>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800/60 pt-3 px-1">
                  <span className="text-sm font-semibold text-slate-500">Total Budget</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">${campaign?.budget_total}</span>
                </div>
              </div>
            )}

            {/* Keywords Tab */}
            {activeTab === "keywords" && (
              <div className="flex flex-wrap gap-2">
                {keywords.map((kw: string, i: number) => (
                  <span key={i} className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm px-3 py-1.5 rounded-full font-medium">
                    #{kw}
                  </span>
                ))}
              </div>
            )}

            {/* Schedule Tab */}
            {activeTab === "schedule" && (
              <div className="space-y-3">
                {schedule.map((item: any, i: number) => (
                  <div key={i} className="flex items-start gap-4 border border-slate-200 dark:border-slate-700/60 rounded-xl p-4">
                    <div className="text-center min-w-[48px]">
                      <p className="text-xs text-slate-400">Date</p>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">{item.scheduled_date}</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-medium bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 px-2 py-0.5 rounded">{item.platform}</span>
                        <span className="text-[10px] text-slate-400 capitalize">{item.status}</span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{item.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
