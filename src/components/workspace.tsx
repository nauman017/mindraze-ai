"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { authRequest, demoEnabled, identityFrom, nativeBackend, studyRequest, type Identity, type Session } from "@/lib/services";
import { emptyWorkspace, initialCourses, plans, type Attempt, type Course, type Plan, type Profile, type StudyNote, type StudySet, type Workspace } from "@/lib/study";

const demoUser: Identity = { id: "demo", name: "Student", email: "", demo: true, admin: false };
const authKey = "mindraze.session.v1";
const demoKey = "mindraze.demo";

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T ?? fallback; }
  catch { return fallback; }
}

function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function keepSession(session: Session) {
  if (identityFrom(session.user).admin) localStorage.removeItem(authKey);
  else write(authKey, { refresh: session.refresh_token });
}

type Store = {
  ready: boolean;
  syncing: boolean;
  user: Identity | null;
  token: string;
  sessionNotice: string;
  workspace: Workspace;
  update: (change: (previous: Workspace) => Workspace) => void;
  catalog: Course[];
  saveCatalog: (courses: Course[]) => void;
  planOptions: Plan[];
  savePlans: (values: Plan[]) => void;
  openDemo: () => void;
  acceptSession: (session: Session) => void;
  signOut: () => Promise<void>;
  theme: string;
  setTheme: (theme: "system" | "light" | "dark") => void;
  storageError: boolean;
  today: string;
};

