"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  User,
  Session,
  WeeklyRating,
  Donation,
  TokenTransaction,
  AttendanceRecord,
  SurveyScores,
  SurveyQuestion,
  Announcement,
  AnnouncementType,
  PollOption,
  PollVote,
  ClubNotification,
  NotificationRead,
  AnnouncementReaction,
  ReactionType,
  EmailBroadcastResult,
} from "@/types";
import {
  INITIAL_USERS,
  INITIAL_SESSIONS,
  INITIAL_RATINGS,
  INITIAL_DONATIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_SURVEY_QUESTIONS,
  getWeeksForMonth,
} from "@/lib/mockData";
import {
  isSupabaseConfigured,
  supabaseSelect,
  supabaseUpsert,
  supabaseDeleteById,
} from "@/lib/supabase";

interface ClubContextType {
  currentUser: User | null;
  hydrated: boolean;
  users: User[];
  sessions: Session[];
  ratings: WeeklyRating[];
  donations: Donation[];
  transactions: TokenTransaction[];
  surveyQuestions: SurveyQuestion[];
  announcements: Announcement[];
  pollVotes: PollVote[];
  announcementReactions: AnnouncementReaction[];
  notifications: ClubNotification[];
  notificationReads: NotificationRead[];
  userNotifications: ClubNotification[];
  unreadNotificationCount: number;
  isNotificationRead: (notificationId: string) => boolean;
  imgbbApiKey: string;
  setImgbbApiKey: (key: string) => void;
  brevoApiKey: string;
  setBrevoApiKey: (key: string) => void;
  supabaseConnected: boolean;
  refreshFromCloud: () => Promise<void>;
  login: (
    email: string,
    password?: string
  ) => { success: boolean; message: string };
  logout: () => void;
  registerMember: (
    name: string,
    email: string,
    password: string,
    playStyle?: string,
    avatarUrl?: string
  ) => { success: boolean; message: string };
  resetPasswordByEmail: (
    email: string,
    newPassword: string
  ) => { success: boolean; message: string };
  updateUserProfile: (updates: {
    name?: string;
    playStyle?: string;
    password?: string;
    avatarUrl?: string | null;
  }) => { success: boolean; message: string };
  recordAttendanceSession: (
    title: string,
    date: string,
    shuttleCost: number,
    records: AttendanceRecord[]
  ) => { success: boolean; message: string };
  updateAttendanceSession: (
    sessionId: string,
    shuttleCost: number,
    records: AttendanceRecord[]
  ) => { success: boolean; message: string };
  toggleSingleAttendanceBox: (
    sessionId: string,
    memberId: string
  ) => { success: boolean; message: string };
  submitWeeklyRating: (
    weekKey: string,
    targetMemberId: string,
    scores: SurveyScores,
    comment?: string,
    questionScores?: Record<string, number>
  ) => { success: boolean; message: string };
  updateSurveyQuestions: (
    updatedQuestions: SurveyQuestion[]
  ) => { success: boolean; message: string };
  addManualDonation: (
    memberId: string,
    amount: number,
    purpose: string,
    note?: string,
    date?: string
  ) => { success: boolean; message: string };
  updateManualDonation: (
    donationId: string,
    memberId: string,
    amount: number,
    purpose: string,
    note?: string,
    date?: string
  ) => { success: boolean; message: string };
  deleteManualDonation: (
    donationId: string
  ) => { success: boolean; message: string };
  topUpMemberTokens: (
    memberId: string,
    amount: number,
    reason?: string
  ) => { success: boolean; message: string };
  customizeMemberTokens: (
    memberId: string,
    params: {
      mode: "add" | "deduct" | "set";
      amount: number;
      reason?: string;
    }
  ) => { success: boolean; message: string };
  removeMember: (memberId: string) => { success: boolean; message: string };
  createAnnouncement: (input: {
    type: AnnouncementType;
    title: string;
    body: string;
    options?: string[];
    allowMultiple?: boolean;
    isPinned?: boolean;
    closesAt?: string;
  }) => Promise<{
    success: boolean;
    message: string;
    announcement?: Announcement;
    emailResult?: EmailBroadcastResult;
  }>;
  toggleAnnouncementPin: (
    announcementId: string
  ) => { success: boolean; message: string };
  togglePollClosed: (
    announcementId: string
  ) => { success: boolean; message: string };
  deleteAnnouncement: (
    announcementId: string
  ) => { success: boolean; message: string };
  castPollVote: (
    announcementId: string,
    optionIds: string[]
  ) => { success: boolean; message: string };
  toggleAnnouncementReaction: (
    announcementId: string,
    reaction: ReactionType
  ) => { success: boolean; message: string };
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
}

const ClubContext = createContext<ClubContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: "sp_users_prod_v1",
  CURRENT_USER_ID: "sp_current_user_id_prod_v1",
  SESSIONS: "sp_sessions_prod_v1",
  RATINGS: "sp_ratings_prod_v1",
  DONATIONS: "sp_donations_prod_v1",
  TRANSACTIONS: "sp_transactions_prod_v1",
  QUESTIONS: "sp_survey_questions_prod_v1",
  ANNOUNCEMENTS: "sp_announcements_prod_v1",
  POLL_VOTES: "sp_poll_votes_prod_v1",
  ANNOUNCEMENT_REACTIONS: "sp_announcement_reactions_prod_v1",
  NOTIFICATIONS: "sp_notifications_prod_v1",
  NOTIFICATION_READS: "sp_notification_reads_prod_v1",
  IMGBB_KEY: "sp_imgbb_api_key_v1",
  BREVO_KEY: "sp_brevo_api_key_v1",
};

const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-600",
  "from-sky-500 to-blue-600",
  "from-purple-500 to-indigo-600",
  "from-rose-500 to-pink-600",
  "from-lime-500 to-green-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-teal-600",
];

// Row mappers between TypeScript camelCase and Supabase PostgreSQL snake_case
function mapUserToDb(u: User) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    password: u.password || "",
    role: u.role,
    tokens: u.tokens,
    avatar_color: u.avatarColor,
    avatar_url: u.avatarUrl || null,
    joined_at: u.joinedAt,
    play_style: u.playStyle || null,
  };
}

function mapUserFromDb(r: Record<string, unknown>): User {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    password: r.password ? String(r.password) : undefined,
    role: r.role === "admin" ? "admin" : "member",
    tokens: Number(r.tokens ?? 0),
    avatarColor: String(r.avatar_color || "from-emerald-500 to-teal-600"),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    joinedAt: String(r.joined_at || ""),
    playStyle: r.play_style ? String(r.play_style) : undefined,
  };
}

function mapSessionToDb(s: Session) {
  return {
    id: s.id,
    date: s.date,
    title: s.title,
    shuttle_cost: s.shuttleCost,
    present_count: s.presentCount,
    cost_per_member: s.costPerMember,
    records: s.records,
    created_at: s.createdAt,
  };
}

