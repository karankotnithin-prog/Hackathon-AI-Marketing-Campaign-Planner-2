import { Workspace } from "../lib/api";
import { IconSpeakerphone, IconTrendingUp, IconUsers } from "@tabler/icons-react";

interface DashboardProps {
  activeWorkspace: Workspace | null;
}

export default function Dashboard({ activeWorkspace }: DashboardProps) {
  if (!activeWorkspace) return null;

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-sm">
        <h3 className="text-xl font-bold">Welcome to {activeWorkspace.name}!</h3>
        <p className="text-sm text-brand-100 mt-1">
          Industry: {activeWorkspace.industry || "Not specified"} | Your Role: {activeWorkspace.role}
        </p>
      </div>

      {/* Stats Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">Active Campaigns</span>
            <h4 className="text-2xl font-bold mt-1">0</h4>
          </div>
          <div className="p-3 bg-brand-50 dark:bg-brand-950/20 text-brand-600 dark:text-brand-400 rounded-xl">
            <IconSpeakerphone size={24} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">Ad Spend Utilized</span>
            <h4 className="text-2xl font-bold mt-1">$0.00</h4>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <IconTrendingUp size={24} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">Workspace Members</span>
            <h4 className="text-2xl font-bold mt-1">1</h4>
          </div>
          <div className="p-3 bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 rounded-xl">
            <IconUsers size={24} />
          </div>
        </div>
      </div>

      {/* Next steps / Getting Started */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm">
        <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Phase 3+ Getting Started Checklist</h4>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-brand-100 dark:bg-brand-950 text-brand-600 dark:text-brand-400 flex items-center justify-center text-xs font-bold mt-0.5">1</div>
            <div>
              <p className="text-sm font-medium">Configure Workspace</p>
              <p className="text-xs text-slate-400">Add brand tone, audience guidelines, and target budget rules.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center text-xs font-bold mt-0.5">2</div>
            <div>
              <p className="text-sm font-medium text-slate-400">Generate AI Campaign (Phase 5)</p>
              <p className="text-xs text-slate-400">Input your product details and target goals for Gemini to draft creative plans.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center text-xs font-bold mt-0.5">3</div>
            <div>
              <p className="text-sm font-medium text-slate-400">Invite Team Collaborators</p>
              <p className="text-xs text-slate-400">Add editors or client viewers to review draft campaigns side-by-side.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
