interface SessionCompleteDialogProps {
  kind: "focus" | "break" | null;
  reminderText: string;
  onStartBreak: () => void;
  onDismiss: () => void;
  onStartFocus: () => void;
}

export function SessionCompleteDialog({
  kind,
  reminderText,
  onStartBreak,
  onDismiss,
  onStartFocus
}: SessionCompleteDialogProps) {
  if (!kind) {
    return null;
  }

  const isFocus = kind === "focus";

  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog" role="alertdialog" aria-modal="true">
        <div className="dialog-kicker">{isFocus ? "Focus complete" : "Break complete"}</div>
        <h2>{isFocus ? reminderText : "Break complete. You may begin another focus session."}</h2>
        <p>
          {isFocus
            ? "Acknowledge this before continuing so the break is hard to miss."
            : "Ease back in when you are ready."}
        </p>
        <div className="dialog-actions">
          {isFocus ? (
            <button className="primary-button large" onClick={onStartBreak} type="button">
              Start Break
            </button>
          ) : (
            <button className="primary-button large" onClick={onStartFocus} type="button">
              Start Focus
            </button>
          )}
          <button className="secondary-button large" onClick={onDismiss} type="button">
            Dismiss Alarm
          </button>
        </div>
      </section>
    </div>
  );
}
