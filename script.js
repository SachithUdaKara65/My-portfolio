document.body.classList.add("js");
document.getElementById("year").textContent = new Date().getFullYear();

const goatCounterSite = "https://sachithudakara.goatcounter.com";
const profileVisitCounter = document.getElementById("profile-visit-counter");
const profileVisitCount = document.getElementById("profile-visit-count");

if (goatCounterSite) {
  const counterSiteUrl = goatCounterSite.replace(/\/+$/, "");
  const counterScript = document.createElement("script");
  counterScript.async = true;
  counterScript.src = "https://gc.zgo.at/count.js";
  counterScript.dataset.goatcounter = `${counterSiteUrl}/count`;
  profileVisitCounter.hidden = false;

  counterScript.addEventListener("load", async () => {
    try {
      const response = await fetch(`${counterSiteUrl}/counter/TOTAL.json`);
      if (!response.ok) throw new Error(`Counter request failed with status ${response.status}`);

      const { count } = await response.json();
      if (typeof count !== "string") throw new Error("Counter response did not contain a formatted count");
      profileVisitCount.textContent = count;
    } catch (error) {
      console.error("Could not load the profile visit count.", error);
      profileVisitCount.textContent = "Unavailable";
    }
  });

  counterScript.addEventListener("error", () => {
    console.error("Could not load the GoatCounter tracking script.");
    profileVisitCount.textContent = "Unavailable";
  });

  document.head.append(counterScript);
}

const siteHeader = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const siteMenu = document.getElementById("site-menu");

const closeMenu = () => {
  siteHeader.classList.remove("menu-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation menu");
};

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  siteHeader.classList.toggle("menu-open", !isOpen);
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
});

siteMenu.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

const assistiveWidget = document.getElementById("assistive-widget");
const assistiveMenu = document.getElementById("assistive-menu");
const assistiveToggle = document.getElementById("assistive-toggle");
const assistiveClose = assistiveMenu.querySelector(".assistive-close");
const assistiveThemeToggle = assistiveMenu.querySelector(".assistive-theme-toggle");
const decreaseTextButton = assistiveMenu.querySelector('[data-assistive-action="text-decrease"]');
const increaseTextButton = assistiveMenu.querySelector('[data-assistive-action="text-increase"]');
const resetTextButton = assistiveMenu.querySelector('[data-assistive-action="text-reset"]');
let textScale = 0;
let pointerDrag = null;
let suppressAssistiveClick = false;

const positionAssistiveMenu = () => {
  const toggleBounds = assistiveToggle.getBoundingClientRect();
  const maxMenuHeight = Math.min(520, window.innerHeight * 0.68);
  const spaceAbove = toggleBounds.top - 16;
  const spaceBelow = window.innerHeight - toggleBounds.bottom - 16;
  const opensBelow = spaceAbove < maxMenuHeight && spaceBelow > spaceAbove;
  const availableSpace = opensBelow ? spaceBelow : spaceAbove;
  const menuWidth = Math.min(320, window.innerWidth - 32);

  assistiveWidget.classList.toggle("menu-opens-right", toggleBounds.right < menuWidth + 16);
  assistiveWidget.classList.toggle("menu-opens-below", opensBelow);
  assistiveMenu.style.maxHeight = `${Math.max(120, Math.min(maxMenuHeight, availableSpace))}px`;
};

const setAssistiveMenuOpen = (isOpen) => {
  assistiveMenu.hidden = !isOpen;
  assistiveToggle.setAttribute("aria-expanded", String(isOpen));
  assistiveToggle.setAttribute("aria-label", isOpen ? "Close assistive menu" : "Open assistive menu");
  if (isOpen) {
    positionAssistiveMenu();
  } else {
    assistiveWidget.classList.remove("menu-opens-right", "menu-opens-below");
  }
};

const updateTextScale = () => {
  document.documentElement.dataset.textScale = String(textScale);
  decreaseTextButton.disabled = textScale <= -2;
  increaseTextButton.disabled = textScale >= 2;
  resetTextButton.disabled = textScale === 0;
  if (!assistiveMenu.hidden) positionAssistiveMenu();
};

updateTextScale();

assistiveToggle.addEventListener("click", () => {
  if (suppressAssistiveClick) {
    suppressAssistiveClick = false;
    return;
  }
  setAssistiveMenuOpen(assistiveMenu.hidden);
});

