const DomUtils = (function () {
  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
      element.className = className;
    }
    if (text !== undefined) {
      element.textContent = text;
    }
    return element;
  }

  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      return "unknown time";
    }
    return date.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  return { createElement, formatTimestamp };
})();
