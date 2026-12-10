"use client";

import { useActionState, useEffect, useRef } from "react";
import { createTask, type TaskFormState } from "@/app/dashboard/actions";
import SubmitButton from "@/components/auth/SubmitButton";

const initial: TaskFormState = { ok: true, message: "" };

/** Text input + button that creates a task through a server action. */
export default function NewTaskForm() {
  const [state, action] = useActionState(createTask, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && state.message) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-4" aria-label="Create a task">
      <div className="flex gap-2">
        <label htmlFor="task-title" className="sr-only">Task title</label>
        <input
          id="task-title"
          name="title"
          required
          maxLength={200}
          placeholder="e.g. Follow up on GST invoices"
          aria-invalid={!state.ok}
          aria-describedby={state.message ? "task-msg" : undefined}
          className="min-w-0 flex-1 rounded-full border-2 border-ink/10 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink"
        />
        <SubmitButton
          pendingLabel="Adding…"
          className="flex shrink-0 items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper hover:bg-ink-2 disabled:opacity-70"
        >
          Add task
        </SubmitButton>
      </div>
      {state.message && (
        <p id="task-msg" role={state.ok ? "status" : "alert"} className={`mt-2 text-sm ${state.ok ? "text-leaf" : "text-saffron-deep"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