function mapSessionFromDb(r: Record<string, unknown>): Session {
  return {
    id: String(r.id),
    date: String(r.date),
    title: String(r.title),
    shuttleCost: Number(r.shuttle_cost ?? 0),
    presentCount: Number(r.present_count ?? 0),
    costPerMember: Number(r.cost_per_member ?? 0),
    records: Array.isArray(r.records) ? (r.records as AttendanceRecord[]) : [],
    createdAt: String(r.created_at || ""),
  };
}

function mapRatingToDb(rt: WeeklyRating) {
  return {
    id: rt.id,
    week_key: rt.weekKey,
    week_label: rt.weekLabel,
    month_key: rt.monthKey,
    rater_id: rt.raterId,
    target_member_id: rt.targetMemberId,
    question_scores: rt.questionScores || {},
    scores: rt.scores,
    overall_score: rt.overallScore,
    comment: rt.comment || null,
    created_at: rt.createdAt,
  };
}

function mapRatingFromDb(r: Record<string, unknown>): WeeklyRating {
  return {
    id: String(r.id),
    weekKey: String(r.week_key),
    weekLabel: String(r.week_label),
    monthKey: String(r.month_key),
    raterId: String(r.rater_id),
    targetMemberId: String(r.target_member_id),
    questionScores: (r.question_scores as Record<string, number>) || undefined,
    scores: (r.scores as SurveyScores) || {
      gameplay: 8,
      stamina: 8,
      tactics: 8,
      sportsmanship: 8,
    },
    overallScore: Number(r.overall_score ?? 0),
    comment: r.comment ? String(r.comment) : undefined,
    createdAt: String(r.created_at || ""),
  };
}

function mapDonationToDb(d: Donation) {
  return {
    id: d.id,
    member_id: d.memberId,
    member_name: d.memberName,
    member_email: d.memberEmail,
    avatar_color: d.avatarColor,
    avatar_url: d.avatarUrl || null,
    amount: d.amount,
    purpose: d.purpose,
    note: d.note || null,
    date: d.date,
    added_by_admin: d.addedByAdmin,
  };
}

function mapDonationFromDb(r: Record<string, unknown>): Donation {
  return {
    id: String(r.id),
    memberId: String(r.member_id),
    memberName: String(r.member_name),
    memberEmail: String(r.member_email),
    avatarColor: String(r.avatar_color || "from-emerald-500 to-teal-600"),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    amount: Number(r.amount ?? 0),
    purpose: String(r.purpose || ""),
    note: r.note ? String(r.note) : undefined,
    date: String(r.date || ""),
    addedByAdmin: String(r.added_by_admin || "Admin"),
  };
}

function mapTxToDb(tx: TokenTransaction) {
  return {
    id: tx.id,
    member_id: tx.memberId,
    member_name: tx.memberName,
    amount: tx.amount,
    type: tx.type,
    description: tx.description,
    date: tx.date,
  };
}

function mapTxFromDb(r: Record<string, unknown>): TokenTransaction {
  return {
    id: String(r.id),
    memberId: String(r.member_id),
    memberName: String(r.member_name),
    amount: Number(r.amount ?? 0),
    type: (r.type as TokenTransaction["type"]) || "shuttle_deduction",
    description: String(r.description || ""),
    date: String(r.date || ""),
  };
}

function mapAnnouncementToDb(a: Announcement) {
  return {
    id: a.id,
    type: a.type,
    title: a.title,
    body: a.body,
    options: a.options,
    allow_multiple: a.allowMultiple,
    is_pinned: a.isPinned,
    is_closed: a.isClosed,
    closes_at: a.closesAt || null,
    created_by: a.createdBy,
    created_at: a.createdAt,
  };
}

function mapAnnouncementFromDb(r: Record<string, unknown>): Announcement {
  const rawOptions = Array.isArray(r.options) ? r.options : [];
  const options: PollOption[] = rawOptions
    .map((o) => {
      if (o && typeof o === "object") {
        const obj = o as Record<string, unknown>;
        return {
          id: String(obj.id || ""),
          text: String(obj.text || ""),
        };
      }
      return null;
    })
    .filter((o): o is PollOption => Boolean(o && o.id && o.text));

  return {
    id: String(r.id),
    type: r.type === "poll" ? "poll" : "notice",
    title: String(r.title || ""),
    body: String(r.body || ""),
    options,
    allowMultiple: Boolean(r.allow_multiple),
    isPinned: Boolean(r.is_pinned),
    isClosed: Boolean(r.is_closed),
    closesAt: r.closes_at ? String(r.closes_at) : undefined,
    createdBy: String(r.created_by || "Admin"),
    createdAt: String(r.created_at || ""),
  };
}

function mapPollVoteToDb(v: PollVote) {
  return {
    id: v.id,
    announcement_id: v.announcementId,
    member_id: v.memberId,
    member_name: v.memberName,
    option_ids: v.optionIds,
    created_at: v.createdAt,
  };
}

function mapPollVoteFromDb(r: Record<string, unknown>): PollVote {
  return {
    id: String(r.id),
    announcementId: String(r.announcement_id),
    memberId: String(r.member_id),
    memberName: String(r.member_name || "Member"),
    optionIds: Array.isArray(r.option_ids)
      ? r.option_ids.map((id) => String(id))
      : [],
    createdAt: String(r.created_at || ""),
  };
}

function mapNotificationToDb(n: ClubNotification) {
  return {
    id: n.id,
    recipient_id: n.recipientId,
    type: n.type,
    title: n.title,
    message: n.message,
    link: n.link,
    announcement_id: n.announcementId || null,
    created_at: n.createdAt,
  };
}

function mapNotificationFromDb(r: Record<string, unknown>): ClubNotification {
  const rawType = String(r.type || "notice");
  const type: ClubNotification["type"] =
    rawType === "poll" || rawType === "balance" || rawType === "system"
      ? rawType
      : "notice";
  return {
    id: String(r.id),
    recipientId: String(r.recipient_id || "all"),
    type,
    title: String(r.title || ""),
    message: String(r.message || ""),
    link: String(r.link || "/announcements"),
    announcementId: r.announcement_id ? String(r.announcement_id) : undefined,
    createdAt: String(r.created_at || ""),
  };
}

function mapNotificationReadToDb(rd: NotificationRead) {
  return {
    id: rd.id,
    notification_id: rd.notificationId,
    user_id: rd.userId,
    read_at: rd.readAt,
  };
}

function mapNotificationReadFromDb(
  r: Record<string, unknown>
): NotificationRead {
  return {
    id: String(r.id),
    notificationId: String(r.notification_id),
    userId: String(r.user_id),
    readAt: String(r.read_at || ""),
  };
}

const VALID_REACTIONS = new Set<ReactionType>([
  "like",
  "love",
  "care",
  "haha",
  "wow",
  "sad",
  "angry",
]);

function mapReactionToDb(rx: AnnouncementReaction) {
  return {
    id: rx.id,
    announcement_id: rx.announcementId,
    user_id: rx.userId,
    user_name: rx.userName,
    reaction: rx.reaction,
    created_at: rx.createdAt,
  };
}

function mapReactionFromDb(r: Record<string, unknown>): AnnouncementReaction {
  const raw = String(r.reaction || "like") as ReactionType;
  return {
    id: String(r.id),
    announcementId: String(r.announcement_id),
    userId: String(r.user_id),
    userName: String(r.user_name || "Member"),
    reaction: VALID_REACTIONS.has(raw) ? raw : "like",
    createdAt: String(r.created_at || ""),
  };
}

