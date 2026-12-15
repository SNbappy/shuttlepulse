"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useClub } from "@/context/ClubContext";
import ModalSheet from "@/components/ModalSheet";
import UserAvatar from "@/components/UserAvatar";
import { ReactionType } from "@/types";
import { ThumbsUp, SmilePlus, ChevronRight } from "lucide-react";

interface ReactionMeta {
  type: ReactionType;
  emoji: string;
  label: string;
  solidBtn: string;
  dockActiveCircle: string;
  tabActive: string;
  textColor: string;
  circleGradient: string;
}

const FB_REACTIONS: ReactionMeta[] = [
  {
    type: "like",
    emoji: "👍",
    label: "Like",
    solidBtn:
      "bg-[#1877F2] text-white border-[#1877F2] shadow-md shadow-blue-500/25 hover:bg-[#166FE5]",
    dockActiveCircle:
      "bg-blue-50 ring-2 ring-[#1877F2] shadow-md shadow-blue-500/25",
    tabActive: "border-[#1877F2] text-[#1877F2] bg-blue-50",
    textColor: "text-[#1877F2]",
    circleGradient: "bg-gradient-to-br from-[#3b9aff] to-[#1877F2]",
  },
  {
    type: "love",
    emoji: "❤️",
    label: "Love",
    solidBtn:
      "bg-[#F33E58] text-white border-[#F33E58] shadow-md shadow-rose-500/25 hover:bg-[#E12D48]",
    dockActiveCircle:
      "bg-rose-50 ring-2 ring-[#F33E58] shadow-md shadow-rose-500/25",
    tabActive: "border-[#F33E58] text-[#F33E58] bg-rose-50",
    textColor: "text-[#F33E58]",
    circleGradient: "bg-gradient-to-br from-[#ff6b81] to-[#F33E58]",
  },
  {
    type: "care",
    emoji: "🤗",
    label: "Care",
    solidBtn:
      "bg-[#E68A00] text-white border-[#E68A00] shadow-md shadow-amber-500/25 hover:bg-[#D17D00]",
    dockActiveCircle:
      "bg-amber-50 ring-2 ring-[#E68A00] shadow-md shadow-amber-500/25",
    tabActive: "border-[#E68A00] text-[#B45309] bg-amber-50",
    textColor: "text-[#D97706]",
    circleGradient: "bg-gradient-to-br from-[#ffd84d] to-[#f59e0b]",
  },
  {
    type: "haha",
    emoji: "😂",
    label: "Haha",
    solidBtn:
      "bg-[#D97706] text-white border-[#D97706] shadow-md shadow-amber-500/25 hover:bg-[#B45309]",
    dockActiveCircle:
      "bg-amber-50 ring-2 ring-[#D97706] shadow-md shadow-amber-500/25",
    tabActive: "border-[#D97706] text-[#B45309] bg-amber-50",
    textColor: "text-[#D97706]",
    circleGradient: "bg-gradient-to-br from-[#ffe066] to-[#f59e0b]",
  },
  {
    type: "wow",
    emoji: "😮",
    label: "Wow",
    solidBtn:
      "bg-[#CA8A04] text-white border-[#CA8A04] shadow-md shadow-yellow-500/25 hover:bg-[#A16207]",
    dockActiveCircle:
      "bg-yellow-50 ring-2 ring-[#CA8A04] shadow-md shadow-yellow-500/25",
    tabActive: "border-[#CA8A04] text-[#A16207] bg-yellow-50",
    textColor: "text-[#CA8A04]",
    circleGradient: "bg-gradient-to-br from-[#fde047] to-[#eab308]",
  },
  {
    type: "sad",
    emoji: "😢",
    label: "Sad",
    solidBtn:
      "bg-[#0284C7] text-white border-[#0284C7] shadow-md shadow-sky-500/25 hover:bg-[#0369A1]",
    dockActiveCircle:
      "bg-sky-50 ring-2 ring-[#0284C7] shadow-md shadow-sky-500/25",
    tabActive: "border-[#0284C7] text-[#0369A1] bg-sky-50",
    textColor: "text-[#0284C7]",
    circleGradient: "bg-gradient-to-br from-[#38bdf8] to-[#0284C7]",
  },
  {
    type: "angry",
    emoji: "😡",
    label: "Angry",
    solidBtn:
      "bg-[#DC2626] text-white border-[#DC2626] shadow-md shadow-red-500/25 hover:bg-[#B91C1C]",
    dockActiveCircle:
      "bg-red-50 ring-2 ring-[#DC2626] shadow-md shadow-red-500/25",
    tabActive: "border-[#DC2626] text-[#DC2626] bg-red-50",
    textColor: "text-[#DC2626]",
    circleGradient: "bg-gradient-to-br from-[#ff7849] to-[#DC2626]",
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

  const [dockOpen, setDockOpen] = useState(false);
  const [hoveredType, setHoveredType] = useState<ReactionType | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTab, setDetailsTab] = useState<"all" | ReactionType>("all");
  const [popKey, setPopKey] = useState(0);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const hoverOpenTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggered = useRef(false);
  const openedByHover = useRef(false);

  // Close floating dock when clicking or tapping outside
  useEffect(() => {
    if (!dockOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setDockOpen(false);
        setHoveredType(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [dockOpen]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (hoverOpenTimer.current) clearTimeout(hoverOpenTimer.current);
      if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
      if (longPressTimer.current) clearTimeout(longPressTimer.current);
    };
  }, []);

  const itemReactions = useMemo(
    () =>
      announcementReactions.filter(
        (rx) => rx.announcementId === announcementId
      ),
    [announcementReactions, announcementId]
  );

  const myReactionType = useMemo(
    () =>
      currentUser
        ? itemReactions.find((rx) => rx.userId === currentUser.id)?.reaction ||
          null
        : null,
    [itemReactions, currentUser]
  );

  const myReactionMeta = myReactionType ? REACTION_MAP[myReactionType] : null;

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

    if (myReactionType) {
      if (others.length === 0) return "You";
      if (others.length === 1) return `You and ${others[0].userName}`;
      return `You and ${others.length} others`;
    }
    if (totalCount === 1) return itemReactions[0].userName;
    if (totalCount === 2) {
      return `${itemReactions[0].userName} and ${itemReactions[1].userName}`;
    }
    return `${itemReactions[0].userName} and ${totalCount - 1} others`;
  }, [totalCount, myReactionType, itemReactions, currentUser]);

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

  const openDockFromHover = () => {
    if (hoverCloseTimer.current) {
      clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    if (dockOpen) return;
    if (hoverOpenTimer.current) clearTimeout(hoverOpenTimer.current);
    hoverOpenTimer.current = setTimeout(() => {
      openedByHover.current = true;
      setDockOpen(true);
    }, 280);
  };

  const scheduleDockClose = () => {
    if (hoverOpenTimer.current) {
      clearTimeout(hoverOpenTimer.current);
      hoverOpenTimer.current = null;
    }
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = setTimeout(() => {
      if (openedByHover.current) {
        setDockOpen(false);
        setHoveredType(null);
        openedByHover.current = false;
      }
    }, 240);
  };

  const handleToggleDockButton = () => {
    if (hoverOpenTimer.current) {
      clearTimeout(hoverOpenTimer.current);
      hoverOpenTimer.current = null;
    }
    if (hoverCloseTimer.current) {
      clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    if (!dockOpen) {
      openedByHover.current = false;
      setDockOpen(true);
    } else if (openedByHover.current) {
      // If hovering had just opened it, clicking locks it open instead of immediately closing it
      openedByHover.current = false;
    } else {
      setDockOpen(false);
      setHoveredType(null);
    }
  };

  const handleSelectReaction = (type: ReactionType) => {
    toggleAnnouncementReaction(announcementId, type);
    setPopKey((k) => k + 1);
    openedByHover.current = false;
    setDockOpen(false);
    setHoveredType(null);
  };

  const handlePrimaryLikeClick = () => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }
    // Just like Facebook: clicking active reaction removes it; clicking un-reacted Like toggles 👍 Like
    if (myReactionType) {
      toggleAnnouncementReaction(announcementId, myReactionType);
    } else {
      toggleAnnouncementReaction(announcementId, "like");
    }
    setPopKey((k) => k + 1);
    setDockOpen(false);
  };

  const handlePrimaryTouchStart = () => {
    longPressTriggered.current = false;
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => {
      longPressTriggered.current = true;
      setDockOpen(true);
    }, 320);
  };

  const handlePrimaryTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  return (
    <div ref={wrapperRef} className="pt-2.5 border-t border-slate-100 space-y-2.5">
      {/* 1. Facebook-Style Reaction Summary Bar (Overlapping Glossy Circles + Names) */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="group inline-flex items-center gap-2 min-w-0 text-left"
          >
            <span className="flex items-center -space-x-1.5 shrink-0">
              {topReactions.slice(0, 3).map((r, idx) => (
                <span
                  key={r.type}
                  style={{ zIndex: 3 - idx }}
                  className={`relative flex h-6 w-6 items-center justify-center rounded-full ${r.circleGradient} text-xs leading-none ring-2 ring-white shadow-sm`}
                >
                  {r.emoji}
                </span>
              ))}
            </span>
            <span className="text-xs font-semibold text-slate-700 group-hover:underline truncate">
              {summaryText}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="inline-flex items-center gap-0.5 shrink-0 whitespace-nowrap rounded-full bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-600 transition"
          >
            <span>
              {totalCount} {totalCount === 1 ? "reaction" : "reactions"}
            </span>
            <ChevronRight className="h-3 w-3 text-slate-400" />
          </button>
        </div>
      )}

      {/* 2 & 3. Classic Facebook Post Action Row + Floating Pill Reaction Dock */}
      <div
        onMouseEnter={openDockFromHover}
        onMouseLeave={scheduleDockClose}
        className="relative"
      >
        {/* Iconic Floating Facebook Reaction Pill Dock (Pops up immediately above the buttons) */}
        {dockOpen && (
          <div className="absolute bottom-full left-0 right-0 z-30 pb-2 flex justify-center sm:justify-start">
            <div
              role="group"
              aria-label="Choose a Facebook reaction"
              className="animate-fb-dock grid grid-cols-7 gap-0.5 sm:gap-1.5 w-full max-w-[350px] rounded-full border border-slate-200/95 bg-white px-2 py-1.5 shadow-[0_14px_34px_-4px_rgba(15,23,42,0.24)] ring-1 ring-black/5"
            >
              {FB_REACTIONS.map((item, idx) => {
                const isSelected = myReactionType === item.type;
                const isHovered = hoveredType === item.type;

                return (
                  <button
                    key={item.type}
                    type="button"
                    style={{ animationDelay: `${idx * 25}ms` }}
                    onMouseEnter={() => setHoveredType(item.type)}
                    onMouseLeave={() => setHoveredType(null)}
                    onClick={() => handleSelectReaction(item.type)}
                    aria-label={item.label}
                    aria-pressed={isSelected}
                    className="animate-fb-emoji group relative flex flex-col items-center justify-center rounded-full py-1 focus:outline-none"
                  >
                    {/* Classic Facebook Dark Tooltip Pill above hovered emoji */}
                    <span
                      className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white shadow-md transition-all duration-150 ${
                        isHovered
                          ? "opacity-100 -translate-y-0.5 scale-100"
                          : "opacity-0 translate-y-1 scale-90"
                      }`}
                    >
                      {item.label}
                    </span>

                    {/* Animated Magnifying Emoji Circle */}
                    <span
                      className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-xl sm:text-2xl leading-none select-none transition-all duration-150 ${
                        isSelected
                          ? `${item.dockActiveCircle} scale-110 -translate-y-0.5`
                          : "bg-transparent group-hover:scale-[1.35] group-hover:-translate-y-2 group-active:scale-95"
                      }`}
                    >
                      {item.emoji}
                    </span>

                    {/* Clear label below so mobile users understand every option at a glance */}
                    <span
                      className={`mt-0.5 text-[9px] leading-none whitespace-nowrap ${
                        isSelected
                          ? `font-extrabold ${item.textColor}`
                          : "font-semibold text-slate-500"
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* Main Primary Reaction Button (Solid Saturated Facebook Color when Reacted!) */}
          <button
            key={popKey}
            type="button"
            onClick={handlePrimaryLikeClick}
            onTouchStart={handlePrimaryTouchStart}
            onTouchEnd={handlePrimaryTouchEnd}
            onTouchCancel={handlePrimaryTouchEnd}
            aria-pressed={Boolean(myReactionMeta)}
            className={`animate-fb-active flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-extrabold transition-all active:scale-[0.97] select-none ${
              myReactionMeta
                ? myReactionMeta.solidBtn
                : "border-slate-200/90 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:border-slate-300"
            }`}
          >
            {myReactionMeta ? (
              <>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-sm leading-none shadow-sm shrink-0">
                  {myReactionMeta.emoji}
                </span>
                <span>{myReactionMeta.label}</span>
                {countsByType[myReactionMeta.type] > 0 && (
                  <span className="rounded-full bg-white/25 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                    {countsByType[myReactionMeta.type]}
                  </span>
                )}
              </>
            ) : (
              <>
                <ThumbsUp className="h-4 w-4 text-slate-500 stroke-[2.2]" />
                <span>Like</span>
              </>
            )}
          </button>

          {/* Visible All-Reactions Picker Button (So users instantly see all FB reactions exist!) */}
          <button
            type="button"
            onClick={handleToggleDockButton}
            aria-expanded={dockOpen}
            aria-label="Open all reactions"
            className={`shrink-0 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
              dockOpen
                ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                : "border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
            }`}
          >
            <span
              aria-hidden="true"
              className="flex items-center -space-x-1 text-sm leading-none"
            >
              <span>👍</span>
              <span>❤️</span>
              <span>😂</span>
            </span>
            <span className="whitespace-nowrap">
              {myReactionMeta ? "Change" : "React"}
            </span>
            {!dockOpen && (
              <SmilePlus className="h-3.5 w-3.5 text-slate-400 hidden sm:inline shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* 4. Facebook-Style "Reactions" Breakdown Modal */}
      <ModalSheet
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Reactions"
        subtitle={`${totalCount} ${totalCount === 1 ? "person" : "people"} reacted`}
        maxWidth="max-w-sm"
      >
        <div className="space-y-3">
          {/* Classic Facebook Colored Reaction Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5 border-b border-slate-100">
            <button
              type="button"
              onClick={() => setDetailsTab("all")}
              className={`shrink-0 whitespace-nowrap rounded-xl border-b-2 px-3 py-1.5 text-xs font-extrabold transition ${
                detailsTab === "all"
                  ? "border-[#1877F2] bg-blue-50 text-[#1877F2]"
                  : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({totalCount})
            </button>

            {topReactions.map((r) => (
              <button
                key={r.type}
                type="button"
                onClick={() => setDetailsTab(r.type)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl border-b-2 px-2.5 py-1.5 text-xs font-extrabold transition ${
                  detailsTab === r.type
                    ? r.tabActive
                    : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200"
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
                          className={`absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full ${meta.circleGradient} text-[9px] leading-none ring-2 ring-white`}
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
                      className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-0.5 text-[11px] font-extrabold ${meta.solidBtn}`}
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/95 text-[10px] leading-none">
                        {meta.emoji}
                      </span>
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
