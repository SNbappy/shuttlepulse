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
  labelColor: string;
  tabBorder: string;
  tabText: string;
}

const FB_REACTIONS: ReactionMeta[] = [
  {
    type: "like",
    label: "Like",
    labelColor: "text-[#1877F2]",
    tabBorder: "border-[#1877F2]",
    tabText: "text-[#1877F2]",
  },
  {
    type: "love",
    label: "Love",
    labelColor: "text-[#F33E58]",
    tabBorder: "border-[#F33E58]",
    tabText: "text-[#F33E58]",
  },
  {
    type: "care",
    label: "Care",
    labelColor: "text-[#D97706]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "haha",
    label: "Haha",
    labelColor: "text-[#D97706]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "wow",
    label: "Wow",
    labelColor: "text-[#D97706]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "sad",
    label: "Sad",
    labelColor: "text-[#D97706]",
    tabBorder: "border-[#EAB308]",
    tabText: "text-[#B45309]",
  },
  {
    type: "angry",
    label: "Angry",
    labelColor: "text-[#E9710F]",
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
    }, 260);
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
    }, 260);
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
    }, 280);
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

  return (
    <div ref={wrapperRef} className="pt-1 space-y-2">
      {/* 1. Authentic Facebook Reaction Summary Row (only visible when count > 0) */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between gap-2 px-0.5">
          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="group inline-flex items-center gap-1.5 min-w-0 text-left"
          >
            {/* Overlapping Glossy Facebook Reaction Badges */}
            <span className="flex items-center -space-x-1 shrink-0">
              {topReactions.slice(0, 3).map((r, idx) => (
                <span
                  key={r.type}
                  style={{ zIndex: 3 - idx }}
                  className="relative inline-flex rounded-full ring-2 ring-white"
                >
                  <FbReactionIcon type={r.type} size={20} />
                </span>
              ))}
            </span>
            <span className="text-[13px] font-medium text-slate-500 group-hover:underline truncate">
              {summaryText}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDetailsTab("all");
              setDetailsOpen(true);
            }}
            className="shrink-0 whitespace-nowrap text-xs font-medium text-slate-400 hover:text-slate-600 hover:underline transition"
          >
            {totalCount}
          </button>
        </div>
      )}

      {/* 2. Authentic Facebook Action Bar + Floating White Pill Dock */}
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative border-t border-slate-200/75 pt-1.5"
      >
        {/* Floating White Rounded-Full Facebook Reaction Dock */}
        {dockOpen && (
          <div className="absolute bottom-full left-0 right-0 z-30 pb-2.5 flex justify-center sm:justify-start">
            <div
              role="group"
              aria-label="Choose a reaction"
              className="animate-fb-dock inline-flex items-center justify-between gap-1 sm:gap-1.5 rounded-full border border-slate-200/90 bg-white px-2 sm:px-2.5 py-1.5 shadow-[0_12px_32px_-4px_rgba(15,23,42,0.22),0_2px_6px_rgba(15,23,42,0.08)]"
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
                    {/* Classic Facebook Dark Tooltip Pill above hovered/active icon */}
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

        {/* Single Pure Facebook-Style Like / Active Reaction Button */}
        <button
          key={popKey}
          type="button"
          onClick={handleLikeButtonClick}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onContextMenu={(e) => {
            // Prevent browser context menu when long-pressing Like on mobile to open FB reactions
            e.preventDefault();
            setDockOpen(true);
          }}
          aria-pressed={Boolean(myReactionMeta)}
          title="Click to Like, or hover / hold for all reactions"
          className={`animate-fb-active flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors duration-150 select-none ${
            myReactionMeta
              ? "hover:bg-emerald-50/70 active:bg-emerald-50"
              : "text-slate-600 hover:bg-slate-100/90 active:bg-slate-100"
          }`}
        >
          {myReactionMeta ? (
            <>
              <FbReactionIcon type={myReactionMeta.type} size={22} />
              <span className={`font-bold ${myReactionMeta.labelColor}`}>
                {myReactionMeta.label}
              </span>
            </>
          ) : (
            <>
              <ThumbsUp className="h-[19px] w-[19px] text-slate-500 stroke-[1.9]" />
              <span className="font-semibold text-slate-600">Like</span>
            </>
          )}
        </button>
      </div>

      {/* 3. Authentic Facebook "Who Reacted" Breakdown Modal */}
      <ModalSheet
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Reactions"
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          {/* Classic Facebook Colored-Underline Reaction Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200 -mx-4 px-4 sm:-mx-5 sm:px-5">
            <button
              type="button"
              onClick={() => setDetailsTab("all")}
              className={`shrink-0 whitespace-nowrap border-b-[3px] px-3.5 py-2.5 text-[13px] font-bold transition ${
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
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 border-b-[3px] px-3 py-2.5 text-[13px] font-bold transition ${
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
