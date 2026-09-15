import {
  Bell,
  CheckCheck,
  FileText,
  Gavel,
  AlertTriangle,
  CalendarClock,
  FolderUp,
  Info,
} from "lucide-react";
import type { AppNotification } from "@/types";

export const notificationTypeIcon: Record<string, typeof Bell> = {
  "case.created": Gavel,
  "case.status_changed": Info,
  "stage.completed": CheckCheck,
  "stage.overdue": AlertTriangle,
  "deadline.approaching": CalendarClock,
  "document.uploaded": FileText,
  "evidence.uploaded": FolderUp,
};

/** Best-effort link to the case a notification concerns, if any. */
export function notificationLink(n: AppNotification, isStaff: boolean): string | null {
  if (n.link) return n.link;
  if (n.case_id) return isStaff ? `/admin/cases/${n.case_id}` : `/portal/cases/${n.case_id}`;
  return null;
}