assistiveClose.addEventListener("click", () => {
  setAssistiveMenuOpen(false);
  assistiveToggle.focus();
});

assistiveThemeToggle.addEventListener("click", () => {
  const isLightTheme = document.body.classList.toggle("theme-light");
  assistiveThemeToggle.setAttribute("aria-checked", String(isLightTheme));
});

assistiveMenu.addEventListener("click", (event) => {
  const action = event.target.closest("[data-assistive-action]");
  if (action) {
    switch (action.dataset.assistiveAction) {
      case "top":
        window.scrollTo({ top: 0, behavior: "smooth" });
        setAssistiveMenuOpen(false);
        break;
      case "text-decrease":
        textScale = Math.max(-2, textScale - 1);
        updateTextScale();
        break;
      case "text-increase":
        textScale = Math.min(2, textScale + 1);
        updateTextScale();
        break;
      case "text-reset":
        textScale = 0;
        updateTextScale();
        break;
      default:
        break;
    }
  }

  if (event.target.closest("a")) setAssistiveMenuOpen(false);
});

document.addEventListener("pointerdown", (event) => {
  if (!assistiveMenu.hidden && !assistiveWidget.contains(event.target)) {
    setAssistiveMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !assistiveMenu.hidden) {
    setAssistiveMenuOpen(false);
    assistiveToggle.focus();
  }
});

assistiveToggle.addEventListener("pointerdown", (event) => {
  if (!assistiveMenu.hidden || (event.pointerType === "mouse" && event.button !== 0)) return;

  const bounds = assistiveWidget.getBoundingClientRect();
  assistiveWidget.style.left = `${bounds.left}px`;
  assistiveWidget.style.top = `${bounds.top}px`;
  assistiveWidget.style.right = "auto";
  assistiveWidget.style.bottom = "auto";
  pointerDrag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    left: bounds.left,
    top: bounds.top,
    moved: false,
  };
  assistiveToggle.setPointerCapture(event.pointerId);
});

assistiveToggle.addEventListener("pointermove", (event) => {
  if (!pointerDrag || pointerDrag.pointerId !== event.pointerId) return;

  const deltaX = event.clientX - pointerDrag.startX;
  const deltaY = event.clientY - pointerDrag.startY;
  if (!pointerDrag.moved && Math.hypot(deltaX, deltaY) < 8) return;
  pointerDrag.moved = true;

  const maxLeft = Math.max(8, window.innerWidth - assistiveToggle.offsetWidth - 8);
  const maxTop = Math.max(8, window.innerHeight - assistiveToggle.offsetHeight - 8);
  const left = Math.max(8, Math.min(maxLeft, pointerDrag.left + deltaX));
  const top = Math.max(8, Math.min(maxTop, pointerDrag.top + deltaY));
  assistiveWidget.style.left = `${left}px`;
  assistiveWidget.style.top = `${top}px`;
});

const finishAssistiveDrag = (event) => {
  if (!pointerDrag || pointerDrag.pointerId !== event.pointerId) return;
  if (pointerDrag.moved) {
    suppressAssistiveClick = true;
    window.setTimeout(() => {
      suppressAssistiveClick = false;
    }, 0);
  }
  pointerDrag = null;
};

assistiveToggle.addEventListener("pointerup", finishAssistiveDrag);
assistiveToggle.addEventListener("pointercancel", finishAssistiveDrag);

window.addEventListener("resize", () => {
  if (assistiveWidget.style.left) {
    const bounds = assistiveToggle.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - bounds.width - 8);
    const maxTop = Math.max(8, window.innerHeight - bounds.height - 8);
    assistiveWidget.style.left = `${Math.max(8, Math.min(maxLeft, bounds.left))}px`;
    assistiveWidget.style.top = `${Math.max(8, Math.min(maxTop, bounds.top))}px`;
  }
  if (!assistiveMenu.hidden) positionAssistiveMenu();
});

const skillsTrack = document.getElementById("skills-track");
const skillsCarousel = document.querySelector(".skills-carousel");
const skillCards = [...skillsTrack.querySelectorAll(".skill-card")];
const skillsCarouselMedia = window.matchMedia("(max-width: 760px)");
const previousSkillButton = document.getElementById("skills-previous");
const nextSkillButton = document.getElementById("skills-next");
let skillsAutoplayTimer = null;
let skillsAutoplayDirection = 1;
const skillsAutoplayEnabled = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let skillsCarouselPointerOver = false;
let skillsCarouselFocusWithin = false;

