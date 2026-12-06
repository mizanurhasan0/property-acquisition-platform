"use client";
import type { LeadDetailDto } from "@huurbaken/shared";
import { useSession } from "../session";
import { DeleteLead } from "./delete-lead";
import { LeadNotes } from "./lead-notes";
import {
  ActivityPanel,
  FilesPanel,
  MessagePanel,
  OwnerPanel,
  PropertyPanel,
  RentalPanel,
  StatusHistoryPanel,
  SubmissionPanel,
} from "./lead-sections";
import { StatusChanger } from "./status-changer";

export function LeadDetailBody({
  detail,
  onChanged,
}: {
  detail: LeadDetailDto;
  onChanged: () => Promise<void>;
}) {
  const { admin } = useSession();
  const { lead, activities } = detail;
  return (
    <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] print:block print:space-y-4">
      <div className="min-w-0 space-y-4 sm:space-y-6">
        <OwnerPanel lead={lead} />
        <PropertyPanel lead={lead} />
        <RentalPanel lead={lead} />
        <MessagePanel lead={lead} />
        <FilesPanel lead={lead} />
        <SubmissionPanel lead={lead} />
      </div>
      <div className="min-w-0 space-y-4 sm:space-y-6">
        <div className="print:hidden">
          <StatusChanger lead={lead} onChanged={onChanged} />
        </div>
        <LeadNotes lead={lead} onChanged={onChanged} />
        <StatusHistoryPanel lead={lead} />
        <ActivityPanel activities={activities} />
        {admin.role === "admin" && <DeleteLead lead={lead} />}
      </div>
    </div>
  );
}