const StoreContext = createContext<Store | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<Identity | null>(null);
  const [sessionNotice, setSessionNotice] = useState("");
  const [workspace, setWorkspace] = useState(() => emptyWorkspace());
  const [catalog, setCatalog] = useState(initialCourses);
  const [planOptions, setPlanOptions] = useState(plans);
  const [theme, setThemeState] = useState("system");
  const [storageError, setStorageError] = useState(false);
  const [today, setToday] = useState("");
  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date().toISOString()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const identityEpoch = useRef(0);
  const [epoch, setEpoch] = useState(0);

  function loadIdentity(identity: Identity, currentSession: Session | null) {
    const version = ++identityEpoch.current;
    setEpoch(version);
    const defaults = emptyWorkspace(identity.name, new Date().toISOString());
    if (identity.grade) defaults.profile.grade = identity.grade;
    const stored = read("mindraze.workspace." + identity.id, defaults);
    const restored = {
      ...stored,
      ...(nativeBackend && currentSession ? { enrollments: [], completed: {}, attempts: [] } : {}),
      courseStartingPoints: { ...stored.courseStartingPoints, ...identity.courseStartingPoints },
      messages: {},
      tutorChats: stored.profile.retainTutor ? (stored.tutorChats ?? []).slice(0, 3) : [],
    };
    setWorkspace(restored);
    const demoCatalog = identity.demo ? read("mindraze.demo.catalog", [] as Course[]) : [];
    setCatalog([
      ...initialCourses.map((course) => {
        const saved = demoCatalog.find((item) => item.id === course.id);
        return saved ? { ...saved, chapters: course.chapters, textbook: course.textbook, status: course.status === "archived" ? course.status : saved.status } : course;
      }),
      ...demoCatalog.filter((course) => !initialCourses.some((builtIn) => builtIn.id === course.id)),
    ]);
    const demoPlans = identity.demo ? read("mindraze.demo.plans", [] as Plan[]) : [];
    setPlanOptions(plans.map((plan) => {
      const saved = demoPlans.find((item) => item.id === plan.id && item.monthlyPrice === plan.monthlyPrice);
      return saved ? { ...plan, title: saved.title, tutor: saved.tutor, uploads: saved.uploads, generation: saved.generation } : plan;
    }));
    setSession(currentSession);
    setUser(identity);
    setSyncing(nativeBackend && !!currentSession);
    if (nativeBackend && currentSession) {
      const token = currentSession.access_token;
      void studyRequest<{ courses: Course[] }>("courses/catalog", {}, token).then(({ courses }) => {
        if (identityEpoch.current === version) setCatalog(courses);
      }).catch(() => {
        if (identityEpoch.current === version) setSessionNotice("The course catalog could not sync. Reopen the workspace to retry.");
      });
      void Promise.allSettled([
        studyRequest<{ profile: Profile | null }>("profile/get", {}, token),
        studyRequest<{ attempts: Attempt[] }>("practice/history", {}, token),
        studyRequest<{ notes: StudyNote[]; sets: StudySet[] }>("notes/list", {}, token),
        studyRequest<Pick<Workspace, "enrollments" | "completed">>("courses/progress", {}, token),
      ]).then(([profile, history, library, progress]) => {
        if (identityEpoch.current !== version) return;
        if ([profile, history, library, progress].some((item) => item.status === "rejected")) {
          setSessionNotice("Some study records could not sync. Reopen the workspace to retry.");
        }
        setWorkspace((current) => {
          const attempts = new Map(current.attempts.map((item) => [item.id, item]));
          if (history.status === "fulfilled") for (const item of history.value.attempts) attempts.set(item.id, item);
          const notes = new Map(current.notes.map((item) => [item.id, item]));
          const sets = new Map(current.sets.map((item) => [item.id, item]));
          if (library.status === "fulfilled") {
            for (const item of library.value.notes) if (!notes.has(item.id)) notes.set(item.id, item);
            for (const item of library.value.sets) if (!sets.has(item.id)) sets.set(item.id, item);
          }
          return {
            ...current,
            ...(progress.status === "fulfilled" && current.enrollments === restored.enrollments && current.completed === restored.completed ? progress.value : {}),
            profile: current.profile === restored.profile && profile.status === "fulfilled" && profile.value.profile ? profile.value.profile : current.profile,
            ...(current.profile === restored.profile && profile.status === "fulfilled" && profile.value.profile?.retainTutor === false ? { tutorChats: [] } : {}),
            attempts: [...attempts.values()].sort((a, b) => b.date.localeCompare(a.date)),
            notes: [...notes.values()], sets: [...sets.values()],
          };
        });
        setSyncing(false);
      });
    }
  }

  function acceptSession(currentSession: Session) {
    setReady(true);
    localStorage.removeItem(demoKey);
    keepSession(currentSession);
    setSessionNotice("");
    loadIdentity(identityFrom(currentSession.user), currentSession);
  }

  useEffect(() => {
    let active = true;
    async function restore() {
      await Promise.resolve();
      if (!active) return;
      const restoreEpoch = identityEpoch.current;
      setToday(new Date().toISOString());
      setThemeState(document.documentElement.dataset.theme ?? "system");
      const saved = read<{ refresh: string } | null>(authKey, null);
      if (saved) {
        try {
          const restored = await authRequest<Session>("token?grant_type=refresh_token", "POST", { refresh_token: saved.refresh });
          if (!active || identityEpoch.current !== restoreEpoch) return;
          keepSession(restored);
          loadIdentity(identityFrom(restored.user), restored);
        } catch {
          if (!active || identityEpoch.current !== restoreEpoch) return;
          localStorage.removeItem(authKey);
          setSessionNotice("Your session has expired. Please sign in again.");
        }
      } else if (demoEnabled && read(demoKey, false)) {
        loadIdentity(demoUser, null);
      }
      if (active) setReady(true);
    }
    void restore();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const refreshed = await authRequest<Session>("token?grant_type=refresh_token", "POST", { refresh_token: session.refresh_token });
        if (!active) return;
        keepSession(refreshed);
        setSession(refreshed);
        setUser(identityFrom(refreshed.user));
      } catch {
        if (!active) return;
        localStorage.removeItem(authKey);
        identityEpoch.current++;
        setSession(null);
        setUser(null);
        setWorkspace(emptyWorkspace());
        setSessionNotice("Your session has expired. Please sign in again.");
      }
    }, Math.max(5, session.expires_in - 45) * 1000);
    return () => { active = false; window.clearTimeout(timer); };
  }, [session]);

  useEffect(() => {
    if (ready && user) {
      const cached = nativeBackend && !user.demo ? {
        ...workspace,
        notes: workspace.notes.filter((note) => note.revision === undefined),
        sets: workspace.sets.filter((set) => !workspace.notes.some((note) => note.id === set.noteId && note.revision !== undefined)),
        enrollments: [],
        completed: {},
        attempts: [],
      } : workspace;
      const stored = write("mindraze.workspace." + user.id, cached);
      queueMicrotask(() => setStorageError(!stored));
    }
  }, [ready, user, workspace]);

  function openDemo() {
    if (!demoEnabled) return;
    setReady(true);
    localStorage.removeItem(authKey);
    write(demoKey, true);
    setSessionNotice("");
    loadIdentity(demoUser, null);
  }

  async function signOut() {
    const token = session?.access_token;
    localStorage.removeItem(authKey);
    localStorage.removeItem(demoKey);
    identityEpoch.current++;
    setSession(null);
    setUser(null);
    setSyncing(false);
    setWorkspace(emptyWorkspace());
    if (token) {
      try { await authRequest("logout?scope=local", "POST", undefined, token); }
      catch { setSessionNotice("You signed out on this device. The account service could not confirm the request."); }
    }
  }

  function setTheme(value: "system" | "light" | "dark") {
    document.documentElement.dataset.theme = value;
    try { localStorage.setItem("mindraze.theme", value); } catch {}
    setThemeState(value);
  }

  return <StoreContext.Provider value={{
    ready, syncing, user, token: session?.access_token ?? "", sessionNotice, workspace,
    update: (change) => { if (user && identityEpoch.current === epoch) setWorkspace(change); },
    catalog, planOptions,
    saveCatalog: (values) => { if (user?.demo) { setCatalog(values); write("mindraze.demo.catalog", values); } },
    savePlans: (values) => { if (user?.demo) { setPlanOptions(values); write("mindraze.demo.plans", values); } },
    openDemo, acceptSession, signOut, theme, setTheme, storageError, today,
  }}>{children}</StoreContext.Provider>;
}

export function useWorkspace() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("WorkspaceProvider is required");
  return store;
}
