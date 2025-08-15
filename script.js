// script.js — met title-width meter + prijs/voorraad toggle
(function () {
  // ===== Helpers =====
  function safeParseURL(val) {
    if (!val) return null;
    try { return new URL(val); }
    catch (e) { try { return new URL("https://" + val); } catch { return null; } }
  }
  function truncate(str, max) {
    if (!str) return "";
    str = String(str).trim();
    return str.length > max ? str.slice(0, max - 3).trimEnd() + "..." : str;
  }
  function formatDateNL(date = new Date()) {
    const fmt = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", year: "numeric" });
    return fmt.format(date).replace(/\.$/, "");
  }

  document.addEventListener("DOMContentLoaded", function () {
    // ===== Elements =====
    const urlInput = document.getElementById("url");
    const fetchButton = document.getElementById("fetchButton");
    const pageTitleInput = document.getElementById("pageTitle");
    const metaDescriptionInput = document.getElementById("metaDescription");
    const showDateCheckbox = document.getElementById("showDate");
    const showRatingCheckbox = document.getElementById("showRating");
    const desktopPreviewRadio = document.getElementById("desktopPreview");
    const mobilePreviewRadio = document.getElementById("mobilePreview");
    const downloadBtn = document.getElementById("download");

    const serpResult = document.getElementById("serpResult");
    const faviconEl = document.getElementById("favicon") || serpResult.querySelector(".serp-favicon");
    const serpSiteEl = document.getElementById("serpSite") || serpResult.querySelector(".serp-site");
    const serpUrlEl = document.getElementById("serpUrl") || serpResult.querySelector(".serp-url");
    const serpTitleEl = document.getElementById("serpTitle") || serpResult.querySelector(".serp-title");
    const serpDateEl = document.getElementById("serpDate") || serpResult.querySelector(".serp-date");
    const serpDescEl = document.getElementById("serpDescription") || serpResult.querySelector(".serp-description");
    const serpRatingEl = document.getElementById("serpRating") || serpResult.querySelector(".serp-rating");

    // Offer (prijs & voorraad)
    const showOfferInput = document.getElementById("showOffer");
    const offerPriceInput = document.getElementById("offerPrice");
    const offerStockInput = document.getElementById("offerStock");
    const serpOffer = document.getElementById("serpOffer");
    const serpPrice = document.getElementById("serpPrice");
    const serpStock = document.getElementById("serpStock");

    // Title meter
    const titleMeterFill = document.getElementById("titleMeterFill");
    const titlePxEl = document.getElementById("titlePx");
    const titlePxMaxEl = document.getElementById("titlePxMax");
    const titleMeasurer = document.getElementById("titleMeasurer");

    const TITLE_MAX_PX_DESKTOP = 580;
    const TITLE_MAX_PX_MOBILE  = 550;

    // ===== Title width meter =====
    function measureTitleWidthPx(text) {
      if (!titleMeasurer) return 0;
      titleMeasurer.textContent = text || "";
      const w = titleMeasurer.getBoundingClientRect().width;
      return Math.ceil(w);
    }
    function updateTitleMeter(text, isMobile) {
      if (!titleMeterFill || !titlePxEl || !titlePxMaxEl) return;
      const maxPx = isMobile ? TITLE_MAX_PX_MOBILE : TITLE_MAX_PX_DESKTOP;
      const px = measureTitleWidthPx(text);
      const pct = Math.min(100, (px / maxPx) * 100);
      titleMeterFill.style.width = pct + "%";
      titlePxEl.textContent = String(px);
      titlePxMaxEl.textContent = String(maxPx);
      titleMeterFill.style.background = px <= maxPx
        ? "linear-gradient(to right, rgb(34, 197, 94), rgb(34, 197, 94) 60%, rgb(249, 115, 22))"
        : "linear-gradient(to right, rgb(239, 68, 68), rgb(239, 68, 68))";
    }

    // ===== Core preview update =====
    function updatePreview() {
      const rawUrl = (urlInput?.value || "").trim();
      const parsed = safeParseURL(rawUrl || "https://example.com");
      const domain = parsed ? parsed.hostname : "example.com";
      let displayUrl = parsed ? parsed.origin + parsed.pathname + parsed.search : (rawUrl || "https://example.com");

      const isMobile = !!(mobilePreviewRadio && mobilePreviewRadio.checked);
      const titleMaxChars = isMobile ? 58 : 65;
      const descMaxChars  = isMobile ? 118 : 155;

      let title = (pageTitleInput?.value || "This is an example of title tag").trim();
      title = truncate(title, titleMaxChars);

      let description =
        (metaDescriptionInput?.value ||
          "This is the example of a Google SERP snippet. Google kan zelf herschrijven op basis van de query.").trim();
      description = truncate(description, descMaxChars);

      if (serpDateEl) {
        if (showDateCheckbox && showDateCheckbox.checked) {
          serpDateEl.hidden = false;
          serpDateEl.textContent = `${formatDateNL(new Date())} · `;
        } else {
          serpDateEl.hidden = true;
          serpDateEl.textContent = "";
        }
      }

      if (serpSiteEl) serpSiteEl.textContent = domain;
      if (serpUrlEl) serpUrlEl.textContent = truncate(displayUrl, 100);
      if (serpTitleEl) serpTitleEl.textContent = title;
      if (serpDescEl) serpDescEl.textContent = description;
      if (faviconEl)  faviconEl.src = `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;

      // Rating
      if (serpRatingEl) {
        const show = !!(showRatingCheckbox && showRatingCheckbox.checked);
        serpRatingEl.hidden = !show;
        serpRatingEl.style.display = show ? "flex" : "none";
      }

      // Offer (prijs & voorraad)
      if (serpOffer) {
        const showOffer = !!(showOfferInput && showOfferInput.checked);
        serpOffer.hidden = !showOffer;
        serpOffer.style.display = showOffer ? "flex" : "none";
        if (showOffer) {
          const price = (offerPriceInput?.value || "€1.529,00").trim();
          const stock = (offerStockInput?.value || "Op voorraad").trim();
          if (serpPrice) serpPrice.textContent = price;
          if (serpStock) {
            serpStock.textContent = stock;
            serpStock.classList.toggle("in-stock", /op\s*voorraad|in\s*stock|available/i.test(stock));
            serpStock.classList.toggle("out-of-stock", /niet\s*op\s*voorraad|out\s*of\s*stock|niet\s*leverbaar/i.test(stock));
          }
        }
      }

      // Toggle classes
      if (serpResult) {
        serpResult.classList.toggle("mobile", isMobile);
        serpResult.classList.toggle("desktop", !isMobile);
      }

      // Title meter
      updateTitleMeter(title, isMobile);
    }

    // ===== Remote fetch (optioneel) =====
    async function fetchDataFromURL(url) {
      const normalized = safeParseURL(url) ? url : "https://" + url;
      const apiUrl = "https://ralfvanveen.com/en/wp-json/tools/v1/google-serp-sim/?url=" + encodeURIComponent(normalized);
      try {
        const res = await fetch(apiUrl);
        const data = await res.json();
        if (data && !data.code) {
          if (typeof data.title === "string" && pageTitleInput) pageTitleInput.value = data.title.trim();
          if (typeof data.description === "string" && metaDescriptionInput) metaDescriptionInput.value = data.description.trim();
        } else {
          console.error("Fetch error:", data && data.message);
        }
      } catch (err) {
        console.error("Error fetching URL data:", err);
      }
      updatePreview();
      window.updateSerpPreview = updatePreview;

    }

    // ===== Download PNG =====
    async function downloadPNG() {
      if (typeof html2canvas === "undefined") {
        alert("html2canvas niet geladen. Controleer de CDN include.");
        return;
      }
      const node = serpResult || document.body;
      const canvas = await html2canvas(node, { scale: 2, backgroundColor: null });
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.download = "serp-preview.png";
        a.href = URL.createObjectURL(blob);
        document.body.appendChild(a);
        a.click();
        URL.revokeObjectURL(a.href);
        a.remove();
      });
    }

    // ===== Listeners =====
    if (fetchButton) {
      fetchButton.addEventListener("click", function () {
        const v = (urlInput?.value || "").trim();
        if (v) fetchDataFromURL(v);
      });
    }
    ["input", "change"].forEach((ev) => {
      urlInput?.addEventListener(ev, updatePreview);
      pageTitleInput?.addEventListener(ev, updatePreview);
      metaDescriptionInput?.addEventListener(ev, updatePreview);
      showDateCheckbox?.addEventListener(ev, updatePreview);
      showRatingCheckbox?.addEventListener(ev, updatePreview);
      desktopPreviewRadio?.addEventListener(ev, updatePreview);
      mobilePreviewRadio?.addEventListener(ev, updatePreview);
      showOfferInput?.addEventListener(ev, updatePreview);
      offerPriceInput?.addEventListener(ev, updatePreview);
      offerStockInput?.addEventListener(ev, updatePreview);
    });
    downloadBtn?.addEventListener("click", downloadPNG);

    // Init
    updatePreview();
  });
})();
