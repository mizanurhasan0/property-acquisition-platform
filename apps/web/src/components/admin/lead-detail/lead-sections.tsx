"use client";
import { Mail, Phone } from "lucide-react";
import type { LeadActivityDto, LeadDto } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Panel } from "../panel";
import { EmptyState } from "../empty-state";
import { CopyButton } from "../ui/copy-button";
import {
  CONDITION_LABELS,
  CONTACT_METHOD_LABELS,
  OWNER_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  SOURCE_LABELS,
  STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatEuro,
  formatNumber,
} from "../labels";
import { DetailList, DetailRow } from "../detail-list";
import { LeadFiles } from "./lead-files";
import { Timeline, activityTitle } from "./timeline";

export function OwnerPanel({ lead }: { lead: LeadDto }) {
  const tel = lead.owner.phone.replace(/[^\d+]/g, "");
  return (
    <Panel
      id="owner"
      title="Owner"
      actions={
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button asChild size="sm">
            <a
              href={`mailto:${lead.owner.email}?subject=${encodeURIComponent(`Your property enquiry ${lead.leadNumber}`)}`}
            >
              <Mail aria-hidden className="size-4" /> Email
            </a>
          </Button>
          <Button asChild size="sm" variant="secondary">
            <a href={`tel:${tel}`}>
              <Phone aria-hidden className="size-4" /> Call
            </a>
          </Button>
        </div>
      }
    >
      <DetailList>
        <DetailRow label="Name">
          {lead.owner.firstName} {lead.owner.lastName}
        </DetailRow>
        <DetailRow label="Ownership">{OWNER_TYPE_LABELS[lead.owner.type]}</DetailRow>
        <DetailRow label="Email">
          <span className="inline-flex max-w-full items-center gap-1">
            <a
              href={`mailto:${lead.owner.email}`}
              className="break-all text-brand underline underline-offset-2"
            >
              {lead.owner.email}
            </a>
            <CopyButton value={lead.owner.email} label="email address" />
          </span>
        </DetailRow>
        <DetailRow label="Phone">
          <span className="inline-flex items-center gap-1">
            <a href={`tel:${tel}`} className="text-brand underline underline-offset-2">
              {lead.owner.phone}
            </a>
            <CopyButton value={lead.owner.phone} label="phone number" />
          </span>
        </DetailRow>
        <DetailRow label="Preferred contact">
          {CONTACT_METHOD_LABELS[lead.owner.preferredContactMethod]}
        </DetailRow>
      </DetailList>
    </Panel>
  );
}

export function PropertyPanel({ lead }: { lead: LeadDto }) {
  const a = lead.property.address;
  return (
    <Panel id="property" title="Property">
      <DetailList>
        <DetailRow label="Type">{PROPERTY_TYPE_LABELS[lead.property.type]}</DetailRow>
        <DetailRow label="Address">
          {a.street} {a.houseNumber}, {a.postalCode} {a.city}, {a.country}
        </DetailRow>
        <DetailRow label="Living area">{formatNumber(lead.property.livingArea)} m²</DetailRow>
        <DetailRow label="Units">{formatNumber(lead.property.unitCount)}</DetailRow>
        <DetailRow label="Built">{lead.property.constructionYear}</DetailRow>
        <DetailRow label="Condition">{CONDITION_LABELS[lead.property.condition]}</DetailRow>
        {lead.property.description && (
          <DetailRow label="Description">
            <span className="whitespace-pre-wrap">{lead.property.description}</span>
          </DetailRow>
        )}
      </DetailList>
    </Panel>
  );
}

export function RentalPanel({ lead }: { lead: LeadDto }) {
  return (
    <Panel id="rental" title="Rental details">
      <DetailList>
        <DetailRow label="Currently rented">{lead.rental.isRented ? "Yes" : "No"}</DetailRow>
        {lead.rental.isRented && (
          <>
            {lead.rental.tenantCount !== undefined && (
              <DetailRow label="Tenants">{formatNumber(lead.rental.tenantCount)}</DetailRow>
            )}
            {lead.rental.monthlyRent !== undefined && (
              <DetailRow label="Monthly rent">{formatEuro(lead.rental.monthlyRent)}</DetailRow>
            )}
            {lead.rental.agreementInformation && (
              <DetailRow label="Agreement">
                <span className="whitespace-pre-wrap">{lead.rental.agreementInformation}</span>
              </DetailRow>
            )}
          </>
        )}
      </DetailList>
    </Panel>
  );
}

export function MessagePanel({ lead }: { lead: LeadDto }) {
  return (
    <Panel id="message" title="Message from owner">
      {lead.message ? (
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{lead.message}</p>
      ) : (
        <p className="text-sm text-muted">No message was left.</p>
      )}
    </Panel>
  );
}

export function FilesPanel({ lead }: { lead: LeadDto }) {
  return (
    <Panel
      id="files"
      title="Uploaded files"
      description={
        lead.files.length
          ? `${lead.files.length} file${lead.files.length === 1 ? "" : "s"}`
          : undefined
      }
    >
      <LeadFiles files={lead.files} />
    </Panel>
  );
}

export function SubmissionPanel({ lead }: { lead: LeadDto }) {
  return (
    <Panel id="consents" title="Submission">
      <DetailList>
        <DetailRow label="Submitted">{formatDateTime(lead.createdAt)}</DetailRow>
        <DetailRow label="Source">{SOURCE_LABELS[lead.source]}</DetailRow>
        <DetailRow label="Privacy consent">
          {lead.consents.privacyAccepted
            ? `Accepted ${formatDate(lead.consents.acceptedAt)}`
            : "Not given"}
        </DetailRow>
        <DetailRow label="Marketing consent">
          {lead.consents.marketingAccepted ? "Accepted" : "Not given"}
        </DetailRow>
      </DetailList>
    </Panel>
  );
}

export function StatusHistoryPanel({ lead }: { lead: LeadDto }) {
  const history = [...lead.statusHistory].sort((x, y) => +new Date(y.at) - +new Date(x.at));
  return (
    <Panel id="history" title="Status history">
      {history.length === 0 ? (
        <p className="text-sm text-muted">No status changes recorded.</p>
      ) : (
        <Timeline
          items={history.map((h, i) => ({
            key: `${h.at}-${i}`,
            title: (
              <>
                {h.from ? <>{STATUS_LABELS[h.from]} → </> : null}
                <b className="font-medium">{STATUS_LABELS[h.to]}</b>
              </>
            ),
            detail: h.note,
            meta: `${h.changedBy} · ${formatDateTime(h.at)}`,
          }))}
        />
      )}
    </Panel>
  );
}

export function ActivityPanel({ activities }: { activities: LeadActivityDto[] }) {
  const acts = [...activities].sort((x, y) => +new Date(y.createdAt) - +new Date(x.createdAt));
  return (
    <Panel id="activity" title="Activity">
      {acts.length === 0 ? (
        <EmptyState title="No activity yet" />
      ) : (
        <Timeline
          items={acts.map((x) => ({
            key: x._id,
            title: activityTitle(x),
            detail: x.note,
            meta: `${x.performedBy} · ${formatDateTime(x.createdAt)}`,
          }))}
        />
      )}
    </Panel>
  );
}
