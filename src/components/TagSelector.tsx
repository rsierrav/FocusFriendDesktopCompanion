interface TagSelectorProps {
  disabled: boolean;
  selectedTag: string;
  tags: string[];
  onAddTag: (tag: string) => void;
  onChange: (tag: string) => void;
  onDeleteTag: (tag: string) => void;
}

export function TagSelector({ disabled, selectedTag, tags, onAddTag, onChange, onDeleteTag }: TagSelectorProps) {
  const canDeleteSelectedTag = !disabled && selectedTag.length > 0 && tags.includes(selectedTag);

  const confirmDeleteSelectedTag = () => {
    if (!canDeleteSelectedTag) {
      return;
    }

    const confirmed = window.confirm(
      `Remove the tag "${selectedTag}" from the selectable tag list? Existing session history will keep this tag.`
    );

    if (confirmed) {
      onDeleteTag(selectedTag);
    }
  };

  return (
    <section className="panel tag-panel">
      <div className="section-heading">Session tag</div>
      <div className="tag-select-row">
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
        <button
          aria-label={selectedTag ? `Delete tag ${selectedTag}` : "Delete selected tag"}
          className="secondary-button danger-button"
          disabled={!canDeleteSelectedTag}
          onClick={confirmDeleteSelectedTag}
          title={selectedTag ? `Delete tag ${selectedTag}` : "Select a tag to delete"}
          type="button"
        >
          Delete
        </button>
      </div>
      <p className="tag-help">Deleting removes a tag from this list only; past sessions keep their saved tag.</p>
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
