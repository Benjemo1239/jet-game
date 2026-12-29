
// JET GAME – Main Script

document.addEventListener("DOMContentLoaded", () => {

  // System status
  const status = document.querySelector(".status");

  if (status) {
    status.addEventListener("click", () => {
      status.classList.toggle("system-active");
    });
  }

  // Smooth navigation
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", event => {
      const targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") return;

      const target = document.querySelector(targetId);

      if (target) {
        event.preventDefault();

        target.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    });
  });

  // Feature card animation
  const cards = document.querySelectorAll(".feature-card");

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  }, {
    threshold: 0.15
  });

  cards.forEach(card => observer.observe(card));

  console.log("JET GAME SYSTEM ONLINE");
});
