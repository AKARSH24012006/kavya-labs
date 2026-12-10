"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/session";

export type TaskFormState = { ok: boolean; message: string };

const MAX_TITLE = 200;

/** Create a task owned by the signed-in user. */
export async function createTask(_prev: TaskFormState, formData: FormData): Promise<TaskFormState> {
  const user = await requireUser("/dashboard");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { ok: false, message: "Give the task a title." };
  if (title.length > MAX_TITLE) return { ok: false, message: `Keep it under ${MAX_TITLE} characters.` };

  await query("INSERT INTO tasks (user_id, title) VALUES ($1, $2)", [Number(user.id), title]);
  revalidatePath("/dashboard");
  return { ok: true, message: "Task added." };
}

/** Flip a task between open and done. The WHERE on user_id means nobody can touch another user's task. */
export async function toggleTask(formData: FormData) {
  const user = await requireUser("/dashboard");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await query(
    `UPDATE tasks
        SET is_complete = NOT is_complete,
            completed_at = CASE WHEN is_complete THEN NULL ELSE now() END
      WHERE id = $1 AND user_id = $2`,
    [id, Number(user.id)],
  );
  revalidatePath("/dashboard");
}

/** Delete one of the signed-in user's tasks. */
export async function deleteTask(formData: FormData) {
  const user = await requireUser("/dashboard");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await query("DELETE FROM tasks WHERE id = $1 AND user_id = $2", [id, Number(user.id)]);
  revalidatePath("/dashboard");
}
