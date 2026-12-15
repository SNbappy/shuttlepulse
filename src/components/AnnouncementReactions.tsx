"use client";

import React, { useMemo, useState } from "react";
import { useClub } from "@/context/ClubContext";
import ModalSheet from "@/components/ModalSheet";
import UserAvatar from "@/components/UserAvatar";
import { ReactionType } from "@/types";

interface ReactionMeta {
  type: ReactionType;
  emoji: string;
  label: string;
  activeBg: string;
  activeRing: string;
  activeText: string;
  badgeBg: string;
  circleBg: string;
}

const FB_REACTIONS: ReactionMeta[] = [
  {
    type: "like",
    emoji: "👍",
    label: "Like",
    activeBg: "bg-blue-50",
    activeRing: "ring-1 ring-blue-300",
    activeText: "text-blue-700",
    badgeBg: "bg-blue-600 text-white",
    circleBg: "bg-blue-500",
  },
  {
    type: "love",
    emoji: "❤️",
    label: "Love",
    activeBg: "bg-rose-50",
    activeRing: "ring-1 ring-rose-300",
    activeText: "text-rose-600",
    badgeBg: "bg-rose-500 text-white",
    circleBg: "bg-rose-500",
  },
  {
    type: "care",
    emoji: "🤗",
    label: "Care",
    activeBg: "bg-amber-50",
    activeRing: "ring-1 ring-amber-300",
    activeText: "text-amber-700",
    badgeBg: "bg-amber-500 text-white",
    circleBg: "bg-amber-400",
  },
  {
    type: "haha",
    emoji: "😂",
    label: "Haha",
    activeBg: "bg-amber-50",
    activeRing: "ring-1 ring-amber-300",
    activeText: "text-amber-700",
    badgeBg: "bg-amber-500 text-white",
    circleBg: "bg-amber-400",
  },
  {
    type: "wow",
    emoji: "😮",
    label: "Wow",
    activeBg: "bg-yellow-50",
    activeRing: "ring-1 ring-yellow-300",
    activeText: "text-amber-700",
    badgeBg: "bg-amber-500 text-white",
    circleBg: "bg-amber-400",
  },
  {
    type: "sad",
    emoji: "😢",
    label: "Sad",
    activeBg: "bg-sky-50",
    activeRing: "ring-1 ring-sky-300",
    activeText: "text-sky-700",
    badgeBg: "bg-sky-500 text-white",
    circleBg: "bg-sky-400",
  },
  {
    type: "angry",
    emoji: "😡",
    label: "Angry",
    activeBg: "bg-orange-50",
    activeRing: "ring-1 ring-orange-300",
    activeText: "text-orange-700",
    badgeBg: "bg-orange-600 text-white",
    circleBg: "bg-orange-500",
  },
];

const REACTION_MAP: Record<ReactionType, ReactionMeta> = FB_REACTIONS.reduce(
  (acc, item) => {
    acc[item.type] = item;
    return acc;
  },
  {} as Record<ReactionType, ReactionMeta>
);

interface AnnouncementReactionsProps {
  announcementId: string;
}

