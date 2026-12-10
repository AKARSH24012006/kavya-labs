import type { Metadata } from "next";
import Link from "next/link";
import AppHeader from "@/components/auth/AppHeader";
import Avatar from "@/components/auth/Avatar";
import { requireUser } from "@/lib/session";
import { query } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import StatCard from "@/components/admin/StatCard";
import NewTaskForm from "@/components/tasks/NewTaskForm";
import { deleteTask, toggleTask } from "./actions";

export const metadata: Metadata = { title: "Dashboard · Kavya Labs" };

type Profile = { created_at: Date; last_login_at: Date | null; logins: number };
type Task = { id: number; title: string; is_complete: boolean; created_at: Date; completed_at: Date | null };
type TaskStats = { total: number; completed: number };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser("/dashboard");
  const { denied } = await searchParams;
  const [profile] = await query<Profile>(
    `SELECT u.created_at, u.last_login_at, (SELECT count(*)::int FROM login_events WHERE user_id = u.id) AS logins
     FROM users u WHERE u.id = $1`,
    [user.id],
  );

  const uid = Number(user.id);
  // Live from the database on every request, so the numbers change the moment a task is added or ticked.
  const [tasks, [stats]] = await Promise.all([
    query<Task>(
      "SELECT id, title, is_complete, created_at, completed_at FROM tasks WHERE user_id = $1 ORDER BY is_complete, created_at DESC",
      [uid],
    ),
    query<TaskStats>(
      "SELECT count(*)::int AS total, count(*) FILTER (WHERE is_complete = true)::int AS completed FROM tasks WHERE user_id = $1",
      [uid],
    ),
  ]);
  const total = stats?.total ?? 0;
  const completed = stats?.completed ?? 0;
  const open = total - completed;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  return (
    <>
      <AppHeader user={user} current="dashboard" />
      <main className="mx-auto max-w-6xl px-5 py-10">
        {denied === "admin" && (
          <p role="alert" className="mb-6 rounded-xl border border-saffron/40 bg-saffron/10 px-4 py-3 text-sm font-medium">
            The admin area is only open to Kavya Labs admins.
          </p>
        )}

        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Namaste, {user.name?.split(" ")[0] ?? "there"} 👋</h1>
        <p className="mt-2 text-muted">Your workspace is ready. Here&apos;s where you are.</p>

        <section aria-label="Task stats" className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4" data-testid="stats">
          <StatCard label="Total tasks" value={total} />
          <StatCard label="Completed" value={completed} />
          <StatCard label="Open" value={open} />
          <StatCard label="Completion" value={pct} hint="% of tasks done" />
        </section>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[1fr_1.4fr]">
          <section aria-labelledby="profile-h" className="min-w-0 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/5">
            <h2 id="profile-h" className="text-sm font-semibold uppercase tracking-wider text-muted">Your profile</h2>
            <div className="mt-4 flex items-center gap-4">
              <Avatar name={user.name} image={user.image} size={56} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-sm text-muted">{user.email}</p>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <Item label="Role" value={user.role === "admin" ? "Admin" : "Member"} />
              <Item label="Sign-ins" value={String(profile?.logins ?? 0)} />
              <Item label="Member since" value={formatDateTime(profile?.created_at, false)} />
              <Item label="Last sign-in" value={formatDateTime(profile?.last_login_at)} />
            </dl>
            {user.role === "admin" && (
              <Link href="/admin" className="mt-6 inline-flex rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink-2">
                Open admin dashboard →
              </Link>
            )}
          </section>

          <section aria-labelledby="tasks-h" className="min-w-0 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="tasks-h" className="text-sm font-semibold uppercase tracking-wider text-muted">TaskFlow · Your tasks</h2>
              <span className="text-sm text-muted" data-testid="progress">{completed}/{total} done</span>
            </div>
            <NewTaskForm />

            {tasks.length === 0 ? (
              <p className="mt-6 rounded-2xl bg-sand/60 px-4 py-6 text-center text-sm text-muted">
                No tasks yet. Add your first one above.
              </p>
            ) : (
              <ul className="mt-5 space-y-2" aria-label="Tasks">
                {tasks.map((t) => (
                  <li key={t.id} data-testid="task" className="flex items-center gap-3 rounded-2xl bg-sand/60 px-4 py-3">
                    <form action={toggleTask}>
                      <input type="hidden" name="id" value={t.id} />
                      <button
                        type="submit"
                        aria-label={t.is_complete ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
                        aria-pressed={t.is_complete}
                        className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold transition ${
                          t.is_complete ? "bg-leaf text-white" : "border-2 border-ink/25 hover:border-leaf"
                        }`}
                      >
                        {t.is_complete ? "✓" : ""}
                      </button>
                    </form>
                    <span className={`min-w-0 flex-1 break-words ${t.is_complete ? "text-muted line-through" : "font-medium"}`}>{t.title}</span>
                    <span className="hidden text-xs text-muted sm:inline">
                      {t.is_complete ? `Done ${formatDateTime(t.completed_at)}` : formatDateTime(t.created_at, false)}
                    </span>
                    <form action={deleteTask}>
                      <input type="hidden" name="id" value={t.id} />
                      <button type="submit" aria-label={`Delete "${t.title}"`} className="rounded-full px-2 text-muted hover:text-saffron-deep">
                        ×
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}