export function ClubProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Session[]>(INITIAL_SESSIONS);
  const [ratings, setRatings] = useState<WeeklyRating[]>(INITIAL_RATINGS);
  const [donations, setDonations] = useState<Donation[]>(INITIAL_DONATIONS);
  const [transactions, setTransactions] =
    useState<TokenTransaction[]>(INITIAL_TRANSACTIONS);
  const [surveyQuestions, setSurveyQuestions] = useState<SurveyQuestion[]>(
    INITIAL_SURVEY_QUESTIONS
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [pollVotes, setPollVotes] = useState<PollVote[]>([]);
  const [announcementReactions, setAnnouncementReactions] = useState<
    AnnouncementReaction[]
  >([]);
  const [notifications, setNotifications] = useState<ClubNotification[]>([]);
  const [notificationReads, setNotificationReads] = useState<
    NotificationRead[]
  >([]);
  const [imgbbApiKey, setImgbbApiKeyState] = useState<string>(
    process.env.NEXT_PUBLIC_IMGBB_API_KEY || ""
  );
  const [brevoApiKey, setBrevoApiKeyState] = useState<string>(
    process.env.NEXT_PUBLIC_BREVO_API_KEY || ""
  );
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const refreshFromCloud = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    try {
      const [
        dbUsers,
        dbSessions,
        dbRatings,
        dbDonations,
        dbTx,
        dbQs,
        dbAnnouncements,
        dbPollVotes,
        dbReactions,
        dbNotifications,
        dbNotificationReads,
      ] = await Promise.all([
        supabaseSelect<Record<string, unknown>>("sp_users"),
        supabaseSelect<Record<string, unknown>>(
          "sp_sessions",
          "select=*&order=created_at.desc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_ratings",
          "select=*&order=created_at.desc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_donations",
          "select=*&order=date.desc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_transactions",
          "select=*&order=date.desc"
        ),
        supabaseSelect<SurveyQuestion>(
          "sp_questions",
          "select=*&order=number.asc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_announcements",
          "select=*&order=is_pinned.desc,created_at.desc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_poll_votes",
          "select=*&order=created_at.desc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_announcement_reactions",
          "select=*&order=created_at.desc"
        ),
        supabaseSelect<Record<string, unknown>>(
          "sp_notifications",
          "select=*&order=created_at.desc"
        ),
        supabaseSelect<Record<string, unknown>>("sp_notification_reads"),
      ]);

      if (dbUsers) {
        setSupabaseConnected(true);
        const mappedUsers = dbUsers.map(mapUserFromDb);
        if (!mappedUsers.some((u) => u.role === "admin")) {
          mappedUsers.unshift(INITIAL_USERS[0]);
          await supabaseUpsert("sp_users", mapUserToDb(INITIAL_USERS[0]));
        }
        setUsers(mappedUsers);

        // If the currently signed-in member was removed by Admin, sign them out immediately
        setCurrentUserId((prevId) => {
          if (prevId && !mappedUsers.some((u) => u.id === prevId)) {
            if (typeof window !== "undefined") {
              localStorage.removeItem("sp_auth_authenticated");
              localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, "null");
            }
            return null;
          }
          return prevId;
        });
      }
      if (dbSessions) setSessions(dbSessions.map(mapSessionFromDb));
      if (dbRatings) setRatings(dbRatings.map(mapRatingFromDb));
      if (dbDonations) setDonations(dbDonations.map(mapDonationFromDb));
      if (dbTx) setTransactions(dbTx.map(mapTxFromDb));
      if (dbQs && dbQs.length === 25) setSurveyQuestions(dbQs);
      if (dbAnnouncements) {
        setAnnouncements(dbAnnouncements.map(mapAnnouncementFromDb));
      }
      if (dbPollVotes) setPollVotes(dbPollVotes.map(mapPollVoteFromDb));
      if (dbReactions) {
        setAnnouncementReactions(dbReactions.map(mapReactionFromDb));
      }
      if (dbNotifications) {
        setNotifications(dbNotifications.map(mapNotificationFromDb));
      }
      if (dbNotificationReads) {
        setNotificationReads(
          dbNotificationReads.map(mapNotificationReadFromDb)
        );
      }
    } catch (e) {
      console.warn("Cloud refresh error:", e);
    }
  }, []);

  // 1. Load from localStorage & sync from Supabase if configured
  useEffect(() => {
    async function initStore() {
      try {
        const savedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
        const savedCurrentId = localStorage.getItem(
          STORAGE_KEYS.CURRENT_USER_ID
        );
        const isAuthenticated =
          localStorage.getItem("sp_auth_authenticated") === "true";
        const savedSessions = localStorage.getItem(STORAGE_KEYS.SESSIONS);
        const savedRatings = localStorage.getItem(STORAGE_KEYS.RATINGS);
        const savedDonations = localStorage.getItem(STORAGE_KEYS.DONATIONS);
        const savedTransactions = localStorage.getItem(
          STORAGE_KEYS.TRANSACTIONS
        );
        const savedQuestions = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
        const savedAnnouncements = localStorage.getItem(
          STORAGE_KEYS.ANNOUNCEMENTS
        );
        const savedPollVotes = localStorage.getItem(STORAGE_KEYS.POLL_VOTES);
        const savedReactions = localStorage.getItem(
          STORAGE_KEYS.ANNOUNCEMENT_REACTIONS
        );
        const savedNotifications = localStorage.getItem(
          STORAGE_KEYS.NOTIFICATIONS
        );
        const savedNotificationReads = localStorage.getItem(
          STORAGE_KEYS.NOTIFICATION_READS
        );
        const savedImgbb = localStorage.getItem(STORAGE_KEYS.IMGBB_KEY);
        const savedBrevo = localStorage.getItem(STORAGE_KEYS.BREVO_KEY);

        if (savedUsers) {
          const parsed: User[] = JSON.parse(savedUsers);
          const hasAdmin = parsed.some((u) => u.role === "admin");
          if (!hasAdmin) {
            parsed.unshift(INITIAL_USERS[0]);
          } else {
            parsed.forEach((u) => {
              if (u.role === "admin") u.name = "Admin";
            });
          }
          setUsers(parsed);
        }
        if (savedCurrentId !== null && savedCurrentId !== "null") {
          // If admin-1 was previously set by default without explicit login, clear it
          if (savedCurrentId === "admin-1" && !isAuthenticated) {
            setCurrentUserId(null);
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, "null");
          } else {
            setCurrentUserId(savedCurrentId);
          }
        } else {
          setCurrentUserId(null);
        }
        if (savedSessions) setSessions(JSON.parse(savedSessions));
        if (savedRatings) setRatings(JSON.parse(savedRatings));
        if (savedDonations) setDonations(JSON.parse(savedDonations));
        if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
        if (savedQuestions) setSurveyQuestions(JSON.parse(savedQuestions));
        if (savedAnnouncements) {
          setAnnouncements(JSON.parse(savedAnnouncements));
        }
        if (savedPollVotes) setPollVotes(JSON.parse(savedPollVotes));
        if (savedReactions) {
          setAnnouncementReactions(JSON.parse(savedReactions));
        }
        if (savedNotifications) {
          setNotifications(JSON.parse(savedNotifications));
        }
        if (savedNotificationReads) {
          setNotificationReads(JSON.parse(savedNotificationReads));
        }
        if (savedImgbb) setImgbbApiKeyState(savedImgbb);
        if (savedBrevo) setBrevoApiKeyState(savedBrevo);

        // Fetch live data from Supabase if NEXT_PUBLIC_SUPABASE_URL is configured
        await refreshFromCloud();
      } catch (e) {
        console.error("Failed to initialize state:", e);
      } finally {
        setHydrated(true);
      }
    }

    initStore();
  }, [refreshFromCloud]);

  // Auto-refresh when returning to the tab / mobile PWA after >15 seconds
  useEffect(() => {
    if (!hydrated || !isSupabaseConfigured()) return;
    let lastSync = Date.now();
    const handleVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastSync > 15000
      ) {
        lastSync = Date.now();
        void refreshFromCloud();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [hydrated, refreshFromCloud]);

  // Persist to localStorage for instant offline / mobile caching
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    localStorage.setItem(
      STORAGE_KEYS.CURRENT_USER_ID,
      currentUserId ? currentUserId : "null"
    );
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    localStorage.setItem(STORAGE_KEYS.RATINGS, JSON.stringify(ratings));
    localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(donations));
    localStorage.setItem(
      STORAGE_KEYS.TRANSACTIONS,
      JSON.stringify(transactions)
    );
    localStorage.setItem(
      STORAGE_KEYS.QUESTIONS,
      JSON.stringify(surveyQuestions)
    );
    localStorage.setItem(
      STORAGE_KEYS.ANNOUNCEMENTS,
      JSON.stringify(announcements)
    );
    localStorage.setItem(STORAGE_KEYS.POLL_VOTES, JSON.stringify(pollVotes));
    localStorage.setItem(
      STORAGE_KEYS.ANNOUNCEMENT_REACTIONS,
      JSON.stringify(announcementReactions)
    );
    localStorage.setItem(
      STORAGE_KEYS.NOTIFICATIONS,
      JSON.stringify(notifications)
    );
    localStorage.setItem(
      STORAGE_KEYS.NOTIFICATION_READS,
      JSON.stringify(notificationReads)
    );
    if (imgbbApiKey) {
      localStorage.setItem(STORAGE_KEYS.IMGBB_KEY, imgbbApiKey);
    }
    if (brevoApiKey) {
      localStorage.setItem(STORAGE_KEYS.BREVO_KEY, brevoApiKey);
    }
  }, [
    hydrated,
    users,
    currentUserId,
    sessions,
    ratings,
    donations,
    transactions,
    surveyQuestions,
    announcements,
    pollVotes,
    announcementReactions,
    notifications,
    notificationReads,
    imgbbApiKey,
    brevoApiKey,
  ]);

  const setImgbbApiKey = (key: string) => setImgbbApiKeyState(key.trim());
  const setBrevoApiKey = (key: string) => setBrevoApiKeyState(key.trim());

  const currentUser = users.find((u) => u.id === currentUserId) || null;

  const login = (email: string, password?: string) => {
    const normalized = email.trim().toLowerCase();
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      return {
        success: false,
        message: "No account found with this email address.",
      };
    }
    if (
      password !== undefined &&
      found.password &&
      found.password !== password
    ) {
      return {
        success: false,
        message: "Invalid password. Please try again.",
      };
    }
    setCurrentUserId(found.id);
    if (typeof window !== "undefined") {
      localStorage.setItem("sp_auth_authenticated", "true");
    }
    return {
      success: true,
      message: `Signed in as ${found.name}.`,
    };
  };

  const logout = () => {
    setCurrentUserId(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("sp_auth_authenticated");
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, "null");
    }
  };

  const registerMember = (
    name: string,
    email: string,
    password: string,
    playStyle?: string,
    avatarUrl?: string
  ) => {
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return {
        success: false,
        message: "An account with this email already exists.",
      };
    }

    const newUser: User = {
      id: `mem-${Date.now()}`,
      name: name.trim(),
      email: normalized,
      password,
      role: "member",
      tokens: 500,
      avatarColor: AVATAR_GRADIENTS[users.length % AVATAR_GRADIENTS.length],
      avatarUrl: avatarUrl || undefined,
      joinedAt: new Date().toISOString().split("T")[0],
      playStyle: playStyle?.trim() || "All-Court Player",
    };

    const initTx: TokenTransaction = {
      id: `tx-${Date.now()}`,
      memberId: newUser.id,
      memberName: newUser.name,
      amount: 500,
      type: "initial_grant",
      description: "Verified Member Registration Welcome Token (500 TK)",
      date: newUser.joinedAt,
    };

    setUsers((prev) => [...prev, newUser]);
    setTransactions((prev) => [initTx, ...prev]);
    setCurrentUserId(newUser.id);
    if (typeof window !== "undefined") {
      localStorage.setItem("sp_auth_authenticated", "true");
    }

    // Sync to Supabase
    void supabaseUpsert("sp_users", mapUserToDb(newUser));
    void supabaseUpsert("sp_transactions", mapTxToDb(initTx));

    return {
      success: true,
      message:
        "Email verified & account created! 500 TK Shuttle Token has been credited to your wallet.",
    };
  };

  const resetPasswordByEmail = (email: string, newPassword: string) => {
    const normalized = email.trim().toLowerCase();
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      return {
        success: false,
        message: "No account found with this email address.",
      };
    }
    if (!newPassword || newPassword.trim().length < 6) {
      return {
        success: false,
        message: "Password must be at least 6 characters.",
      };
    }

    let updatedUserObj: User | null = null;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== found.id) return u;
        updatedUserObj = {
          ...u,
          password: newPassword.trim(),
        };
        return updatedUserObj;
      })
    );

    if (updatedUserObj) {
      void supabaseUpsert("sp_users", mapUserToDb(updatedUserObj));
    }

    return {
      success: true,
      message: "Password reset successfully. You can now sign in with your new password.",
    };
  };

  const updateUserProfile = (updates: {
    name?: string;
    playStyle?: string;
    password?: string;
    avatarUrl?: string | null;
  }) => {
    if (!currentUser) {
      return { success: false, message: "You must be signed in." };
    }

    const nextName =
      currentUser.role === "admin"
        ? "Admin"
        : updates.name?.trim() || currentUser.name;

    const hasAvatarUpdate = "avatarUrl" in updates;
    const nextAvatarUrl = hasAvatarUpdate
      ? updates.avatarUrl || undefined
      : currentUser.avatarUrl;

    let updatedUserObj: User | null = null;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        updatedUserObj = {
          ...u,
          name: nextName,
          playStyle:
            u.role === "admin"
              ? "Club Management"
              : updates.playStyle?.trim() || u.playStyle,
          password:
            updates.password && updates.password.trim().length > 0
              ? updates.password.trim()
              : u.password,
          avatarUrl: nextAvatarUrl,
        };
        return updatedUserObj;
      })
    );

    if (updatedUserObj) {
      void supabaseUpsert("sp_users", mapUserToDb(updatedUserObj));
    }

    if (currentUser.role === "member") {
      setDonations((prev) =>
        prev.map((d) =>
          d.memberId === currentUser.id
            ? {
                ...d,
                memberName: nextName,
                avatarUrl: nextAvatarUrl,
              }
            : d
        )
      );
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.memberId === currentUser.id ? { ...tx, memberName: nextName } : tx
        )
      );
    }

    return {
      success: true,
      message: "Profile saved successfully!",
    };
  };

  const recordAttendanceSession = (
    title: string,
    date: string,
    shuttleCost: number,
    records: AttendanceRecord[]
  ) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can record session attendance.",
      };
    }

    const presentMembers = records.filter((r) => r.status === "present");
    const presentCount = presentMembers.length;

    if (presentCount === 0) {
      return {
        success: false,
        message:
          "At least 1 member must be marked Present to split shuttle cost.",
      };
    }

    const costPerMember = Number((shuttleCost / presentCount).toFixed(2));
    const presentIds = new Set(presentMembers.map((r) => r.memberId));

    const newTransactions: TokenTransaction[] = [];
    const changedUsers: User[] = [];

    const updatedUsers = users.map((user) => {
      if (user.role === "member" && presentIds.has(user.id)) {
        newTransactions.push({
          id: `tx-${Date.now()}-${user.id}`,
          memberId: user.id,
          memberName: user.name,
          amount: -costPerMember,
          type: "shuttle_deduction",
          description: `Shuttle Split (${shuttleCost} TK ÷ ${presentCount}) — ${title}`,
          date,
        });
        const nextU = {
          ...user,
          tokens: Number((user.tokens - costPerMember).toFixed(2)),
        };
        changedUsers.push(nextU);
        return nextU;
      }
      return user;
    });

    const newSession: Session = {
      id: `sess-${Date.now()}`,
      date,
      title: title.trim() || "Regular Session",
      shuttleCost,
      presentCount,
      costPerMember,
      records,
      createdAt: new Date().toISOString(),
    };

    setUsers(updatedUsers);
    setSessions((prev) => [newSession, ...prev]);
    setTransactions((prev) => [...newTransactions, ...prev]);

    // Sync to Supabase
    void supabaseUpsert("sp_sessions", mapSessionToDb(newSession));
    if (changedUsers.length > 0) {
      void supabaseUpsert("sp_users", changedUsers.map(mapUserToDb));
    }
    if (newTransactions.length > 0) {
      void supabaseUpsert("sp_transactions", newTransactions.map(mapTxToDb));
    }

    return {
      success: true,
      message: `Session saved! ${costPerMember} TK (${shuttleCost} TK ÷ ${presentCount} present) deducted from each present member.`,
    };
  };

  const updateAttendanceSession = (
    sessionId: string,
    newShuttleCost: number,
    newRecords: AttendanceRecord[]
  ) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can edit attendance.",
      };
    }

    const oldSession = sessions.find((s) => s.id === sessionId);
    if (!oldSession) {
      return { success: false, message: "Session not found." };
    }

    const newPresent = newRecords.filter((r) => r.status === "present");
    const newPresentCount = newPresent.length;

    if (newPresentCount === 0) {
      return {
        success: false,
        message: "At least 1 member must remain Present in a session.",
      };
    }

    const oldCostPerMember = oldSession.costPerMember;
    const newCostPerMember = Number(
      (newShuttleCost / newPresentCount).toFixed(2)
    );

    const oldPresentIds = new Set(
      oldSession.records
        .filter((r) => r.status === "present")
        .map((r) => r.memberId)
    );
    const newPresentIds = new Set(newPresent.map((r) => r.memberId));

    const adjustmentTransactions: TokenTransaction[] = [];
    const changedUsers: User[] = [];

    const updatedUsers = users.map((user) => {
      if (user.role !== "member") return user;

      const wasPresent = oldPresentIds.has(user.id);
      const isNowPresent = newPresentIds.has(user.id);

      const oldDeduction = wasPresent ? oldCostPerMember : 0;
      const newDeduction = isNowPresent ? newCostPerMember : 0;

      const delta = Number((oldDeduction - newDeduction).toFixed(2));

      if (delta !== 0) {
        adjustmentTransactions.push({
          id: `tx-adj-${Date.now()}-${user.id}`,
          memberId: user.id,
          memberName: user.name,
          amount: delta,
          type: "shuttle_deduction",
          description: `Attendance Updated (${oldSession.date}): ${
            delta > 0 ? `Refunded +${delta} TK` : `Adjusted ${delta} TK`
          } (New split: ${newCostPerMember} TK)`,
          date: oldSession.date,
        });
      }

      const nextU = {
        ...user,
        tokens: Number((user.tokens + delta).toFixed(2)),
      };
      if (delta !== 0) changedUsers.push(nextU);
      return nextU;
    });

    const updatedSession: Session = {
      ...oldSession,
      shuttleCost: newShuttleCost,
      presentCount: newPresentCount,
      costPerMember: newCostPerMember,
      records: newRecords,
    };

    setUsers(updatedUsers);
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? updatedSession : s))
    );
    if (adjustmentTransactions.length > 0) {
      setTransactions((prev) => [...adjustmentTransactions, ...prev]);
    }

    // Sync to Supabase
    void supabaseUpsert("sp_sessions", mapSessionToDb(updatedSession));
    if (changedUsers.length > 0) {
      void supabaseUpsert("sp_users", changedUsers.map(mapUserToDb));
    }
    if (adjustmentTransactions.length > 0) {
      void supabaseUpsert(
        "sp_transactions",
        adjustmentTransactions.map(mapTxToDb)
      );
    }

    return {
      success: true,
      message: `Attendance updated for ${oldSession.date}! Split recounted: ${newShuttleCost} TK ÷ ${newPresentCount} present = ${newCostPerMember} TK/member.`,
    };
  };

  const toggleSingleAttendanceBox = (sessionId: string, memberId: string) => {
    const targetSession = sessions.find((s) => s.id === sessionId);
    if (!targetSession) {
      return { success: false, message: "Session not found." };
    }

    const exists = targetSession.records.some((r) => r.memberId === memberId);
    let updatedRecords: AttendanceRecord[];

    if (exists) {
      updatedRecords = targetSession.records.map((r) =>
        r.memberId === memberId
          ? {
              ...r,
              status: r.status === "present" ? "absent" : "present",
            }
          : r
      );
    } else {
      updatedRecords = [
        ...targetSession.records,
        { memberId, status: "present" },
      ];
    }

    return updateAttendanceSession(
      sessionId,
      targetSession.shuttleCost,
      updatedRecords
    );
  };

  const submitWeeklyRating = (
    weekKey: string,
    targetMemberId: string,
    scores: SurveyScores,
    comment?: string,
    questionScores?: Record<string, number>
  ) => {
    if (!currentUser) {
      return {
        success: false,
        message: "You must be signed in as a member to rate fellow players.",
      };
    }
    if (currentUser.role === "admin") {
      return {
        success: false,
        message:
          "Admin is for club management only. Only playing members submit peer ratings.",
      };
    }
    if (currentUser.id === targetMemberId) {
      return {
        success: false,
        message: "You cannot rate yourself.",
      };
    }

    const alreadyExists = ratings.some(
      (r) =>
        r.weekKey === weekKey &&
        r.raterId === currentUser.id &&
        r.targetMemberId === targetMemberId
    );

    if (alreadyExists) {
      return {
        success: false,
        message:
          "This weekly rating has already been submitted and is permanently locked (cannot be updated).",
      };
    }

    const parts = weekKey.split("-W");
    const monthKey = parts[0] || "2026-11";
    const weeksInMonth = getWeeksForMonth(monthKey);
    const weekMeta =
      weeksInMonth.find((w) => w.key === weekKey) || weeksInMonth[0];

    let overallScore = 0;
    if (questionScores && Object.keys(questionScores).length > 0) {
      const vals = Object.values(questionScores);
      overallScore = Number(
        (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)
      );
    } else {
      overallScore = Number(
        (
          (scores.gameplay +
            scores.stamina +
            scores.tactics +
            scores.sportsmanship) /
          4
        ).toFixed(2)
      );
    }

    const newRating: WeeklyRating = {
      id: `rate-${Date.now()}`,
      weekKey,
      weekLabel: weekMeta.fullLabel,
      monthKey,
      raterId: currentUser.id,
      targetMemberId,
      questionScores,
      scores,
      overallScore,
      comment: comment?.trim(),
      createdAt: new Date().toISOString(),
    };

    setRatings((prev) => [newRating, ...prev]);
    void supabaseUpsert("sp_ratings", mapRatingToDb(newRating));

    return {
      success: true,
      message:
        "25-Question Weekly Survey permanently saved! Bayesian Average rankings updated.",
    };
  };

  const updateSurveyQuestions = (updatedQuestions: SurveyQuestion[]) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can edit the 25 survey questions.",
      };
    }
    setSurveyQuestions(updatedQuestions);
    void supabaseUpsert("sp_questions", updatedQuestions);
    return {
      success: true,
      message: "All 25 Club Authority survey questions have been saved!",
    };
  };

  const addManualDonation = (
    memberId: string,
    amount: number,
    purpose: string,
    note?: string,
    date?: string
  ) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can record donations.",
      };
    }

    const member = users.find((u) => u.id === memberId && u.role === "member");
    if (!member) {
      return {
        success: false,
        message: "Selected member not found.",
      };
    }

    const newDonation: Donation = {
      id: `don-${Date.now()}`,
      memberId: member.id,
      memberName: member.name,
      memberEmail: member.email,
      avatarColor: member.avatarColor,
      avatarUrl: member.avatarUrl,
      amount: Number(amount),
      purpose: purpose.trim() || "Club Development & Shuttle Fund",
      note: note?.trim(),
      date: date || new Date().toISOString().split("T")[0],
      addedByAdmin: "Admin",
    };

    setDonations((prev) => [newDonation, ...prev]);
    void supabaseUpsert("sp_donations", mapDonationToDb(newDonation));

    return {
      success: true,
      message: `Donation of ${amount} TK by ${member.name} has been recorded!`,
    };
  };

  const updateManualDonation = (
    donationId: string,
    memberId: string,
    amount: number,
    purpose: string,
    note?: string,
    date?: string
  ) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can update donations.",
      };
    }

    const member = users.find((u) => u.id === memberId && u.role === "member");
    if (!member) {
      return {
        success: false,
        message: "Selected member not found.",
      };
    }

    let updatedDonObj: Donation | null = null;

    setDonations((prev) =>
      prev.map((d) => {
        if (d.id !== donationId) return d;
        updatedDonObj = {
          ...d,
          memberId: member.id,
          memberName: member.name,
          memberEmail: member.email,
          avatarColor: member.avatarColor,
          avatarUrl: member.avatarUrl,
          amount: Number(amount),
          purpose: purpose.trim() || "Club Development & Shuttle Fund",
          note: note?.trim(),
          date: date || d.date,
        };
        return updatedDonObj;
      })
    );

    if (updatedDonObj) {
      void supabaseUpsert("sp_donations", mapDonationToDb(updatedDonObj));
    }

    return {
      success: true,
      message: `Updated donation record for ${member.name} (${amount} TK).`,
    };
  };

  const deleteManualDonation = (donationId: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can remove donations.",
      };
    }
    setDonations((prev) => prev.filter((d) => d.id !== donationId));
    void supabaseDeleteById("sp_donations", donationId);
    return {
      success: true,
      message: "Donation entry removed.",
    };
  };

  const customizeMemberTokens = (
    memberId: string,
    params: {
      mode: "add" | "deduct" | "set";
      amount: number;
      reason?: string;
    }
  ) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can customize member balances.",
      };
    }

    const member = users.find((u) => u.id === memberId && u.role === "member");
    if (!member) {
      return { success: false, message: "Member not found." };
    }

    const parsedAmount = Number(params.amount);
    if (!Number.isFinite(parsedAmount)) {
      return { success: false, message: "Please enter a valid BDT amount." };
    }

    if (
      (params.mode === "add" || params.mode === "deduct") &&
      parsedAmount <= 0
    ) {
      return {
        success: false,
        message: "Amount must be greater than 0 TK.",
      };
    }

    const previousTokens = Number(member.tokens.toFixed(2));
    let nextTokens = previousTokens;
    if (params.mode === "add") {
      nextTokens = Number((previousTokens + parsedAmount).toFixed(2));
    } else if (params.mode === "deduct") {
      nextTokens = Number((previousTokens - parsedAmount).toFixed(2));
    } else {
      nextTokens = Number(parsedAmount.toFixed(2));
    }

    const delta = Number((nextTokens - previousTokens).toFixed(2));
    if (delta === 0) {
      return {
        success: false,
        message: `${member.name}'s balance is already ${previousTokens.toFixed(2)} TK.`,
      };
    }

    const nextU: User = {
      ...member,
      tokens: nextTokens,
    };

    const txType: TokenTransaction["type"] =
      params.mode === "set"
        ? "admin_adjustment"
        : delta > 0
        ? "admin_topup"
        : "admin_deduction";

    const cleanReason = params.reason?.trim();
    const signedDelta =
      delta > 0 ? `+${delta.toFixed(2)}` : `${delta.toFixed(2)}`;
    const defaultDescription =
      params.mode === "set"
        ? `Admin Customized Balance (${previousTokens.toFixed(2)} → ${nextTokens.toFixed(2)} TK)`
        : delta > 0
        ? `Admin Added ${signedDelta} TK`
        : `Admin Deducted ${signedDelta} TK`;

    const tx: TokenTransaction = {
      id: `tx-bal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      memberId: member.id,
      memberName: member.name,
      amount: delta,
      type: txType,
      description: cleanReason
        ? `${cleanReason} (${signedDelta} TK)`
        : defaultDescription,
      date: new Date().toISOString().split("T")[0],
    };

    const balanceNotif: ClubNotification = {
      id: `notif-bal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipientId: member.id,
      type: "balance",
      title: `Wallet Balance Updated (${signedDelta} TK)`,
      message: `${
        cleanReason ? `${cleanReason} • ` : ""
      }Your balance changed from ${previousTokens.toFixed(2)} TK to ${nextTokens.toFixed(2)} TK.`,
      link: "/",
      createdAt: new Date().toISOString(),
    };

    setUsers((prev) => prev.map((u) => (u.id === memberId ? nextU : u)));
    setTransactions((prev) => [tx, ...prev]);
    setNotifications((prev) => [balanceNotif, ...prev]);

    void supabaseUpsert("sp_users", mapUserToDb(nextU));
    void supabaseUpsert("sp_transactions", mapTxToDb(tx));
    void supabaseUpsert("sp_notifications", mapNotificationToDb(balanceNotif));

    return {
      success: true,
      message: `Updated ${member.name}'s wallet: ${previousTokens.toFixed(2)} TK → ${nextTokens.toFixed(2)} TK (${signedDelta} TK).`,
    };
  };

  const topUpMemberTokens = (
    memberId: string,
    amount: number,
    reason?: string
  ) => {
    if (amount < 0) {
      return customizeMemberTokens(memberId, {
        mode: "deduct",
        amount: Math.abs(amount),
        reason,
      });
    }
    return customizeMemberTokens(memberId, {
      mode: "add",
      amount,
      reason,
    });
  };

  const removeMember = (memberId: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can remove users.",
      };
    }

    const member = users.find((u) => u.id === memberId);
    if (!member) {
      return { success: false, message: "User not found." };
    }
    if (member.role === "admin") {
      return {
        success: false,
        message: "Admin account cannot be removed.",
      };
    }

    setUsers((prev) => prev.filter((u) => u.id !== memberId));
    void supabaseDeleteById("sp_users", memberId);

    return {
      success: true,
      message: `${member.name} (${member.email}) has been permanently removed from ShuttlePulse.`,
    };
  };

  const createAnnouncement = async (input: {
    type: AnnouncementType;
    title: string;
    body: string;
    options?: string[];
    allowMultiple?: boolean;
    isPinned?: boolean;
    closesAt?: string;
  }) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can create notices or polls.",
      };
    }

    const cleanTitle = input.title.trim();
    const cleanBody = input.body.trim();

    if (!cleanTitle) {
      return {
        success: false,
        message: "Please enter a title.",
      };
    }

    let pollOptions: PollOption[] = [];
    if (input.type === "poll") {
      const cleaned = (input.options || [])
        .map((o) => o.trim())
        .filter((o) => o.length > 0);
      if (cleaned.length < 2) {
        return {
          success: false,
          message: "A poll must have at least 2 options.",
        };
      }
      pollOptions = cleaned.map((text, idx) => ({
        id: `opt-${idx + 1}-${Date.now().toString(36)}`,
        text,
      }));
    }

    const nowIso = new Date().toISOString();
    const annId = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newAnnouncement: Announcement = {
      id: annId,
      type: input.type,
      title: cleanTitle,
      body: cleanBody,
      options: pollOptions,
      allowMultiple: input.type === "poll" ? Boolean(input.allowMultiple) : false,
      isPinned: Boolean(input.isPinned),
      isClosed: false,
      closesAt: input.closesAt?.trim() || undefined,
      createdBy: currentUser.name || "Admin",
      createdAt: nowIso,
    };

    const notifId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newNotification: ClubNotification = {
      id: notifId,
      recipientId: "all",
      type: input.type,
      title:
        input.type === "poll"
          ? `New Poll: ${cleanTitle}`
          : `New Notice: ${cleanTitle}`,
      message:
        cleanBody ||
        (input.type === "poll"
          ? `Vote now across ${pollOptions.length} options.`
          : "Tap to read the full club announcement."),
      link: `/announcements?id=${annId}`,
      announcementId: annId,
      createdAt: nowIso,
    };

    const adminRead: NotificationRead = {
      id: `${notifId}__${currentUser.id}`,
      notificationId: notifId,
      userId: currentUser.id,
      readAt: nowIso,
    };

    setAnnouncements((prev) =>
      [newAnnouncement, ...prev].sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      })
    );
    setNotifications((prev) => [newNotification, ...prev]);
    setNotificationReads((prev) => [adminRead, ...prev]);

    await Promise.all([
      supabaseUpsert("sp_announcements", mapAnnouncementToDb(newAnnouncement)),
      supabaseUpsert("sp_notifications", mapNotificationToDb(newNotification)),
      supabaseUpsert(
        "sp_notification_reads",
        mapNotificationReadToDb(adminRead)
      ),
    ]);

    let emailResult: EmailBroadcastResult | undefined;
    try {
      const res = await fetch("/api/announcements/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          announcementId: newAnnouncement.id,
          type: newAnnouncement.type,
          title: newAnnouncement.title,
          body: newAnnouncement.body,
          options: newAnnouncement.options.map((o) => o.text),
          closesAt: newAnnouncement.closesAt,
          createdBy: newAnnouncement.createdBy,
        }),
      });
      const data = await res.json();
      emailResult = {
        sentCount: Number(data?.sentCount ?? 0),
        failedCount: Number(data?.failedCount ?? 0),
        totalRecipients: Number(data?.totalRecipients ?? 0),
        message:
          data?.message ||
          (res.ok
            ? "Email notifications dispatched."
            : "Announcement posted, but email delivery failed."),
      };
    } catch {
      emailResult = {
        sentCount: 0,
        failedCount: 0,
        totalRecipients: 0,
        message:
          "Announcement posted, but email notification request could not be completed.",
      };
    }

    const baseMsg =
      input.type === "poll"
        ? "Poll published to Announcements & in-app Notifications!"
        : "Notice published to Announcements & in-app Notifications!";

    return {
      success: true,
      message: emailResult ? `${baseMsg} ${emailResult.message}` : baseMsg,
      announcement: newAnnouncement,
      emailResult,
    };
  };

  const toggleAnnouncementPin = (announcementId: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return { success: false, message: "Only Admin can pin announcements." };
    }
    const existing = announcements.find((a) => a.id === announcementId);
    if (!existing) {
      return { success: false, message: "Announcement not found." };
    }
    const updated: Announcement = {
      ...existing,
      isPinned: !existing.isPinned,
    };
    setAnnouncements((prev) =>
      prev
        .map((a) => (a.id === announcementId ? updated : a))
        .sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return b.createdAt.localeCompare(a.createdAt);
        })
    );
    void supabaseUpsert("sp_announcements", mapAnnouncementToDb(updated));
    return {
      success: true,
      message: updated.isPinned ? "Pinned to top." : "Unpinned.",
    };
  };

  const togglePollClosed = (announcementId: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return { success: false, message: "Only Admin can close or reopen polls." };
    }
    const existing = announcements.find((a) => a.id === announcementId);
    if (!existing) {
      return { success: false, message: "Poll not found." };
    }
    const updated: Announcement = {
      ...existing,
      isClosed: !existing.isClosed,
    };
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === announcementId ? updated : a))
    );
    void supabaseUpsert("sp_announcements", mapAnnouncementToDb(updated));
    return {
      success: true,
      message: updated.isClosed ? "Poll closed." : "Poll reopened for voting.",
    };
  };

  const deleteAnnouncement = (announcementId: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      return {
        success: false,
        message: "Only Admin can delete announcements.",
      };
    }
    setAnnouncements((prev) => prev.filter((a) => a.id !== announcementId));
    setPollVotes((prev) =>
      prev.filter((v) => v.announcementId !== announcementId)
    );
    setAnnouncementReactions((prev) =>
      prev.filter((rx) => rx.announcementId !== announcementId)
    );
    setNotifications((prev) =>
      prev.filter((n) => n.announcementId !== announcementId)
    );
    void supabaseDeleteById("sp_announcements", announcementId);
    return {
      success: true,
      message: "Announcement removed.",
    };
  };

  const castPollVote = (announcementId: string, optionIds: string[]) => {
    if (!currentUser) {
      return { success: false, message: "Please sign in to vote." };
    }
    const poll = announcements.find(
      (a) => a.id === announcementId && a.type === "poll"
    );
    if (!poll) {
      return { success: false, message: "Poll not found." };
    }
    const isExpired =
      Boolean(poll.closesAt) &&
      new Date(poll.closesAt as string).getTime() < Date.now();
    if (poll.isClosed || isExpired) {
      return { success: false, message: "This poll is closed for voting." };
    }

    const validIds = new Set(poll.options.map((o) => o.id));
    const uniqueChosen = Array.from(
      new Set(optionIds.filter((id) => validIds.has(id)))
    );
    if (uniqueChosen.length === 0) {
      return { success: false, message: "Select at least one option to vote." };
    }
    const finalOptionIds = poll.allowMultiple
      ? uniqueChosen
      : [uniqueChosen[0]];

    const vote: PollVote = {
      id: `vote-${announcementId}-${currentUser.id}`,
      announcementId,
      memberId: currentUser.id,
      memberName: currentUser.name,
      optionIds: finalOptionIds,
      createdAt: new Date().toISOString(),
    };

    setPollVotes((prev) => {
      const withoutPrev = prev.filter(
        (v) =>
          !(v.announcementId === announcementId && v.memberId === currentUser.id)
      );
      return [vote, ...withoutPrev];
    });

    void supabaseUpsert("sp_poll_votes", mapPollVoteToDb(vote));

    return {
      success: true,
      message: "Your vote has been recorded!",
    };
  };

  const toggleAnnouncementReaction = (
    announcementId: string,
    reaction: ReactionType
  ) => {
    if (!currentUser) {
      return { success: false, message: "Please sign in to react." };
    }

    const reactionId = `react-${announcementId}-${currentUser.id}`;
    const existing = announcementReactions.find(
      (rx) =>
        rx.announcementId === announcementId && rx.userId === currentUser.id
    );

    // Clicking the same reaction toggles it off (just like Facebook)
    if (existing && existing.reaction === reaction) {
      setAnnouncementReactions((prev) =>
        prev.filter((rx) => rx.id !== existing.id)
      );
      void supabaseDeleteById("sp_announcement_reactions", existing.id);
      return { success: true, message: "Reaction removed." };
    }

    const nextReaction: AnnouncementReaction = {
      id: reactionId,
      announcementId,
      userId: currentUser.id,
      userName: currentUser.name,
      reaction,
      createdAt: new Date().toISOString(),
    };

    setAnnouncementReactions((prev) => {
      const withoutPrev = prev.filter(
        (rx) =>
          !(
            rx.announcementId === announcementId &&
            rx.userId === currentUser.id
          )
      );
      return [nextReaction, ...withoutPrev];
    });

    void supabaseUpsert(
      "sp_announcement_reactions",
      mapReactionToDb(nextReaction)
    );

    return { success: true, message: "Reaction updated." };
  };

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications
      .filter(
        (n) => n.recipientId === "all" || n.recipientId === currentUser.id
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [notifications, currentUser]);

  const readNotificationIdSet = useMemo(() => {
    if (!currentUser) return new Set<string>();
    return new Set(
      notificationReads
        .filter((r) => r.userId === currentUser.id)
        .map((r) => r.notificationId)
    );
  }, [notificationReads, currentUser]);

  const isNotificationRead = useCallback(
    (notificationId: string) => readNotificationIdSet.has(notificationId),
    [readNotificationIdSet]
  );

  const unreadNotificationCount = useMemo(() => {
    if (!currentUser) return 0;
    return userNotifications.filter((n) => !readNotificationIdSet.has(n.id))
      .length;
  }, [userNotifications, readNotificationIdSet, currentUser]);

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      if (!currentUser) return;
      if (readNotificationIdSet.has(notificationId)) return;
      const readRecord: NotificationRead = {
        id: `${notificationId}__${currentUser.id}`,
        notificationId,
        userId: currentUser.id,
        readAt: new Date().toISOString(),
      };
      setNotificationReads((prev) => [readRecord, ...prev]);
      void supabaseUpsert(
        "sp_notification_reads",
        mapNotificationReadToDb(readRecord)
      );
    },
    [currentUser, readNotificationIdSet]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    const unread = userNotifications.filter(
      (n) => !readNotificationIdSet.has(n.id)
    );
    if (unread.length === 0) return;
    const nowIso = new Date().toISOString();
    const newRecords: NotificationRead[] = unread.map((n) => ({
      id: `${n.id}__${currentUser.id}`,
      notificationId: n.id,
      userId: currentUser.id,
      readAt: nowIso,
    }));
    setNotificationReads((prev) => [...newRecords, ...prev]);
    void supabaseUpsert(
      "sp_notification_reads",
      newRecords.map(mapNotificationReadToDb)
    );
  }, [currentUser, userNotifications, readNotificationIdSet]);

  return (
    <ClubContext.Provider
      value={{
        currentUser,
        hydrated,
        users,
        sessions,
        ratings,
        donations,
        transactions,
        surveyQuestions,
        announcements,
        pollVotes,
        announcementReactions,
        notifications,
        notificationReads,
        userNotifications,
        unreadNotificationCount,
        isNotificationRead,
        imgbbApiKey,
        setImgbbApiKey,
        brevoApiKey,
        setBrevoApiKey,
        supabaseConnected,
        refreshFromCloud,
        login,
        logout,
        registerMember,
        resetPasswordByEmail,
        updateUserProfile,
        recordAttendanceSession,
        updateAttendanceSession,
        toggleSingleAttendanceBox,
        submitWeeklyRating,
        updateSurveyQuestions,
        addManualDonation,
        updateManualDonation,
        deleteManualDonation,
        topUpMemberTokens,
        customizeMemberTokens,
        removeMember,
        createAnnouncement,
        toggleAnnouncementPin,
        togglePollClosed,
        deleteAnnouncement,
        castPollVote,
        toggleAnnouncementReaction,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </ClubContext.Provider>
  );
}

export function useClub() {
  const context = useContext(ClubContext);
  if (!context) {
    throw new Error("useClub must be used within a ClubProvider");
  }
  return context;
}
