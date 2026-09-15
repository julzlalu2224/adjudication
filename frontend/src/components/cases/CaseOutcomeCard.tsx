"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { api } from "@/lib/api";
import { OUTCOME_OPTIONS, SETTLEMENT_STATUS_OPTIONS } from "@/lib/constants";
import type { AdjudicationCase } from "@/types";
import { Gavel } from "lucide-react";
import { useState } from "react";

export function CaseOutcomeCard({
  caseData: c,
  onSaved,
}: {
  caseData: AdjudicationCase;
  onSaved?: () => void;
}) {
  const [form, setForm] = useState({
    decision_date: c.decision_date ?? "",
    outcome: c.outcome ?? "",
    amount_awarded: c.amount_awarded ?? "",
    costs_awarded: c.costs_awarded ?? "",
    settlement_status: c.settlement_status ?? "none",
    case_summary: c.case_summary ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await api.put(`/admin/cases/${c.id}`, {
        decision_date: form.decision_date || null,
        outcome: form.outcome || null,
        amount_awarded: form.amount_awarded || null,
        costs_awarded: form.costs_awarded || null,
        settlement_status: form.settlement_status || null,
        case_summary: form.case_summary || null,
      });
      onSaved?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gavel className="h-4 w-4 text-muted" /> Decision &amp; outcome
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Decision date"
            type="date"
            value={form.decision_date ?? ""}
            onChange={(e) => setForm({ ...form, decision_date: e.target.value })}
          />
          <Select
            label="Outcome"
            value={form.outcome}
            onChange={(e) => setForm({ ...form, outcome: e.target.value })}
            options={OUTCOME_OPTIONS}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount awarded (£)"
            type="number"
            value={form.amount_awarded ?? ""}
            onChange={(e) => setForm({ ...form, amount_awarded: e.target.value })}
          />
          <Input
            label="Costs awarded (£)"
            type="number"
            value={form.costs_awarded ?? ""}
            onChange={(e) => setForm({ ...form, costs_awarded: e.target.value })}
          />
        </div>
        <Select
          label="Settlement status"
          value={form.settlement_status ?? "none"}
          onChange={(e) => setForm({ ...form, settlement_status: e.target.value })}
          options={SETTLEMENT_STATUS_OPTIONS}
        />
        <Textarea
          label="Case summary"
          rows={3}
          value={form.case_summary ?? ""}
          onChange={(e) => setForm({ ...form, case_summary: e.target.value })}
          placeholder="Brief summary of the outcome for reporting…"
        />
        <div className="flex justify-end">
          <Button size="sm" loading={saving} onClick={save}>
            Save outcome
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
