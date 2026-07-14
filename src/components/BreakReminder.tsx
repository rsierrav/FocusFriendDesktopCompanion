const reminders = [
  "Stand up slowly.",
  "Walk around.",
  "Refill or drink water.",
  "Look away from the screen.",
  "Stretch if comfortable."
];

interface BreakReminderProps {
  visible: boolean;
}

export function BreakReminder({ visible }: BreakReminderProps) {
  if (!visible) {
    return null;
  }

  return (
    <section className="panel break-panel">
      <div className="section-heading">Movement break</div>
      <ul className="checklist">
        {reminders.map((item) => (
          <li key={item}>
            <span aria-hidden="true">✓</span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
