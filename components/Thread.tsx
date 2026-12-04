import type { Message } from "@/lib/types";
import { sendMessage } from "@/app/dashboard/actions";

export default function Thread({
  messages,
  me,
  bookingId,
  proposalId,
  disabled,
}: {
  messages: Message[];
  me: string;
  bookingId?: string;
  proposalId?: string;
  disabled?: boolean;
}) {
  return (
    <section id="messages" className="card mt-6 scroll-mt-24 p-6">
      <h2 className="text-xl font-bold">Messages</h2>
      <p className="text-xs text-muted">Phone numbers and email addresses are hidden automatically. Keep all arrangements on MFX so your booking stays protected.</p>
      <div className="mt-5 space-y-3">
        {messages.length ? (
          messages.map((m) => {
            const mine = m.sender_id === me;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "bg-ink text-paper" : "bg-paper ring-1 ring-line"}`}>
                  <p className="whitespace-pre-line">{m.body}</p>
                  <p className={`mt-1 text-[10px] ${mine ? "text-paper/50" : "text-muted"}`}>
                    {new Date(m.created_at).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-muted">No messages yet.</p>
        )}
      </div>
      {!disabled && (
        <form action={sendMessage} className="mt-5 flex gap-2">
          {bookingId && <input type="hidden" name="booking_id" value={bookingId} />}
          {proposalId && <input type="hidden" name="proposal_id" value={proposalId} />}
          <textarea name="body" rows={2} required className="input" placeholder="Write a message…" />
          <button className="btn-dark self-end">Send</button>
        </form>
      )}
    </section>
  );
}
