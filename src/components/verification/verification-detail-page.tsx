"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  getOrganisation,
  listVerificationDocuments,
  openVerificationDocument,
  reviewVerificationDocument,
  updateOrganisation,
  type ApiVerificationDocument,
} from "@/lib/api";
import { toast } from "@/lib/toast";
import { markActivity } from "@/lib/use-idle-sign-out";
import {
  mapOrganisationToVerification,
  mapVerificationDocument,
  toApiVerificationStatus,
  verificationStatusDescriptions,
  type VerificationDocument,
  type VerificationReviewStatus,
  type VerificationSubmission,
} from "@/lib/verification";

type DecisionAction = "approve" | "reject" | "request_info";

type VerificationDetailPageProps = {
  organisationId: string;
};

const reviewStatusTone: Record<VerificationReviewStatus, PillTone> = {
  "Pending review": "warning",
  Verified: "success",
  Rejected: "danger",
  "Additional Information Required": "accent",
};

export function VerificationDetailPage({
  organisationId,
}: VerificationDetailPageProps) {
  const router = useRouter();
  const [submission, setSubmission] = useState<VerificationSubmission | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<DecisionAction | null>(null);
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const [apiDocuments, setApiDocuments] = useState<ApiVerificationDocument[]>([]);
  const [docBusyId, setDocBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const loadSubmission = useCallback(async () => {
    setLoading(true);
    try {
      const [organisation, documents] = await Promise.all([
        getOrganisation(organisationId),
        listVerificationDocuments(organisationId),
      ]);
      setApiDocuments(documents.items);
      setSubmission(mapOrganisationToVerification(organisation));
    } catch (error) {
      toast.error(
        "Could not load verification",
        error instanceof Error ? error.message : "Please try again.",
      );
      setSubmission(null);
    } finally {
      setLoading(false);
    }
  }, [organisationId]);

  useEffect(() => {
    void loadSubmission();
  }, [loadSubmission]);

  async function applyDecision() {
    if (!submission || !decision) return;

    if (
      (decision === "reject" || decision === "request_info") &&
      !remarks.trim()
    ) {
      toast.error(
        "Remarks required",
        "Add a short note explaining what the company should correct.",
      );
      return;
    }

    const nextStatus: VerificationReviewStatus =
      decision === "approve"
        ? "Verified"
        : decision === "reject"
          ? "Rejected"
          : "Additional Information Required";

    setSaving(true);
    try {
      const updated = await updateOrganisation(submission.id, {
        verificationStatus: toApiVerificationStatus(nextStatus),
        verificationNotes:
          decision === "approve" ? null : remarks.trim() || null,
      });

      const mapped = mapOrganisationToVerification(updated);
      setSubmission(mapped);
      setDecision(null);
      setRemarks("");

      if (decision === "approve") {
        toast.success(
          "Company Verified Successfully",
          "The company has been approved on Workvale.",
        );
      } else if (decision === "reject") {
        toast.success(
          "Verification Rejected",
          "The company will be notified of the reason.",
        );
      } else {
        toast.success(
          "Request Sent",
          "The company has been notified to provide additional information.",
        );
      }
    } catch (error) {
      toast.error(
        "Decision failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function viewDocument(document: VerificationDocument) {
    setDocBusyId(document.id);
    markActivity();
    try {
      await openVerificationDocument(organisationId, document.id);
    } catch (error) {
      toast.error(
        "Could not open document",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setDocBusyId(null);
    }
  }

  async function reviewDocument(
    document: VerificationDocument,
    status: "accepted" | "rejected",
  ) {
    if (status === "rejected" && !rejectNote.trim()) {
      toast.error("Note required", "Tell the company why the document was rejected.");
      return;
    }
    setDocBusyId(document.id);
    try {
      const updated = await reviewVerificationDocument(organisationId, document.id, {
        status,
        reviewNote: status === "rejected" ? rejectNote.trim() : undefined,
      });
      setApiDocuments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setRejectingId(null);
      setRejectNote("");
      toast.success(
        status === "accepted" ? "Document accepted" : "Document rejected",
        document.fileName,
      );
    } catch (error) {
      toast.error(
        "Review failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setDocBusyId(null);
    }
  }

  const documents = apiDocuments.map(mapVerificationDocument);
  const documentActions = {
    busyId: docBusyId,
    rejectingId,
    rejectNote,
    onView: (document: VerificationDocument) => void viewDocument(document),
    onAccept: (document: VerificationDocument) =>
      void reviewDocument(document, "accepted"),
    onStartReject: (document: VerificationDocument) => {
      setRejectingId(document.id);
      setRejectNote("");
    },
    onCancelReject: () => setRejectingId(null),
    onRejectNoteChange: setRejectNote,
    onConfirmReject: (document: VerificationDocument) =>
      void reviewDocument(document, "rejected"),
  };

  if (loading) {
    return (
      <div className="px-6 pt-8 pb-8 text-sm text-muted lg:px-8">
        Loading verification details…
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="px-6 pt-8 pb-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-navy">
            Verification not found
          </h1>
          <p className="mt-2 text-sm text-muted">
            This company has no verification submission to review.
          </p>
          <button
            type="button"
            onClick={() => router.push("/company-verification")}
            className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Back to verifications
          </button>
        </div>
      </div>
    );
  }

  const certificateDocs = documents.filter(
    (doc) => doc.category === "certificate",
  );
  const supportingDocs = documents.filter(
    (doc) => doc.category === "supporting",
  );

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/company-verification"
            className="text-sm font-semibold text-primary hover:underline"
          >
            ← Back to verification directory
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: submission.accent }}
            >
              {submission.initials}
            </span>
            <div>
              <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy">
                {submission.name}
              </h1>
              <p className="mt-1 text-sm text-muted">
                Submitted on {submission.submittedOn}
              </p>
            </div>
          </div>
        </div>
        <Pill tone={reviewStatusTone[submission.status]}>
          {submission.status}
        </Pill>
      </div>

      <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <p className="text-sm font-semibold text-navy">Current status</p>
        <p className="mt-1 text-sm text-muted">
          {verificationStatusDescriptions[submission.status]}
        </p>
        {submission.notes ? (
          <p className="mt-3 rounded-xl bg-surface px-4 py-3 text-sm text-navy">
            <span className="font-semibold">Latest remarks: </span>
            {submission.notes}
          </p>
        ) : null}
      </div>

      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <h2 className="text-base font-semibold text-navy">Company Information</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <InfoRow label="Company Name" value={submission.name} />
          <InfoRow
            label="Business Registration Number"
            value={submission.registrationNo}
          />
          <InfoRow label="Business Type" value={submission.businessType} />
          <InfoRow label="Industry" value={submission.industry} />
          <InfoRow label="Official Email" value={submission.email || "—"} />
          <InfoRow label="Phone Number" value={submission.phone || "—"} />
          <div className="sm:col-span-2">
            <InfoRow label="Business Address" value={submission.address} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <h2 className="text-base font-semibold text-navy">Submitted Documents</h2>
        <div className="mt-4 space-y-5">
          <DocumentGroup
            title="Certificate of Incorporation / Business Registration"
            documents={certificateDocs}
            actions={documentActions}
          />
          <DocumentGroup
            title="Other Supporting Documents"
            documents={supportingDocs}
            actions={documentActions}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <h2 className="text-base font-semibold text-navy">
          Verification Decision
        </h2>
        <p className="mt-1 text-sm text-muted">
          Approve, reject, or ask the company for more information.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDecision("approve");
              setRemarks("");
            }}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Approve Verification
          </button>
          <button
            type="button"
            onClick={() => setDecision("reject")}
            className="rounded-xl border border-danger/30 bg-[#fdecee] px-4 py-2.5 text-sm font-semibold text-danger hover:opacity-90"
          >
            Reject Verification
          </button>
          <button
            type="button"
            onClick={() => setDecision("request_info")}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Request Additional Information
          </button>
        </div>
      </section>

      {decision ? (
        <DecisionModal
          action={decision}
          companyName={submission.name}
          remarks={remarks}
          busy={saving}
          onRemarksChange={setRemarks}
          onCancel={() => {
            if (saving) return;
            setDecision(null);
            setRemarks("");
          }}
          onConfirm={() => {
            void applyDecision();
          }}
        />
      ) : null}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-navy">{value}</p>
    </div>
  );
}