const updateSkillsCarouselControls = () => {
  const maxScroll = skillsTrack.scrollWidth - skillsTrack.clientWidth;
  previousSkillButton.disabled = skillsTrack.scrollLeft <= 1;
  nextSkillButton.disabled = skillsTrack.scrollLeft >= maxScroll - 1;
};

const scrollSkillCards = (direction) => {
  if (!skillsCarouselMedia.matches) return;

  const firstCard = skillsTrack.querySelector(".skill-card");
  const gap = Number.parseFloat(window.getComputedStyle(skillsTrack).gap) || 0;
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  skillsTrack.scrollBy({
    left: direction * (firstCard.getBoundingClientRect().width + gap),
    behavior,
  });
};

const advanceSkillsCarousel = () => {
  const maxScroll = skillsTrack.scrollWidth - skillsTrack.clientWidth;
  if (maxScroll <= 1) return;

  if (skillsTrack.scrollLeft >= maxScroll - 1) {
    skillsAutoplayDirection = -1;
  } else if (skillsTrack.scrollLeft <= 1) {
    skillsAutoplayDirection = 1;
  }
  scrollSkillCards(skillsAutoplayDirection);
};

const updateSkillsAutoplay = () => {
  if (skillsAutoplayTimer !== null) {
    window.clearInterval(skillsAutoplayTimer);
    skillsAutoplayTimer = null;
  }

  if (skillsCarouselMedia.matches && skillsAutoplayEnabled && !skillsCarouselPointerOver && !skillsCarouselFocusWithin && !document.hidden) {
    skillsAutoplayTimer = window.setInterval(advanceSkillsCarousel, 3000);
  }
};

const updateSkillsCarouselMode = () => {
  if (skillsCarouselMedia.matches) {
    skillsCarousel.setAttribute("aria-roledescription", "carousel");
    skillsTrack.tabIndex = 0;
    skillCards.forEach((card, index) => {
      card.setAttribute("aria-roledescription", "slide");
      card.setAttribute("aria-label", `${index + 1} of ${skillCards.length}: ${card.querySelector("h3").textContent}`);
    });
  } else {
    skillsCarousel.removeAttribute("aria-roledescription");
    skillsTrack.removeAttribute("tabindex");
    skillsTrack.scrollLeft = 0;
    skillCards.forEach((card) => {
      card.removeAttribute("aria-roledescription");
      card.removeAttribute("aria-label");
    });
  }
  updateSkillsCarouselControls();
  updateSkillsAutoplay();
};

previousSkillButton.addEventListener("click", () => {
  skillsAutoplayDirection = -1;
  scrollSkillCards(-1);
});
nextSkillButton.addEventListener("click", () => {
  skillsAutoplayDirection = 1;
  scrollSkillCards(1);
});
skillsCarousel.addEventListener("pointerenter", () => {
  skillsCarouselPointerOver = true;
  updateSkillsAutoplay();
});
skillsCarousel.addEventListener("pointerleave", () => {
  skillsCarouselPointerOver = false;
  updateSkillsAutoplay();
});
skillsCarousel.addEventListener("focusin", () => {
  skillsCarouselFocusWithin = true;
  updateSkillsAutoplay();
});
skillsCarousel.addEventListener("focusout", (event) => {
  if (skillsCarousel.contains(event.relatedTarget)) return;
  skillsCarouselFocusWithin = false;
  updateSkillsAutoplay();
});
document.addEventListener("visibilitychange", () => {
  updateSkillsAutoplay();
});
skillsTrack.addEventListener("scroll", updateSkillsCarouselControls, { passive: true });
skillsTrack.addEventListener("keydown", (event) => {
  if (!skillsCarouselMedia.matches) return;

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    scrollSkillCards(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    scrollSkillCards(1);
  }
});
skillsCarouselMedia.addEventListener("change", updateSkillsCarouselMode);
updateSkillsCarouselMode();

const revealItems = document.querySelectorAll(".reveal");
const revealItem = (item) => item.classList.add("is-visible");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealItem(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach(revealItem);
}
