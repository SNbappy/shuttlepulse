"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useClub } from "@/context/ClubContext";
import ModalSheet from "@/components/ModalSheet";
import UserAvatar from "@/components/UserAvatar";
import FbReactionIcon from "@/components/FbReactionIcon";
import { ReactionType } from "@/types";
import { ThumbsUp } from "lucide-react";

interface ReactionMeta {
  type: ReactionType;
  label: string;
  activeBtn: string;
  labelColor: string;
  tabBorder: string;
  tabText: string;
}

const FB_REACTIONS: ReactionMeta[] = [
  {
    type: "like",
    label: "Like",
    activeBtn:
      "border-blue-200/90 bg-blue-50/85 text-[#1877F2] hover:bg-blue-100/70",
    labelColor: "text-[#1877F2]",
    tabBorder: "border-[#1877F2]",
    tabText: "text-[#1877F2]",
  },
  {
    type: "love",
    label: "Love",
    activeBtn:
      "border-rose-200/90 bg-rose-50/85 text-[#F33E58] hover:bg-rose-100/70",
    labelColor: "text-[#F33E58]",
    tabBorder: "border-[#F33E58]",
    tabText: "text-[#F33E58]",
  },
  {
    type: "care",
    label: "Care",
    activeBtn:
      "border-amber-200/90 bg-amber-50/85 text-[#B45309] hover:bg-amber-100/70",
    labelColor: "text-[#B45309]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "haha",
    label: "Haha",
    activeBtn:
      "border-amber-200/90 bg-amber-50/85 text-[#B45309] hover:bg-amber-100/70",
    labelColor: "text-[#B45309]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "wow",
    label: "Wow",
    activeBtn:
      "border-amber-200/90 bg-amber-50/85 text-[#B45309] hover:bg-amber-100/70",
    labelColor: "text-[#B45309]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "sad",
    label: "Sad",
    activeBtn:
      "border-sky-200/90 bg-sky-50/85 text-[#0369A1] hover:bg-sky-100/70",
    labelColor: "text-[#0369A1]",
    tabBorder: "border-[#0284C7]",
    tabText: "text-[#0369A1]",
  },
  {
    type: "angry",
    label: "Angry",
    activeBtn:
      "border-orange-200/90 bg-orange-50/85 text-[#DC2626] hover:bg-orange-100/70",
    labelColor: "text-[#DC2626]",
    tabBorder: "border-[#E9710F]",
    tabText: "text-[#DC2626]",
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
  createdBy: string;
  createdAt: string;
}

export default function AnnouncementReactions({
  announcementId,
  createdBy,
  createdAt,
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
  const longPressActive = useRef(false);
  const activeSlideReaction = useRef<ReactionType | null>(null);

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

  // Top reactions ordered by count descending (identical to Facebook summary stack)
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
    const map = new Map<
      string,
      { avatarColor: string; avatarUrl?: string; playStyle?: string }
    >();
    for (const u of users) {
      map.set(u.id, {
        avatarColor: u.avatarColor,
        avatarUrl: u.avatarUrl,
        playStyle: u.playStyle,
      });
    }
    return map;
  }, [users]);

  const filteredModalReactions = useMemo(() => {
    if (detailsTab === "all") return itemReactions;
    return itemReactions.filter((rx) => rx.reaction === detailsTab);
  }, [itemReactions, detailsTab]);

  // Desktop hover: authentic Facebook hover delay to pop open the floating dock
  const handleMouseEnter = () => {
    if (hoverCloseTimer.current) {
      clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    if (dockOpen) return;
    if (hoverOpenTimer.current) clearTimeout(hoverOpenTimer.current);
    hoverOpenTimer.current = setTimeout(() => {
      setDockOpen(true);
    }, 240);
  };

  const handleMouseLeave = () => {
    if (hoverOpenTimer.current) {
      clearTimeout(hoverOpenTimer.current);
      hoverOpenTimer.current = null;
    }
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = setTimeout(() => {
      setDockOpen(false);
      setHoveredType(null);
    }, 240);
  };

  const handleSelectReaction = (type: ReactionType) => {
    if (hoverOpenTimer.current) clearTimeout(hoverOpenTimer.current);
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    toggleAnnouncementReaction(announcementId, type);
    setPopKey((k) => k + 1);
    setDockOpen(false);
    setHoveredType(null);
  };

  // Single click on the Like button: toggle Like (or remove active reaction), same as Facebook
  const handleLikeButtonClick = () => {
    if (longPressActive.current) {
      longPressActive.current = false;
      return;
    }
    if (hoverOpenTimer.current) {
      clearTimeout(hoverOpenTimer.current);
      hoverOpenTimer.current = null;
    }
    if (myReactionType) {
      toggleAnnouncementReaction(announcementId, myReactionType);
    } else {
      toggleAnnouncementReaction(announcementId, "like");
    }
    setPopKey((k) => k + 1);
    setDockOpen(false);
    setHoveredType(null);
  };

  // Mobile press-and-hold + slide finger across reactions (identical to Facebook Mobile!)
  const handleTouchStart = () => {
    longPressActive.current = false;
    activeSlideReaction.current = null;
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => {
      longPressActive.current = true;
      setDockOpen(true);
    }, 260);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!longPressActive.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const btn = el?.closest<HTMLElement>("[data-fb-reaction]");
    const rx = (btn?.dataset.fbReaction as ReactionType | undefined) || null;
    activeSlideReaction.current = rx;
    setHoveredType(rx);
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    if (longPressActive.current && activeSlideReaction.current) {
      const picked = activeSlideReaction.current;
      activeSlideReaction.current = null;
      handleSelectReaction(picked);
      setTimeout(() => {
        longPressActive.current = false;
      }, 60);
    }
  };

  const formattedDate = new Date(createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div ref={wrapperRef} className="pt-1 space-y-2">
      {/* 1. Authentic Facebook Reaction Summary Row (only visible when count > 0) */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="group inline-flex items-center gap-1.5 min-w-0 text-left"
          >
            <span className="flex items-center -space-x-1 shrink-0">
              {topReactions.slice(0, 3).map((r, idx) => (
                <span
                  key={r.type}
                  style={{ zIndex: 3 - idx }}
                  className="relative inline-flex rounded-full ring-2 ring-white"
                >
                  <FbReactionIcon type={r.type} size={19} />
                </span>
              ))}
            </span>
            <span className="text-xs font-medium text-slate-500 group-hover:text-emerald-700 group-hover:underline truncate transition">
              {summaryText}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="shrink-0 whitespace-nowrap rounded-full bg-slate-100/90 hover:bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500 hover:text-emerald-700 transition"
          >
            {totalCount} {totalCount === 1 ? "reaction" : "reactions"}
          </button>
        </div>
      )}

      {/* 2. Unified ShuttlePulse Card Footer (Left-Aligned Pill Like Button + Right-Aligned Post Meta) */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className="relative shrink-0"
        >
          {/* Floating White Rounded-Full Facebook Reaction Dock (Anchored cleanly to left side) */}
          {dockOpen && (
            <div className="absolute bottom-full left-0 z-30 pb-2">
              <div
                role="group"
                aria-label="Choose a reaction"
                className="animate-fb-dock inline-flex items-center gap-1 sm:gap-1.5 rounded-full border border-emerald-950/10 bg-white/95 backdrop-blur-md px-2 sm:px-2.5 py-1.5 shadow-[0_12px_32px_-6px_rgba(6,78,59,0.22),0_2px_6px_rgba(15,23,42,0.08)]"
              >
                {FB_REACTIONS.map((item, idx) => {
                  const isSelected = myReactionType === item.type;
                  const isHovered = hoveredType === item.type;

                  return (
                    <button
                      key={item.type}
                      type="button"
                      data-fb-reaction={item.type}
                      style={{ animationDelay: `${idx * 24}ms` }}
                      onMouseEnter={() => setHoveredType(item.type)}
                      onMouseLeave={() => setHoveredType(null)}
                      onClick={() => handleSelectReaction(item.type)}
                      aria-label={item.label}
                      aria-pressed={isSelected}
                      className="animate-fb-emoji group relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full focus:outline-none"
                    >
                      {/* Classic Facebook Dark Tooltip Pill above hovered icon */}
                      <span
                        className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-md transition-all duration-150 ${
                          isHovered
                            ? "opacity-100 -translate-y-0.5 scale-100"
                            : "opacity-0 translate-y-1 scale-90"
                        }`}
                      >
                        {item.label}
                      </span>

                      {/* Glossy Facebook SVG Icon with Classic FB Hover Magnification */}
                      <span
                        className={`inline-flex items-center justify-center rounded-full transition-transform duration-150 ease-out ${
                          isHovered
                            ? "scale-[1.38] -translate-y-2"
                            : isSelected
                            ? "scale-110 ring-2 ring-emerald-500/80 ring-offset-2"
                            : "group-hover:scale-[1.38] group-hover:-translate-y-2 group-active:scale-95"
                        }`}
                      >
                        <FbReactionIcon type={item.type} size={36} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ShuttlePulse-Styled Compact Pill Reaction Button (FB Icon + Label) */}
          <button
            key={popKey}
            type="button"
            onClick={handleLikeButtonClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            onContextMenu={(e) => {
              e.preventDefault();
              setDockOpen(true);
            }}
            aria-pressed={Boolean(myReactionMeta)}
            title="Click to Like, or hover / hold for all reactions"
            className={`animate-fb-active btn-interactive inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs shadow-sm transition-colors select-none ${
              myReactionMeta
                ? `${myReactionMeta.activeBtn} font-bold`
                : "border-emerald-200/80 bg-emerald-50/45 font-semibold text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            }`}
          >
            {myReactionMeta ? (
              <>
                <FbReactionIcon type={myReactionMeta.type} size={18} />
                <span>{myReactionMeta.label}</span>
              </>
            ) : (
              <>
                <ThumbsUp className="h-3.5 w-3.5 text-emerald-700/80 stroke-[2.2]" />
                <span>Like</span>
              </>
            )}
          </button>
        </div>

        {/* Right-Aligned Post Metadata (Single Unified Card Footer) */}
        <div className="min-w-0 text-right text-[11px] text-slate-400 truncate">
          <span>Posted by {createdBy}</span>
          <span className="mx-1">•</span>
          <span>{formattedDate}</span>
        </div>
      </div>

      {/* 3. Authentic Facebook "Who Reacted" Breakdown Modal (ShuttlePulse ModalSheet) */}
      <ModalSheet
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Reactions"
        subtitle={`${totalCount} ${totalCount === 1 ? "member" : "members"} reacted`}
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          {/* Classic Facebook Colored-Underline Reaction Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200 -mx-4 px-4 sm:-mx-5 sm:px-5">
            <button
              type="button"
              onClick={() => setDetailsTab("all")}
              className={`shrink-0 whitespace-nowrap border-b-[3px] px-3.5 py-2 text-xs font-bold transition ${
                detailsTab === "all"
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:bg-slate-100/80 rounded-t-lg"
              }`}
            >
              All {totalCount}
            </button>

            {topReactions.map((r) => (
              <button
                key={r.type}
                type="button"
                onClick={() => setDetailsTab(r.type)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 border-b-[3px] px-3 py-2 text-xs font-bold transition ${
                  detailsTab === r.type
                    ? `${r.tabBorder} ${r.tabText}`
                    : "border-transparent text-slate-500 hover:bg-slate-100/80 rounded-t-lg"
                }`}
              >
                <FbReactionIcon type={r.type} size={18} />
                <span>{countsByType[r.type]}</span>
              </button>
            ))}
          </div>

          {/* Clean Facebook People List (Avatar + Bottom-Right Reaction Badge + Bold Name) */}
          {filteredModalReactions.length > 0 ? (
            <div className="divide-y divide-slate-100/80">
              {filteredModalReactions.map((rx) => {
                const userMeta = userLookup.get(rx.userId);
                return (
                  <div
                    key={rx.id}
                    className="flex items-center gap-3 py-2.5 px-1"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        name={rx.userName}
                        avatarUrl={userMeta?.avatarUrl}
                        avatarColor={
                          userMeta?.avatarColor ||
                          "from-emerald-600 to-teal-700"
                        }
                        size="md"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 inline-flex rounded-full ring-2 ring-white">
                        <FbReactionIcon type={rx.reaction} size={18} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {rx.userName}
                        {currentUser?.id === rx.userId && (
                          <span className="ml-1.5 text-xs font-semibold text-emerald-600">
                            (You)
                          </span>
                        )}
                      </p>
                      {userMeta?.playStyle && (
                        <p className="text-[11px] text-slate-400 truncate">
                          {userMeta.playStyle}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-slate-400">
              No reactions yet.
            </p>
          )}
        </div>
      </ModalSheet>
    </div>
  );
}
