"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useClub } from "@/context/ClubContext";
import ModalSheet from "@/components/ModalSheet";
import { Announcement, AnnouncementType } from "@/types";
import {
  Megaphone,
  BarChart2,
  Plus,
  Pin,
  Trash2,
  Lock,
  Unlock,
  Check,
  Clock,
  Mail,
  Users,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

function formatRelativeTime(iso: string): string {
  if (!iso) return "";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDeadlineLabel(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function AnnouncementsContent() {
  const searchParams = useSearchParams();
  const highlightedId = searchParams.get("id");

  const {
    currentUser,
    users,
    announcements,
    pollVotes,
    userNotifications,
    refreshFromCloud,
    createAnnouncement,
    toggleAnnouncementPin,
    togglePollClosed,
    deleteAnnouncement,
    castPollVote,
    markNotificationRead,
  } = useClub();

  const isAdmin = currentUser?.role === "admin";
  const activeMemberCount = useMemo(
    () => users.filter((u) => u.role === "member").length,
    [users]
  );

  const [filter, setFilter] = useState<"all" | "notice" | "poll">("all");
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create Modal states
  const [createOpen, setCreateOpen] = useState(false);
  const [postType, setPostType] = useState<AnnouncementType>("notice");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [closesAt, setClosesAt] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [testEmailToAdminOnly, setTestEmailToAdminOnly] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Multi-select draft selections per poll id
  const [multiDrafts, setMultiDrafts] = useState<Record<string, string[]>>({});
  // Admin voter breakdown expanded state per poll id
  const [expandedVoters, setExpandedVoters] = useState<Record<string, boolean>>(
    {}
  );
  // Delete confirmation target
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  // Auto-mark matching notification as read when arriving from a notification link
  useEffect(() => {
    if (!highlightedId) return;
    const matchingNotif = userNotifications.find(
      (n) => n.announcementId === highlightedId
    );
    if (matchingNotif) {
      markNotificationRead(matchingNotif.id);
    }
  }, [highlightedId, userNotifications, markNotificationRead]);

  const filteredAnnouncements = useMemo(() => {
    const list =
      filter === "all"
        ? announcements
        : announcements.filter((a) => a.type === filter);
    return [...list].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [announcements, filter]);

  const noticeCount = useMemo(
    () => announcements.filter((a) => a.type === "notice").length,
    [announcements]
  );
  const pollCount = useMemo(
    () => announcements.filter((a) => a.type === "poll").length,
    [announcements]
  );

  const resetCreateForm = (type: AnnouncementType = "notice") => {
    setPostType(type);
    setTitle("");
    setBody("");
    setPollOptions(["", ""]);
    setAllowMultiple(false);
    setIsPinned(false);
    setClosesAt("");
    setSendEmail(true);
    setTestEmailToAdminOnly(false);
  };

  const handleOpenCreate = (type: AnnouncementType = "notice") => {
    setFeedback(null);
    resetCreateForm(type);
    setCreateOpen(true);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshFromCloud();
    setRefreshing(false);
  };

  const handleAddOption = () => {
    if (pollOptions.length >= 10) return;
    setPollOptions((prev) => [...prev, ""]);
  };

  const handleRemoveOption = (idx: number) => {
    if (pollOptions.length <= 2) return;
    setPollOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleOptionChange = (idx: number, val: string) => {
    setPollOptions((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || submitting) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await createAnnouncement({
        type: postType,
        title,
        body,
        options: postType === "poll" ? pollOptions : undefined,
        allowMultiple: postType === "poll" ? allowMultiple : false,
        isPinned,
        closesAt:
          postType === "poll" && closesAt
            ? new Date(closesAt).toISOString()
            : undefined,
        sendEmail,
        testEmailToAdminOnly: sendEmail && testEmailToAdminOnly,
      });

      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });

      if (res.success) {
        setCreateOpen(false);
        resetCreateForm("notice");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSingleChoiceVote = (poll: Announcement, optionId: string) => {
    const res = castPollVote(poll.id, [optionId]);
    if (!res.success) {
      setFeedback({ type: "error", text: res.message });
    } else {
      setFeedback({ type: "success", text: res.message });
    }
  };

  const handleToggleMultiDraft = (
    poll: Announcement,
    optionId: string,
    existingIds: string[]
  ) => {
    setMultiDrafts((prev) => {
      const current = prev[poll.id] ?? existingIds;
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [poll.id]: next };
    });
  };

  const handleSubmitMultiVote = (poll: Announcement, chosenIds: string[]) => {
    const res = castPollVote(poll.id, chosenIds);
    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message,
    });
    if (res.success) {
      setMultiDrafts((prev) => {
        const next = { ...prev };
        delete next[poll.id];
        return next;
      });
    }
  };

  return (
    <div className="animate-fade-up mx-auto max-w-3xl px-4 pt-4 pb-10 space-y-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
            Announcements
          </h1>
          <p className="text-xs text-slate-500 truncate">
            Club notices, polls &amp; email updates
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Refresh announcements"
            className="btn-interactive flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin text-emerald-600" : ""}`}
            />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleOpenCreate("notice")}
              className="btn-interactive btn-shine inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              New Post
            </button>
          )}
        </div>
      </div>

      {/* Admin Quick-Create Action Strip */}
      {isAdmin && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleOpenCreate("notice")}
            className="btn-interactive flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-emerald-200/80 bg-white px-3 py-2.5 text-xs font-bold text-emerald-800 shadow-sm hover:bg-emerald-50"
          >
            <Megaphone className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Post Notice</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreate("poll")}
            className="btn-interactive flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-indigo-200/80 bg-white px-3 py-2.5 text-xs font-bold text-indigo-800 shadow-sm hover:bg-indigo-50"
          >
            <BarChart2 className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>Create Poll</span>
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1 shadow-sm">
        {(
          [
            { key: "all", label: `All (${announcements.length})` },
            { key: "notice", label: `Notices (${noticeCount})` },
            { key: "poll", label: `Polls (${pollCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`min-h-[38px] rounded-xl px-2 py-1.5 text-xs font-bold transition whitespace-nowrap ${
              filter === tab.key
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`animate-fade-up flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
          )}
          <span className="leading-snug">{feedback.text}</span>
        </div>
      )}

      {/* Feed */}
      {filteredAnnouncements.length > 0 ? (
        <div className="space-y-3.5">
          {filteredAnnouncements.map((item) => {
            const isPoll = item.type === "poll";
            const isHighlighted = highlightedId === item.id;
            const itemVotes = isPoll
              ? pollVotes.filter((v) => v.announcementId === item.id)
              : [];
            const myVote = currentUser
              ? itemVotes.find((v) => v.memberId === currentUser.id)
              : undefined;
            const mySavedIds = myVote?.optionIds || [];
            const activeSelectionIds = multiDrafts[item.id] ?? mySavedIds;
            const hasUnsavedMultiChange =
              item.allowMultiple &&
              multiDrafts[item.id] !== undefined &&
              JSON.stringify([...activeSelectionIds].sort()) !==
                JSON.stringify([...mySavedIds].sort());

            const isExpired =
              Boolean(item.closesAt) &&
              new Date(item.closesAt as string).getTime() < Date.now();
            const isClosed = item.isClosed || isExpired;
            const totalVoters = itemVotes.length;
            const totalOptionSelections = itemVotes.reduce(
              (acc, v) => acc + v.optionIds.length,
              0
            );
            const deadlineLabel = formatDeadlineLabel(item.closesAt);

            return (
              <article
                key={item.id}
                className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm transition space-y-3 ${
                  isHighlighted
                    ? "border-emerald-400 ring-2 ring-emerald-500/20"
                    : item.isPinned
                    ? "border-emerald-200/90"
                    : "border-emerald-950/5"
                }`}
              >
                {/* Top Metadata Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                        isPoll
                          ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {isPoll ? (
                        <BarChart2 className="h-3 w-3" />
                      ) : (
                        <Megaphone className="h-3 w-3" />
                      )}
                      {isPoll ? "Poll" : "Notice"}
                    </span>

                    {item.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Pin className="h-2.5 w-2.5" />
                        Pinned
                      </span>
                    )}

                    {isPoll && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isClosed
                            ? "bg-slate-100 text-slate-600"
                            : "bg-lime-100 text-emerald-900"
                        }`}
                      >
                        {isClosed ? (
                          <>
                            <Lock className="h-2.5 w-2.5" /> Closed
                          </>
                        ) : (
                          "Open"
                        )}
                      </span>
                    )}

                    <span className="text-[11px] text-slate-400">
                      • {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>

                  {/* Admin Controls */}
                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleAnnouncementPin(item.id);
                          setFeedback({
                            type: res.success ? "success" : "error",
                            text: res.message,
                          });
                        }}
                        title={item.isPinned ? "Unpin" : "Pin to top"}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition active:scale-90 ${
                          item.isPinned
                            ? "border-amber-200 bg-amber-50 text-amber-700"
                            : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>

                      {isPoll && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = togglePollClosed(item.id);
                            setFeedback({
                              type: res.success ? "success" : "error",
                              text: res.message,
                            });
                          }}
                          title={item.isClosed ? "Reopen poll" : "Close poll"}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition active:scale-90 ${
                            item.isClosed
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          {item.isClosed ? (
                            <Unlock className="h-3.5 w-3.5" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Delete announcement"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition active:scale-90"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Title & Body */}
                <div className="space-y-1.5">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug break-words">
                    {item.title}
                  </h2>
                  {item.body && (
                    <p className="text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed break-words">
                      {item.body}
                    </p>
                  )}
                </div>

                {/* Poll Interactive Options */}
                {isPoll && item.options.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {item.allowMultiple && !isClosed && (
                      <p className="text-[11px] font-medium text-indigo-700">
                        Multiple choices allowed — select options below and tap
                        Save Vote.
                      </p>
                    )}

                    {item.options.map((opt) => {
                      const votesForOption = itemVotes.filter((v) =>
                        v.optionIds.includes(opt.id)
                      ).length;
                      const denominator = item.allowMultiple
                        ? Math.max(1, totalOptionSelections)
                        : Math.max(1, totalVoters);
                      const pct =
                        totalVoters > 0
                          ? Math.round((votesForOption / denominator) * 100)
                          : 0;
                      const isSelected = activeSelectionIds.includes(opt.id);
                      const isSavedVote = mySavedIds.includes(opt.id);

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isClosed}
                          onClick={() => {
                            if (isClosed) return;
                            if (item.allowMultiple) {
                              handleToggleMultiDraft(item, opt.id, mySavedIds);
                            } else {
                              handleSingleChoiceVote(item, opt.id);
                            }
                          }}
                          className={`relative w-full min-h-[48px] overflow-hidden rounded-xl border text-left transition active:scale-[0.99] disabled:cursor-default ${
                            isSelected
                              ? "border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/20"
                              : "border-slate-200 bg-slate-50/60 hover:border-emerald-300 hover:bg-emerald-50/20"
                          }`}
                        >
                          {/* Progress Bar Fill */}
                          <div
                            className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-500 ${
                              isSelected
                                ? "bg-emerald-500/18"
                                : "bg-slate-200/60"
                            }`}
                            style={{ width: `${pct}%` }}
                          />

                          <div className="relative z-10 flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold transition ${
                                  isSelected
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-slate-300 bg-white text-transparent"
                                }`}
                              >
                                <Check className="h-3 w-3" />
                              </span>
                              <span className="text-xs sm:text-sm font-semibold text-slate-900 break-words">
                                {opt.text}
                              </span>
                              {isSavedVote && (
                                <span className="hidden sm:inline-block shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                  Your vote
                                </span>
                              )}
                            </div>

                            <div className="shrink-0 text-right">
                              <span className="block font-mono text-xs font-extrabold text-slate-900">
                                {pct}%
                              </span>
                              <span className="block text-[10px] text-slate-500 whitespace-nowrap">
                                {votesForOption}{" "}
                                {votesForOption === 1 ? "vote" : "votes"}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {/* Save Vote button for multi-choice polls */}
                    {item.allowMultiple && !isClosed && hasUnsavedMultiChange && (
                      <button
                        type="button"
                        disabled={activeSelectionIds.length === 0}
                        onClick={() =>
                          handleSubmitMultiVote(item, activeSelectionIds)
                        }
                        className="btn-interactive w-full min-h-[42px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-45"
                      >
                        Save My Vote ({activeSelectionIds.length} selected)
                      </button>
                    )}

                    {/* Poll Footer Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Users className="h-3.5 w-3.5 text-emerald-600" />
                        {totalVoters}{" "}
                        {totalVoters === 1 ? "vote" : "votes"} cast
                        {activeMemberCount > 0 && ` • ${activeMemberCount} members`}
                      </span>

                      <div className="flex items-center gap-2">
                        {deadlineLabel && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {isExpired ? "Ended" : "Ends"} {deadlineLabel}
                          </span>
                        )}
                        {!isAdmin && (
                          <span className="text-[10px] text-slate-400">
                            Anonymous poll
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Admin-Only Voter Breakdown Accordion */}
                    {isAdmin && totalVoters > 0 && (
                      <div className="pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVoters((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900"
                        >
                          {expandedVoters[item.id] ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              Hide voter details (Admin only)
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              View who voted ({totalVoters}) — Admin only
                            </>
                          )}
                        </button>

                        {expandedVoters[item.id] && (
                          <div className="mt-2 space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                            {item.options.map((opt) => {
                              const voters = itemVotes
                                .filter((v) => v.optionIds.includes(opt.id))
                                .map((v) => v.memberName);
                              return (
                                <div key={opt.id} className="text-xs">
                                  <p className="font-bold text-slate-800">
                                    {opt.text}{" "}
                                    <span className="font-mono text-[11px] font-semibold text-emerald-700">
                                      ({voters.length})
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {voters.length > 0
                                      ? voters.join(", ")
                                      : "No votes yet"}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Posted by footer */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
                  <span>Posted by {item.createdBy}</span>
                  <span>
                    {new Date(item.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center shadow-sm space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Megaphone className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {filter === "poll"
              ? "No club polls yet"
              : filter === "notice"
              ? "No notices posted yet"
              : "No announcements yet"}
          </p>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {isAdmin
              ? "Publish a club notice or create a live poll — all members will be notified in-app and via email."
              : "When Admin posts a notice or poll, it will appear here and notify you by email."}
          </p>
        </div>
      )}

      {/* Admin Create Notice / Poll Modal */}
      <ModalSheet
        open={isAdmin && createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title={postType === "poll" ? "Create Club Poll" : "Post Club Notice"}
        subtitle="Publishes to Announcements, Notifications & Email"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handlePublish} className="space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1">
            <button
              type="button"
              onClick={() => setPostType("notice")}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                postType === "notice"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Megaphone className="h-3.5 w-3.5" />
              Notice
            </button>
            <button
              type="button"
              onClick={() => setPostType("poll")}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                postType === "poll"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Poll
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {postType === "poll" ? "Poll Question / Title" : "Notice Title"}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                postType === "poll"
                  ? "e.g., Which day works best for this week's tournament?"
                  : "e.g., Court timing update for Friday evening"
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Message Body */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {postType === "poll"
                ? "Additional Context (Optional)"
                : "Notice Message"}
            </label>
            <textarea
              rows={3}
              required={postType === "notice"}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                postType === "poll"
                  ? "Add any extra details or voting instructions..."
                  : "Write the full announcement details for all club members..."
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Poll Options Builder */}
          {postType === "poll" && (
            <div className="space-y-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-indigo-950">
                  Poll Options ({pollOptions.length}/10)
                </label>
                {pollOptions.length < 10 && (
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50"
                  >
                    <Plus className="h-3 w-3" /> Add Option
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 font-mono text-xs font-bold text-indigo-800">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      required
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(idx)}
                        aria-label={`Remove option ${idx + 1}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-500 hover:bg-rose-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-indigo-100">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowMultiple}
                    onChange={(e) => setAllowMultiple(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Allow multiple choices
                </label>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Closing Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={closesAt}
                    onChange={(e) => setClosesAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Pin Option */}
          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-xs font-semibold text-slate-700">
              Pin this {postType} to the top of Announcements
            </span>
          </label>

          {/* Email Broadcast Settings */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => {
                  setSendEmail(e.target.checked);
                  if (!e.target.checked) setTestEmailToAdminOnly(false);
                }}
                className="mt-0.5 h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
              />
              <div>
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                  <Mail className="h-3.5 w-3.5 text-emerald-600" />
                  Send email notification to all members ({activeMemberCount})
                </span>
                <p className="mt-0.5 text-[11px] text-emerald-900/75">
                  Dispatches an individual email via Brevo with a direct link to
                  this {postType}.
                </p>
              </div>
            </label>

            {sendEmail && (
              <label className="flex items-center gap-2 pl-6 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={testEmailToAdminOnly}
                  onChange={(e) => setTestEmailToAdminOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Test mode: send email to Admin inbox only (skip member emails)
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`btn-interactive btn-shine flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-55 ${
              postType === "poll"
                ? "bg-indigo-600 hover:bg-indigo-500"
                : "bg-emerald-600 hover:bg-emerald-500"
            }`}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {sendEmail ? "Publishing & Emailing Members..." : "Publishing..."}
              </>
            ) : (
              <>
                {postType === "poll" ? (
                  <BarChart2 className="h-4 w-4" />
                ) : (
                  <Megaphone className="h-4 w-4" />
                )}
                {postType === "poll" ? "Publish Poll" : "Publish Notice"}
                {sendEmail &&
                  (testEmailToAdminOnly
                    ? " (Test Email)"
                    : ` & Email ${activeMemberCount} Members`)}
              </>
            )}
          </button>
        </form>
      </ModalSheet>

      {/* Delete Confirmation Modal */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Announcement"
        maxWidth="max-w-xs"
      >
        {deleteTarget && (
          <div className="space-y-3.5 text-center py-1">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Delete &ldquo;{deleteTarget.title}&rdquo;?
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                This will permanently remove this {deleteTarget.type}
                {deleteTarget.type === "poll" ? " and all its votes" : ""}.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = deleteAnnouncement(deleteTarget.id);
                  setFeedback({
                    type: res.success ? "success" : "error",
                    text: res.message,
                  });
                  setDeleteTarget(null);
                }}
                className="min-h-[42px] rounded-xl bg-rose-600 text-xs font-bold text-white shadow-sm hover:bg-rose-500"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}

export default function AnnouncementsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-10 text-center text-xs text-slate-500">
          Loading announcements...
        </div>
      }
    >
      <AnnouncementsContent />
    </Suspense>
  );
}
