export function TestControls() {
  return (
    <div className="control-test">
      <div className="control-row">
        <label htmlFor="test-name">Name</label>
        <input
          id="test-name"
          name="name"
          type="text"
          placeholder="Enter something"
        />
      </div>

      <div className="control-row">
        <label htmlFor="test-category">Category</label>
        <select id="test-category" name="category">
          <option>Embedded</option>
          <option>Power Electronics</option>
          <option>Audio</option>
          <option>Salvage</option>
        </select>
      </div>

      <div className="control-row">
        <label htmlFor="test-description">
          Description
        </label>
        <textarea
          id="test-description"
          name="description"
          rows={4}
          placeholder="Describe the experiment..."
        />
      </div>

      <div className="button-row">
        <button type="button">
          Save
        </button>

        <button
          type="button"
          className="button-secondary"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
