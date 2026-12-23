(function () {
  "use strict";

  const carousel = document.querySelector(".carousel");
  const carouselInner = document.getElementById("carouselInner");
  if (!carouselInner) return;

  const slides = Array.from(carouselInner.children);
  const totalSlides = slides.length;
  const prevBtn = carousel?.querySelector(".carousel-btn.prev");
  const nextBtn = carousel?.querySelector(".carousel-btn.next");
  const overlay = document.getElementById("previewOverlay");
  const previewImage = document.getElementById("previewImage");
  const closeBtn = overlay?.querySelector(".close-preview");
  const linefieldHost = document.querySelector("[data-linefield]");
  const sourceIndex = document.getElementById("sourceIndex");

  let currentSlide = 0;
  let autoSlideInterval = null;
  let lastFocusedElement = null;

  function showSlide(index) {
    if (totalSlides === 0) return;
    currentSlide = ((index % totalSlides) + totalSlides) % totalSlides;
    carouselInner.style.transform = `translateX(-${currentSlide * 100}%)`;
    if (sourceIndex) {
      sourceIndex.textContent =
        `SOURCE ${String(currentSlide + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
    }
    // 当前照片即线场采样来源
    window.LineField?.setSource(linefieldHost, slides[currentSlide]);
  }

  function stopAutoSlide() {
    clearInterval(autoSlideInterval);
    autoSlideInterval = null;
  }

  function startAutoSlide() {
    if (totalSlides < 2 || document.hidden || autoSlideInterval) return;
    autoSlideInterval = setInterval(() => showSlide(currentSlide + 1), 5000);
  }

  function resetAutoSlide() {
    stopAutoSlide();
    startAutoSlide();
  }

  // 轮播控制
  prevBtn?.addEventListener("click", () => {
    showSlide(currentSlide - 1);
    resetAutoSlide();
  });

  nextBtn?.addEventListener("click", () => {
    showSlide(currentSlide + 1);
    resetAutoSlide();
  });

  slides.forEach((img) => {
    img.addEventListener("click", () => openPreview(img.src, img.alt));
  });

  // 图片放大预览（原页面通过 onclick 调用但缺失实现，此处补全）
  function openPreview(src, alt) {
    if (!overlay || !previewImage) return;
    lastFocusedElement = document.activeElement;
    previewImage.src = src;
    previewImage.alt = alt || "放大预览";
    overlay.style.display = "flex";
    overlay.setAttribute("aria-hidden", "false");
    stopAutoSlide();
    closeBtn?.focus();
  }

  function closePreview() {
    if (!overlay || overlay.style.display === "none") return;
    overlay.style.display = "none";
    overlay.setAttribute("aria-hidden", "true");
    previewImage?.removeAttribute("src");
    startAutoSlide();
    lastFocusedElement?.focus?.();
  }

  closeBtn?.addEventListener("click", closePreview);
  overlay?.addEventListener("click", (event) => {
    if (event.target === overlay) closePreview();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePreview();
    } else if (overlay?.style.display !== "none" && overlay?.style.display) {
      return; // 预览打开时不切换轮播
    } else if (event.key === "ArrowLeft") {
      showSlide(currentSlide - 1);
      resetAutoSlide();
    } else if (event.key === "ArrowRight") {
      showSlide(currentSlide + 1);
      resetAutoSlide();
    }
  });

  // 页面切到后台时暂停定时器，避免无效重排
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAutoSlide();
    else startAutoSlide();
  });

  document.getElementById("previewCurrentBtn")?.addEventListener("click", () => {
    const current = slides[currentSlide];
    if (current) openPreview(current.src, current.alt);
  });

  slides.forEach((img) => {
    img.addEventListener("load", () => {
      if (img === slides[currentSlide]) {
        window.LineField?.setSource(linefieldHost, img);
      }
    });
  });

  showSlide(0);
  startAutoSlide();
})();
