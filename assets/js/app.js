/* Accordion + deep links. No dependencies. */

(function () {
  "use strict";

  var triggers = Array.prototype.slice.call(document.querySelectorAll(".project__trigger"));

  function panelOf(trigger) {
    return document.getElementById(trigger.getAttribute("aria-controls"));
  }

  function setOpen(trigger, open) {
    var panel = panelOf(trigger);
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    if (panel) panel.hidden = !open;
  }

  function closeAll(except) {
    triggers.forEach(function (trigger) {
      if (trigger !== except) setOpen(trigger, false);
    });
  }

  function articleOf(trigger) {
    return trigger.closest(".project");
  }

  function openById(id) {
    if (!id) return;
    var article = document.getElementById(id);
    if (!article || !article.classList.contains("project")) return;

    var trigger = article.querySelector(".project__trigger");
    if (!trigger) return;

    closeAll(trigger);
    setOpen(trigger, true);
  }

  function openFromHash() {
    openById(window.location.hash.replace("#", ""));
  }

  function writeHash(id) {
    try {
      history.replaceState(null, "", "#" + id);
    } catch (error) { /* file:// can block this */ }
  }

  function clearHash(id) {
    if (window.location.hash !== "#" + id) return;
    try {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (error) { /* file:// can block this */ }
  }

  triggers.forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      var isOpen = trigger.getAttribute("aria-expanded") === "true";
      var article = articleOf(trigger);

      if (isOpen) {
        setOpen(trigger, false);
        if (article) clearHash(article.id);
      } else {
        closeAll(trigger);
        setOpen(trigger, true);
        if (article) writeHash(article.id);
      }
    });
  });

  /* Status board links: open the case even if the hash is already set. */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    var id = link.getAttribute("href").slice(1);
    var target = document.getElementById(id);
    if (!target || !target.classList.contains("project")) return;

    link.addEventListener("click", function () {
      openById(id);
    });
  });

  window.addEventListener("hashchange", openFromHash);

  /* First project is open in the HTML; respect a deep link instead.
     On phones the list starts closed so all seven projects are visible. */
  if (window.location.hash) {
    openFromHash();
  } else if (window.matchMedia("(max-width: 720px)").matches) {
    closeAll();
  }

  /* Module galleries (SEP / SRE) */
  var galleries = Array.prototype.slice.call(document.querySelectorAll("[data-shots]"));

  galleries.forEach(function (gallery) {
    var tabs = Array.prototype.slice.call(gallery.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    var panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute("aria-controls"));
    });

    function activate(index, focus) {
      if (index < 0) index = 0;
      if (index >= tabs.length) index = tabs.length - 1;

      tabs.forEach(function (tab, i) {
        var selected = i === index;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.classList.toggle("is-active", selected);
        tab.tabIndex = selected ? 0 : -1;
        if (panels[i]) panels[i].hidden = !selected;
      });

      if (focus && tabs[index]) tabs[index].focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        activate(i, false);
      });

      tab.addEventListener("keydown", function (event) {
        var next = null;

        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          next = (i + 1) % tabs.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          next = (i - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = tabs.length - 1;
        }

        if (next !== null) {
          event.preventDefault();
          activate(next, true);
        }
      });
    });

    var initial = tabs.findIndex(function (tab) {
      return tab.getAttribute("aria-selected") === "true";
    });

    activate(initial >= 0 ? initial : 0, false);
  });

  /* Real screenshot carousels + lightbox */
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightbox-img");
  var lightboxCaption = document.getElementById("lightbox-caption");
  var lightboxCounter = document.querySelector(".lightbox__counter");
  var lightboxClose = document.querySelector(".lightbox__close");
  var lightboxPrev = document.querySelector(".lightbox__nav--prev");
  var lightboxNext = document.querySelector(".lightbox__nav--next");
  var activeGallery = null;
  var activeTrigger = null;
  var lightboxIndex = 0;

  function isEnglish() {
    return document.documentElement.lang === "en";
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function updateLightbox() {
    if (!activeGallery || !lightbox) return;

    var slides = activeGallery.__slides || [];
    var slide = slides[lightboxIndex];
    if (!slide) return;

    var img = slide.querySelector("img");
    var caption = slide.querySelector(".real-shot__caption");
    var text = caption ? caption.textContent.trim() : "";

    if (img) {
      lightboxImg.src = img.getAttribute("src") || "";
      lightboxImg.alt = text;
    }
    if (lightboxCaption) lightboxCaption.textContent = text;
    if (lightboxCounter) {
      lightboxCounter.textContent = pad(lightboxIndex + 1) + " / " + pad(slides.length);
    }
  }

  function stepLightbox(delta) {
    if (!activeGallery) return;

    var slides = activeGallery.__slides || [];
    if (!slides.length) return;

    lightboxIndex = (lightboxIndex + delta + slides.length) % slides.length;
    if (activeGallery.__render) activeGallery.__render(lightboxIndex, false);
    updateLightbox();
  }

  function openLightbox(gallery, index, trigger) {
    if (!lightbox) return;

    activeGallery = gallery;
    activeTrigger = trigger || null;
    lightboxIndex = index;
    updateLightbox();

    document.body.classList.add("is-lightbox-open");
    if (typeof lightbox.showModal === "function") {
      lightbox.showModal();
    } else {
      lightbox.setAttribute("open", "");
    }
    if (lightboxClose) lightboxClose.focus();
  }

  if (lightbox) {
    lightboxClose.addEventListener("click", function () {
      lightbox.close();
    });

    lightboxPrev.addEventListener("click", function () {
      stepLightbox(-1);
    });

    lightboxNext.addEventListener("click", function () {
      stepLightbox(1);
    });

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepLightbox(1);
      }
    });

    lightbox.addEventListener("close", function () {
      document.body.classList.remove("is-lightbox-open");
      if (activeTrigger) activeTrigger.focus();
      activeGallery = null;
      activeTrigger = null;
    });
  }

  var realShotGalleries = Array.prototype.slice.call(document.querySelectorAll("[data-real-shots]"));

  realShotGalleries.forEach(function (gallery) {
    var slides = Array.prototype.slice.call(gallery.querySelectorAll(".real-shot"));
    if (!slides.length) return;

    var track = gallery.querySelector(".real-shots__track");
    var dots = gallery.querySelector(".real-shots__dots");
    var prev = gallery.querySelector(".real-shots__nav--prev");
    var next = gallery.querySelector(".real-shots__nav--next");
    var counter = gallery.querySelector(".real-shots__counter");
    var dotButtons = [];
    var index = 0;

    gallery.__slides = slides;
    if (slides.length < 2) gallery.classList.add("is-single");

    function render(nextIndex, focus) {
      index = (nextIndex + slides.length) % slides.length;

      if (track) {
        track.style.transform = "translate3d(-" + (index * 100) + "%,0,0)";
      }

      slides.forEach(function (slide, i) {
        var active = i === index;
        slide.classList.toggle("is-active", active);
        slide.tabIndex = active ? 0 : -1;
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });

      dotButtons.forEach(function (dot, i) {
        var active = i === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
        dot.setAttribute("aria-label", (isEnglish() ? "Go to screenshot " : "Ir a la captura ") + (i + 1));
      });

      if (counter) {
        counter.textContent = pad(index + 1) + " / " + pad(slides.length);
      }

      if (focus && slides[index]) slides[index].focus();
    }

    gallery.__render = render;

    slides.forEach(function (slide, i) {
      slide.addEventListener("click", function () {
        openLightbox(gallery, i, slide);
      });
    });

    if (dots) {
      slides.forEach(function (_, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "real-shots__dot";
        dot.addEventListener("click", function () {
          render(i, false);
        });
        dots.appendChild(dot);
        dotButtons.push(dot);
      });
    }

    if (prev) {
      prev.addEventListener("click", function () {
        render(index - 1, false);
      });
    }

    if (next) {
      next.addEventListener("click", function () {
        render(index + 1, false);
      });
    }

    gallery.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        render(index - 1, true);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        render(index + 1, true);
      }
    });

    document.addEventListener("langchange", function () {
      render(index, false);
      if (lightbox && lightbox.open) updateLightbox();
    });

    render(0, false);
  });

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
