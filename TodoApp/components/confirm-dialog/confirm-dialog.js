class ConfirmDialog extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <dialog class="dialog" id="confirm-dialog" aria-labelledby="confirm-title">
        <form method="dialog">
          <h2 class="dialog__title" id="confirm-title">Delete this task?</h2>
          <p class="dialog__text">&ldquo;<span id="confirm-task-title"></span>&rdquo; will be removed permanently. This cannot be undone.</p>
          <div class="dialog__actions">
            <button class="button" value="cancel" id="confirm-cancel">Keep task</button>
            <button class="button button--danger" value="confirm" id="confirm-delete">Delete permanently</button>
          </div>
        </form>
      </dialog>
    `;
  }
}

customElements.define("confirm-dialog", ConfirmDialog);
