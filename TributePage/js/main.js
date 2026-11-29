function highlightActiveNavLink() {
  const links = document.querySelectorAll(".site-nav__list a");
  if (!links.length || !("IntersectionObserver" in window)) return;

  const linkBySectionId = {};
  links.forEach((link) => {
    linkBySectionId[link.getAttribute("href").slice(1)] = link;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.removeAttribute("aria-current"));
        const active = linkBySectionId[entry.target.id];
        if (active) active.setAttribute("aria-current", "true");
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );

  Object.keys(linkBySectionId).forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

highlightActiveNavLink();