type DocumentActions = {
  busyId: string | null;
  rejectingId: string | null;
  rejectNote: string;
  onView: (document: VerificationDocument) => void;
  onAccept: (document: VerificationDocument) => void;
  onStartReject: (document: VerificationDocument) => void;
  onCancelReject: () => void;
  onRejectNoteChange: (value: string) => void;
  onConfirmReject: (document: VerificationDocument) => void;
};

const DOCUMENT_STATUS_STYLES: Record<VerificationDocument["status"], string> = {
  pending: "bg-surface text-muted",
  accepted: "bg-[#e8f9ea] text-primary",
  rejected: "bg-[#fdecee] text-danger",
};

function DocumentGroup({
  title,
  documents,
  actions,
}: {
  title: string;
  documents: VerificationDocument[];
  actions: DocumentActions;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-navy">{title}</h3>
      <ul className="mt-2 space-y-2">
        {documents.length === 0 ? (
          <li className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted">
            No documents in this category.
          </li>
        ) : (
          documents.map((document) => (
            <li
              key={document.id}
              className="rounded-xl border border-border px-4 py-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy">
                    {document.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {document.fileName} · Submitted {document.submittedOn}
                  </p>
                  {document.status === "rejected" && document.reviewNote ? (
                    <p className="mt-1 text-xs text-danger">
                      {document.reviewNote}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${DOCUMENT_STATUS_STYLES[document.status]}`}
                  >
                    {document.status}
                  </span>
                  <button
                    type="button"
                    disabled={actions.busyId === document.id}
                    onClick={() => actions.onView(document)}
                    className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                  >
                    View
                  </button>
                  {document.status !== "accepted" ? (
                    <button
                      type="button"
                      disabled={actions.busyId === document.id}
                      onClick={() => actions.onAccept(document)}
                      className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                    >
                      Accept
                    </button>
                  ) : null}
                  {document.status !== "rejected" ? (
                    <button
                      type="button"
                      disabled={actions.busyId === document.id}
                      onClick={() => actions.onStartReject(document)}
                      className="rounded-xl border border-danger/30 px-3 py-2 text-sm font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                    >
                      Reject
                    </button>
                  ) : null}
                </div>
              </div>
              {actions.rejectingId === document.id ? (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    value={actions.rejectNote}
                    onChange={(event) =>
                      actions.onRejectNoteChange(event.target.value)
                    }
                    placeholder="Why is this document rejected?"
                    className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-navy outline-none focus:border-primary focus:bg-white"
                  />
                  <button
                    type="button"
                    disabled={actions.busyId === document.id}
                    onClick={() => actions.onConfirmReject(document)}
                    className="rounded-xl bg-danger px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    Confirm reject
                  </button>
                  <button
                    type="button"
                    onClick={actions.onCancelReject}
                    className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-navy hover:bg-surface"
                  >
                    Cancel
                  </button>
                </div>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function DecisionModal({
  action,
  companyName,
  remarks,
  busy,
  onRemarksChange,
  onCancel,
  onConfirm,
}: {
  action: DecisionAction;
  companyName: string;
  remarks: string;
  busy: boolean;
  onRemarksChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    approve: {
      title: "Approve verification?",
      body: `Confirm that ${companyName} has been verified and approved on Workvale.`,
      confirm: "Approve Verification",
      needsRemarks: false,
    },
    reject: {
      title: "Reject verification?",
      body: `Decline verification for ${companyName}. Add remarks so the company knows what to correct.`,
      confirm: "Reject Verification",
      needsRemarks: true,
    },
    request_info: {
      title: "Request additional information?",
      body: `Ask ${companyName} to provide more information or documents.`,
      confirm: "Send Request",
      needsRemarks: true,
    },
  }[action];

  return (
    <ConfirmDialog
      title={copy.title}
      description={copy.body}
      confirmLabel={copy.confirm}
      tone={action === "reject" ? "danger" : "primary"}
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {copy.needsRemarks ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Remarks
          </span>
          <textarea
            value={remarks}
            onChange={(event) => onRemarksChange(event.target.value)}
            rows={4}
            placeholder="Explain what needs to be corrected or provided…"
            className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
          />
        </label>
      ) : null}
    </ConfirmDialog>
  );
}
