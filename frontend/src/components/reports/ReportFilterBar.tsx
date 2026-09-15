"use client";

import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { CASE_STATUSES } from "@/lib/constants";
import { titleCase } from "@/lib/utils";
import type { Company, ReportFilters } from "@/types";

const STAGE_OPTIONS = [
  "pre_adjudication", "notice_of_adjudication", "nomination", "adjudicator_appointment",
  "referral", "jurisdiction_challenge", "response", "reply", "rejoinder",
  "surrejoinder", "decision", "payment_demand", "enforcement", "closed",
].map((key) => ({ value: key, label: titleCase(key) }));

const PRIORITY_OPTIONS = [
  { value: "critical", label: "High" },
  { value: "attention", label: "Elevated" },
  { value: "healthy", label: "Standard" },
];

export function ReportFilterBar({
  filters,
  onChange,
  clients,
}: {
  filters: ReportFilters;
  onChange: (filters: ReportFilters) => void;
  clients: Company[];
}) {
  function set<K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <Card>
      <CardContent className="grid grid-cols-2 gap-4 py-5 sm:grid-cols-3 lg:grid-cols-6">
        <Input
          label="From"
          type="date"
          value={filters.date_from ?? ""}
          onChange={(e) => set("date_from", e.target.value || undefined)}
        />
        <Input
          label="To"
          type="date"
          value={filters.date_to ?? ""}
          onChange={(e) => set("date_to", e.target.value || undefined)}
        />
        <Select
          label="Client"
          value={filters.client_id ?? ""}
          onChange={(e) => set("client_id", e.target.value || undefined)}
          options={[{ value: "", label: "All clients" }, ...clients.map((c) => ({ value: String(c.id), label: c.name }))]}
        />
        <Select
          label="Status"
          value={filters.status ?? ""}
          onChange={(e) => set("status", e.target.value || undefined)}
          options={[{ value: "", label: "All statuses" }, ...CASE_STATUSES.map((s) => ({ value: s, label: titleCase(s) }))]}
        />
        <Select
          label="Workflow stage"
          value={filters.stage_key ?? ""}
          onChange={(e) => set("stage_key", e.target.value || undefined)}
          options={[{ value: "", label: "All stages" }, ...STAGE_OPTIONS]}
        />
        <Select
          label="Priority"
          value={filters.priority ?? ""}
          onChange={(e) => set("priority", e.target.value || undefined)}
          options={[{ value: "", label: "All priorities" }, ...PRIORITY_OPTIONS]}
        />
      </CardContent>
    </Card>
  );
}
