interface TagSelectorProps {
  disabled: boolean;
  selectedTag: string;
  tags: string[];
  onAddTag: (tag: string) => void;
  onChange: (tag: string) => void;
}

export function TagSelector({ disabled, selectedTag, tags, onAddTag, onChange }: TagSelectorProps) {
  return (
    <section className="panel tag-panel">
      <div className="section-heading">Session tag</div>
      <select
        disabled={disabled}
        value={selectedTag}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">No tag</option>
        {tags.map((tag) => (
          <option key={tag} value={tag}>{tag}</option>
        ))}
      </select>
      <form
        className="tag-form"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const input = form.elements.namedItem("tag") as HTMLInputElement;
          onAddTag(input.value);
          input.value = "";
        }}
      >
        <input disabled={disabled} name="tag" placeholder="Add tag, e.g. Studying" />
        <button className="secondary-button" disabled={disabled} type="submit">Add</button>
      </form>
    </section>
  );
}
