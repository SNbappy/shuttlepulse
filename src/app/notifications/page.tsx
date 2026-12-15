"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useClub } from "@/context/ClubContext";
import {
  Bell,
  CheckCheck,
  Megaphone,
  BarChart2,
  Wallet,
  ChevronRight,
  RefreshCw,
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

export default function NotificationsPage() {
  const router = useRouter();
  const {
    userNotifications,
    unreadNotificationCount,
    isNotificationRead,
    markNotificationRead,
    markAllNotificationsRead,
    refreshFromCloud,
  } = useClub();

  const [filter, setFilter] = useState<"all" | "unread" | "announcements" | "wallet">("all");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    if (filter === "unread") {
      return userNotifications.filter((n) => !isNotificationRead(n.id));
    }
    if (filter === "announcements") {
      return userNotifications.filter(
        (n) => n.type === "notice" || n.type === "poll"
      );
    }
    if (filter === "wallet") {
      return userNotifications.filter((n) => n.type === "balance");
    }
    return userNotifications;
  }, [userNotifications, filter, isNotificationRead]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshFromCloud();
    setRefreshing(false);
  };

  return (
    <div className="animate-fade-up mx-auto max-w-3xl px-4 pt-4 pb-10 space-y-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              Notifications
            </h1>
            {unreadNotificationCount > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                {unreadNotificationCount} new
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 truncate">
            Notices, live polls &amp; wallet updates
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Refresh notifications"
            className="btn-interactive flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin text-emerald-600" : ""}`}
            />
          </button>

          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="btn-interactive inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { key: "all", label: `All (${userNotifications.length})` },
            { key: "unread", label: `Unread (${unreadNotificationCount})` },
            { key: "announcements", label: "Notices & Polls" },
            { key: "wallet", label: "Wallet" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`shrink-0 whitespace-nowrap min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              filter === tab.key
                ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                : "border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {filtered.length > 0 ? (
        <div className="space-y-2.5">
          {filtered.map((notif) => {
            const read = isNotificationRead(notif.id);
            const Icon =
              notif.type === "poll"
                ? BarChart2
                : notif.type === "balance"
                ? Wallet
                : notif.type === "notice"
                ? Megaphone
                : Bell;

            const iconStyle =
              notif.type === "poll"
                ? "bg-indigo-100 text-indigo-700"
                : notif.type === "balance"
                ? "bg-amber-100 text-amber-800"
                : "bg-emerald-100 text-emerald-700";

            return (
              <button
                key={notif.id}
                type="button"
                onClick={() => {
                  markNotificationRead(notif.id);
                  if (notif.link) {
                    router.push(notif.link);
                  }
                }}
                className={`btn-interactive w-full text-left flex items-start gap-3 rounded-2xl border p-3.5 sm:p-4 shadow-sm transition ${
                  read
                    ? "border-slate-200/70 bg-white/90 hover:bg-white"
                    : "border-emerald-300 bg-emerald-50/45 hover:bg-emerald-50/75"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                >
                  <Icon className="h-4 w-4" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-xs sm:text-sm leading-snug break-words ${
                        read
                          ? "font-semibold text-slate-800"
                          : "font-extrabold text-slate-950"
                      }`}
                    >
                      {notif.title}
                    </p>
                    {!read && (
                      <span
                        aria-label="Unread"
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-2 ring-emerald-200"
                      />
                    )}
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed break-words">
                    {notif.message}
                  </p>

                  <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-400">
                    <span>{formatRelativeTime(notif.createdAt)}</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                      Open
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center shadow-sm space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Bell className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {filter === "unread"
              ? "You're all caught up!"
              : "No notifications yet"}
          </p>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Club notices, polls, and wallet updates will appear here as soon as
            they are posted.
          </p>
        </div>
      )}
    </div>
  );
}
