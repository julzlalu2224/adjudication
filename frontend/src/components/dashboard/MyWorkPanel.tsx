"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DashboardCaseRow } from "@/components/dashboard/DashboardCaseRow";
import type { MyWork } from "@/types";
import { Briefcase, Eye, Clock3, History } from "lucide-react";
import { useState } from "react";

const TABS: { key: keyof MyWork; label: string; icon: typeof Briefcase }[] = [
  { key: "owned", label: "My cases", icon: Briefcase },
  { key: "awaiting_review", label: "Awaiting my review", icon: Eye },
  { key: "approaching_deadline", label: "Approaching deadline", icon: Clock3 },
  { key: "recently_assigned", label: "Recently assigned", icon: History },
];

export function MyWorkPanel({ data, basePath }: { data: MyWork; basePath: string }) {
  const [tab, setTab] = useState<keyof MyWork>("owned");
  const items = data[tab];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-muted" /> My work
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={
                  active
                    ? "flex items-center gap-1.5 rounded-lg bg-fg px-2.5 py-1.5 text-xs font-medium text-background cursor-pointer"
                    : "flex items-center gap-1.5 rounded-lg bg-panel px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:text-fg cursor-pointer"
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                <span className="rounded-full bg-black/10 px-1.5 text-[10px] dark:bg-white/10">
                  {data[t.key].length}
                </span>
              </button>
            );
          })}
        </div>

        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">Nothing here right now.</p>
        ) : (
          <div className="max-h-72 space-y-0.5 overflow-y-auto">
            {items.map((item) => (
              <DashboardCaseRow
                key={item.case_id}
                href={`${basePath}/${item.case_id}`}
                title={item.title}
                reference={item.case_reference}
                clientCompany={item.client_company}
                stageTitle={item.stage_title}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