export default function AnnouncementReactions({
  announcementId,
}: AnnouncementReactionsProps) {
  const {
    currentUser,
    users,
    announcementReactions,
    toggleAnnouncementReaction,
  } = useClub();

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTab, setDetailsTab] = useState<"all" | ReactionType>("all");

  const itemReactions = useMemo(
    () =>
      announcementReactions.filter(
        (rx) => rx.announcementId === announcementId
      ),
    [announcementReactions, announcementId]
  );

  const myReaction = useMemo(
    () =>
      currentUser
        ? itemReactions.find((rx) => rx.userId === currentUser.id)?.reaction ||
          null
        : null,
    [itemReactions, currentUser]
  );

  const countsByType = useMemo(() => {
    const counts: Record<ReactionType, number> = {
      like: 0,
      love: 0,
      care: 0,
      haha: 0,
      wow: 0,
      sad: 0,
      angry: 0,
    };
    for (const rx of itemReactions) {
      counts[rx.reaction] = (counts[rx.reaction] || 0) + 1;
    }
    return counts;
  }, [itemReactions]);

  // Top active reactions sorted by count desc (for Facebook overlapping emoji summary)
  const topReactions = useMemo(
    () =>
      FB_REACTIONS.filter((r) => countsByType[r.type] > 0).sort(
        (a, b) => countsByType[b.type] - countsByType[a.type]
      ),
    [countsByType]
  );

  const totalCount = itemReactions.length;

  const summaryText = useMemo(() => {
    if (totalCount === 0) return "";
    const others = currentUser
      ? itemReactions.filter((rx) => rx.userId !== currentUser.id)
      : itemReactions;

    if (myReaction) {
      if (others.length === 0) return "You reacted";
      if (others.length === 1) return `You and ${others[0].userName}`;
      return `You and ${others.length} others`;
    }
    if (totalCount === 1) return itemReactions[0].userName;
    if (totalCount === 2) {
      return `${itemReactions[0].userName} and ${itemReactions[1].userName}`;
    }
    return `${itemReactions[0].userName} and ${totalCount - 1} others`;
  }, [totalCount, myReaction, itemReactions, currentUser]);

  const userLookup = useMemo(() => {
    const map = new Map<string, { avatarColor: string; avatarUrl?: string }>();
    for (const u of users) {
      map.set(u.id, { avatarColor: u.avatarColor, avatarUrl: u.avatarUrl });
    }
    return map;
  }, [users]);

  const filteredModalReactions = useMemo(() => {
    if (detailsTab === "all") return itemReactions;
    return itemReactions.filter((rx) => rx.reaction === detailsTab);
  }, [itemReactions, detailsTab]);

  return (
    <div className="pt-2 border-t border-slate-100 space-y-2">
      {/* Facebook-style Reaction Summary Row (Clickable to view who reacted) */}
      <div className="flex items-center justify-between gap-2 min-h-[24px]">
        {totalCount > 0 ? (
          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="group inline-flex items-center gap-2 min-w-0 text-left hover:underline"
          >
            <span className="flex items-center -space-x-1 shrink-0">
              {topReactions.slice(0, 3).map((r) => (
                <span
                  key={r.type}
                  className={`flex h-5 w-5 items-center justify-center rounded-full ${r.circleBg} text-[11px] leading-none ring-2 ring-white shadow-sm`}
                >
                  {r.emoji}
                </span>
              ))}
            </span>
            <span className="text-[11px] font-semibold text-slate-600 truncate">
              {summaryText}
            </span>
          </button>
        ) : (
          <span className="text-[11px] font-medium text-slate-400">
            Tap a reaction below
          </span>
        )}

        {totalCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-emerald-700 hover:underline"
          >
            {totalCount} {totalCount === 1 ? "reaction" : "reactions"}
          </button>
        )}
      </div>

      {/* Always-Visible Facebook 7-Reaction Bar (Instantly Understandable on Mobile & Desktop) */}
      <div
        role="group"
        aria-label="React to announcement"
        className="grid grid-cols-7 gap-0.5 sm:gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 w-full min-w-0"
      >
        {FB_REACTIONS.map((item) => {
          const isActive = myReaction === item.type;
          const count = countsByType[item.type];

          return (
            <button
              key={item.type}
              type="button"
              aria-pressed={isActive}
              aria-label={`${item.label}${count > 0 ? ` (${count})` : ""}`}
              title={
                isActive
                  ? `Remove ${item.label}`
                  : `React with ${item.label}`
              }
              onClick={() => toggleAnnouncementReaction(announcementId, item.type)}
              className={`group relative flex min-h-[48px] min-w-0 flex-col items-center justify-center rounded-xl px-0.5 py-1.5 transition-all duration-150 active:scale-90 ${
                isActive
                  ? `${item.activeBg} ${item.activeRing} ${item.activeText} shadow-sm`
                  : "text-slate-500 hover:bg-white hover:text-slate-800"
              }`}
            >
              {/* Per-reaction count badge */}
              {count > 0 && (
                <span
                  className={`absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-extrabold leading-none shadow-sm ${
                    isActive
                      ? item.badgeBg
                      : "bg-slate-200/90 text-slate-700"
                  }`}
                >
                  {count > 99 ? "99+" : count}
                </span>
              )}

              <span
                className={`text-lg sm:text-xl leading-none select-none transition-transform duration-150 ${
                  isActive
                    ? "scale-110"
                    : "group-hover:scale-125"
                }`}
              >
                {item.emoji}
              </span>
              <span
                className={`mt-1 text-[9px] sm:text-[10px] leading-none tracking-tight whitespace-nowrap ${
                  isActive ? "font-extrabold" : "font-semibold"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Facebook-style "Who Reacted" Breakdown Modal */}
      <ModalSheet
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Reactions"
        subtitle={`${totalCount} ${totalCount === 1 ? "person" : "people"} reacted`}
        maxWidth="max-w-sm"
      >
        <div className="space-y-3">
          {/* Reaction Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-slate-100">
            <button
              type="button"
              onClick={() => setDetailsTab("all")}
              className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                detailsTab === "all"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({totalCount})
            </button>

            {topReactions.map((r) => (
              <button
                key={r.type}
                type="button"
                onClick={() => setDetailsTab(r.type)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                  detailsTab === r.type
                    ? `${r.activeBg} ${r.activeRing} ${r.activeText}`
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span>{r.emoji}</span>
                <span>{countsByType[r.type]}</span>
              </button>
            ))}
          </div>

          {/* Reactors List */}
          {filteredModalReactions.length > 0 ? (
            <div className="space-y-2">
              {filteredModalReactions.map((rx) => {
                const meta = REACTION_MAP[rx.reaction] || REACTION_MAP.like;
                const userMeta = userLookup.get(rx.userId);
                return (
                  <div
                    key={rx.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <UserAvatar
                          name={rx.userName}
                          avatarUrl={userMeta?.avatarUrl}
                          avatarColor={
                            userMeta?.avatarColor ||
                            "from-emerald-600 to-teal-700"
                          }
                          size="sm"
                        />
                        <span
                          className={`absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full ${meta.circleBg} text-[9px] leading-none ring-2 ring-white`}
                        >
                          {meta.emoji}
                        </span>
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {rx.userName}
                        {currentUser?.id === rx.userId && (
                          <span className="ml-1.5 text-[10px] font-semibold text-emerald-600">
                            (You)
                          </span>
                        )}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${meta.activeBg} ${meta.activeText}`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.label}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-400">
              No reactions in this category yet.
            </p>
          )}
        </div>
      </ModalSheet>
    </div>
  );
}
