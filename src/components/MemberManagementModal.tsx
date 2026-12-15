"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useClub } from "@/context/ClubContext";
import ModalSheet from "@/components/ModalSheet";
import UserAvatar from "@/components/UserAvatar";
import { User } from "@/types";
import {
  Search,
  Wallet,
  Trash2,
  ArrowLeft,
  Plus,
  Minus,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  Users,
} from "lucide-react";

interface MemberManagementModalProps {
  open: boolean;
  onClose: () => void;
  initialMemberId?: string | null;
  initialAction?: "balance" | "remove" | null;
}

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

export default function MemberManagementModal({
  open,
  onClose,
  initialMemberId = null,
  initialAction = null,
}: MemberManagementModalProps) {
  const { currentUser, users, customizeMemberTokens, removeMember } = useClub();
  const isAdmin = currentUser?.role === "admin";

  const playerMembers = useMemo(
    () =>
      users
        .filter((u) => u.role === "member")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [users]
  );

  const [search, setSearch] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<"balance" | "remove" | null>(
    null
  );

  // Balance customizer form states
  const [balanceMode, setBalanceMode] = useState<"add" | "deduct" | "set">(
    "add"
  );
  const [amountInput, setAmountInput] = useState<string>("100");
  const [reasonInput, setReasonInput] = useState<string>("");

  // Remove confirmation checkbox
  const [confirmRemoveChecked, setConfirmRemoveChecked] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setFeedback(null);
      setConfirmRemoveChecked(false);
      if (initialMemberId && initialAction && isAdmin) {
        setSelectedMemberId(initialMemberId);
        setActiveAction(initialAction);
        const found = playerMembers.find((m) => m.id === initialMemberId);
        if (found && initialAction === "balance") {
          setBalanceMode("add");
          setAmountInput("100");
          setReasonInput("");
        }
      } else {
        setSelectedMemberId(null);
        setActiveAction(null);
      }
    }
  }, [open, initialMemberId, initialAction, isAdmin, playerMembers]);

  const selectedMember: User | null = useMemo(
    () => playerMembers.find((m) => m.id === selectedMemberId) || null,
    [playerMembers, selectedMemberId]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return playerMembers;
    return playerMembers.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.playStyle || "").toLowerCase().includes(q)
    );
  }, [playerMembers, search]);

  const combinedBalance = useMemo(
    () => playerMembers.reduce((sum, m) => sum + m.tokens, 0),
    [playerMembers]
  );

  const openBalanceEditor = (member: User) => {
    setFeedback(null);
    setSelectedMemberId(member.id);
    setActiveAction("balance");
    setBalanceMode("add");
    setAmountInput("100");
    setReasonInput("");
  };

  const openRemoveConfirm = (member: User) => {
    setFeedback(null);
    setSelectedMemberId(member.id);
    setActiveAction("remove");
    setConfirmRemoveChecked(false);
  };

  const goBackToList = () => {
    setSelectedMemberId(null);
    setActiveAction(null);
    setConfirmRemoveChecked(false);
  };

  // Compute live preview for balance customization
  const parsedAmount = Number(amountInput);
  const isValidAmount =
    amountInput.trim() !== "" &&
    Number.isFinite(parsedAmount) &&
    (balanceMode === "set" ? true : parsedAmount > 0);

  const projectedBalance = useMemo(() => {
    if (!selectedMember || !isValidAmount) return null;
    if (balanceMode === "add") {
      return Number((selectedMember.tokens + parsedAmount).toFixed(2));
    }
    if (balanceMode === "deduct") {
      return Number((selectedMember.tokens - parsedAmount).toFixed(2));
    }
    return Number(parsedAmount.toFixed(2));
  }, [selectedMember, isValidAmount, balanceMode, parsedAmount]);

  const projectedDelta = useMemo(() => {
    if (!selectedMember || projectedBalance === null) return null;
    return Number((projectedBalance - selectedMember.tokens).toFixed(2));
  }, [selectedMember, projectedBalance]);

  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !isValidAmount) return;

    const res = customizeMemberTokens(selectedMember.id, {
      mode: balanceMode,
      amount: parsedAmount,
      reason: reasonInput.trim() || undefined,
    });

    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message,
    });

    if (res.success) {
      goBackToList();
    }
  };

  const handleConfirmRemove = () => {
    if (!selectedMember || !confirmRemoveChecked) return;
    const res = removeMember(selectedMember.id);
    setFeedback({
      type: res.success ? "success" : "error",
      text: res.message,
    });
    if (res.success) {
      goBackToList();
    }
  };

  const modalTitle =
    activeAction === "balance" && selectedMember
      ? "Customize Member Money"
      : activeAction === "remove" && selectedMember
      ? "Remove Club Member"
      : isAdmin
      ? "Members & Wallet Control"
      : "Member Token Balances";

  const modalSubtitle =
    activeAction === "balance" && selectedMember
      ? `${selectedMember.name} • Current: ${selectedMember.tokens.toFixed(2)} TK`
      : activeAction === "remove" && selectedMember
      ? "Permanent Account Removal"
      : isAdmin
      ? "500 TK Welcome Base • Admin Management"
      : "500 TK Welcome Base";

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      maxWidth="max-w-lg"
    >
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mb-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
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

      {/* VIEW A: Admin Customize Member Balance */}
      {isAdmin && activeAction === "balance" && selectedMember ? (
        <form onSubmit={handleSaveBalance} className="space-y-4">
          <button
            type="button"
            onClick={goBackToList}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to all members
          </button>

          {/* Selected Member Identity Card */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar
                name={selectedMember.name}
                avatarUrl={selectedMember.avatarUrl}
                avatarColor={selectedMember.avatarColor}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {selectedMember.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {selectedMember.email}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Current
              </span>
              <span
                className={`font-mono text-sm font-extrabold ${
                  selectedMember.tokens < 0
                    ? "text-rose-600"
                    : "text-emerald-700"
                }`}
              >
                {selectedMember.tokens.toFixed(2)} TK
              </span>
            </div>
          </div>

          {/* 3-Mode Segmented Control */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Adjustment Mode
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1">
              <button
                type="button"
                onClick={() => {
                  setBalanceMode("add");
                  if (!amountInput || Number(amountInput) <= 0) {
                    setAmountInput("100");
                  }
                }}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-bold transition ${
                  balanceMode === "add"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setBalanceMode("deduct");
                  if (!amountInput || Number(amountInput) <= 0) {
                    setAmountInput("100");
                  }
                }}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-bold transition ${
                  balanceMode === "deduct"
                    ? "bg-rose-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Minus className="h-3.5 w-3.5" />
                Deduct
              </button>
              <button
                type="button"
                onClick={() => {
                  setBalanceMode("set");
                  setAmountInput(String(selectedMember.tokens));
                }}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-bold transition ${
                  balanceMode === "set"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Set Exact
              </button>
            </div>
          </div>

          {/* Amount Input + Quick Preset Chips */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {balanceMode === "add"
                ? "Amount to Add (BDT / TK)"
                : balanceMode === "deduct"
                ? "Amount to Deduct (BDT / TK)"
                : "New Exact Balance (BDT / TK)"}
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              required
              min={balanceMode === "set" ? undefined : "0.01"}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={balanceMode === "set" ? "e.g. 500" : "e.g. 200"}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-base sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />

            {/* Quick BDT Presets */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmountInput(String(val))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 active:scale-95 transition"
                >
                  {balanceMode === "add"
                    ? `+${val}`
                    : balanceMode === "deduct"
                    ? `-${val}`
                    : `${val} TK`}
                </button>
              ))}
              {balanceMode === "set" && (
                <button
                  type="button"
                  onClick={() => setAmountInput("0")}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-100 active:scale-95 transition"
                >
                  0 TK
                </button>
              )}
            </div>
          </div>

          {/* Optional Reason / Note */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Reason / Note{" "}
              <span className="font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={reasonInput}
              onChange={(e) => setReasonInput(e.target.value)}
              placeholder="e.g., Cash paid, monthly deposit, shuttle adjustment"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Live Calculation Preview */}
          {projectedBalance !== null && projectedDelta !== null && (
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-950">
                  Updated Balance Preview
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-xs font-extrabold ${
                    projectedDelta > 0
                      ? "bg-emerald-100 text-emerald-800"
                      : projectedDelta < 0
                      ? "bg-rose-100 text-rose-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {projectedDelta > 0
                    ? `+${projectedDelta.toFixed(2)}`
                    : projectedDelta.toFixed(2)}{" "}
                  TK
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono">
                <span className="text-xs text-slate-500">
                  {selectedMember.tokens.toFixed(2)} TK →
                </span>
                <span
                  className={`text-lg font-black ${
                    projectedBalance < 0 ? "text-rose-600" : "text-emerald-800"
                  }`}
                >
                  {projectedBalance.toFixed(2)} TK
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-emerald-900/75 leading-snug">
                Logged in Token Activity History and sent as an in-app
                notification to {selectedMember.name}.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={goBackToList}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                !isValidAmount ||
                projectedDelta === null ||
                projectedDelta === 0
              }
              className={`min-h-[44px] rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm active:scale-95 transition disabled:opacity-45 ${
                balanceMode === "deduct"
                  ? "bg-rose-600 hover:bg-rose-500"
                  : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              Update Balance
            </button>
          </div>
        </form>
      ) : isAdmin && activeAction === "remove" && selectedMember ? (
        /* VIEW B: Admin Permanent Remove User Confirmation */
        <div className="space-y-4">
          <button
            type="button"
            onClick={goBackToList}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to all members
          </button>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-rose-950">
                  Remove {selectedMember.name}?
                </h4>
                <p className="text-xs text-rose-800/80 truncate">
                  {selectedMember.email}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-white/90 border border-rose-100 px-3 py-2 text-xs">
              <span className="text-slate-600">Current Wallet Balance</span>
              <span className="font-mono font-bold text-slate-900">
                {selectedMember.tokens.toFixed(2)} TK
              </span>
            </div>

            <ul className="space-y-1.5 text-xs text-rose-900/85 leading-relaxed list-disc pl-4">
              <li>
                This permanently removes their account from ShuttlePulse and
                signs them out automatically.
              </li>
              <li>
                They will no longer appear in active attendance sheets, surveys,
                rankings, or club email broadcasts.
              </li>
              <li>
                Past attendance cost splits, donations, and financial ledger
                history stay safely preserved.
              </li>
            </ul>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmRemoveChecked}
              onChange={(e) => setConfirmRemoveChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 shrink-0"
            />
            <span className="text-xs font-medium text-slate-700 leading-snug">
              I confirm that I want to permanently remove{" "}
              <strong className="text-slate-900">{selectedMember.name}</strong>{" "}
              from the website.
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={goBackToList}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!confirmRemoveChecked}
              onClick={handleConfirmRemove}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-500 active:scale-95 transition disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove User
            </button>
          </div>
        </div>
      ) : (
        /* VIEW C: Members Directory (Balances + Admin Actions) */
        <div className="space-y-3">
          {/* Summary Bar */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50/90 px-3 py-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                <Users className="h-3 w-3 text-emerald-600" />
                Active Members
              </span>
              <span className="mt-0.5 block font-mono text-base font-extrabold text-slate-900">
                {playerMembers.length}
              </span>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/90 px-3 py-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                <Wallet className="h-3 w-3 text-emerald-600" />
                Total Wallets
              </span>
              <span className="mt-0.5 block font-mono text-base font-extrabold text-emerald-700">
                {combinedBalance.toFixed(2)} TK
              </span>
            </div>
          </div>

          {/* Search Input */}
          {playerMembers.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search member by name or email..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {/* Members List */}
          {filteredMembers.length > 0 ? (
            <div className="space-y-2">
              {filteredMembers.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200/75 bg-slate-50/60 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        name={m.name}
                        avatarUrl={m.avatarUrl}
                        avatarColor={m.avatarColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {m.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {m.email}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 font-mono text-xs font-extrabold ${
                        m.tokens < 0
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : m.tokens <= 50
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {m.tokens.toFixed(2)} TK
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => openBalanceEditor(m)}
                        className="btn-interactive inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                      >
                        <Wallet className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        Customize Money
                      </button>
                      <button
                        type="button"
                        onClick={() => openRemoveConfirm(m)}
                        className="btn-interactive inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        Remove User
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center">
              <p className="text-xs font-semibold text-slate-500">
                {playerMembers.length === 0
                  ? "No playing members registered yet."
                  : "No members matched your search."}
              </p>
            </div>
          )}
        </div>
      )}
    </ModalSheet>
  );
}
