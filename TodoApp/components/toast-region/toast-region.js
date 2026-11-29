class ToastRegion extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <div class="toast-region" id="toast-region" role="status" aria-live="polite"></div>
    `;
  }
}

customElements.define("toast-region", ToastRegion);
