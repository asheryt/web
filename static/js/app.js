const numberFormatter = new Intl.NumberFormat("en-US");
const moneyFormatter = new Intl.NumberFormat("en-US");
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const ASSET_BASE = "https://ashercreates.cc/static/assets";

const MOCK_METRICS = {
  views: 1045739117,
  subscribers: 3027651,
  views_per_second: 68,
  subscribers_per_window: 2,
  subscriber_window_seconds: 6.5,
  revenue: 150000,
  chart: [
    { time: 0, views: 1045729989 },
    { time: 1, views: 1045730695 },
    { time: 2, views: 1045730597 },
    { time: 3, views: 1045730538 },
    { time: 4, views: 1045731287 },
    { time: 5, views: 1045732056 },
    { time: 6, views: 1045732018 },
    { time: 7, views: 1045731901 },
    { time: 8, views: 1045732584 },
    { time: 9, views: 1045733407 },
    { time: 10, views: 1045733440 },
    { time: 11, views: 1045733275 },
    { time: 12, views: 1045733883 },
    { time: 13, views: 1045734749 },
    { time: 14, views: 1045734860 },
    { time: 15, views: 1045734657 },
    { time: 16, views: 1045735186 },
    { time: 17, views: 1045736083 },
    { time: 18, views: 1045736276 },
    { time: 19, views: 1045736048 },
    { time: 20, views: 1045736492 },
    { time: 21, views: 1045737408 },
    { time: 22, views: 1045737687 },
    { time: 23, views: 1045737446 },
    { time: 24, views: 1045737804 },
    { time: 25, views: 1045738726 },
    { time: 26, views: 1045739092 },
    { time: 27, views: 1045738852 },
  ],
};

function formatNumber(value) {
  return numberFormatter.format(Math.round(value));
}

function setTextNumber(element, value) {
  if (!element) return;
  element.textContent = formatNumber(value);
}

const revenueCard = document.querySelector(".revenue-card");
const revenueNumber = document.querySelector("#revenueCount");
function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

function parseInitialCount(element) {
  return Number((element?.textContent || "0").replace(/,/g, ""));
}

const liveNumbers = {
  views: {
    element: document.querySelector("#viewsCount"),
    count: parseInitialCount(document.querySelector("#viewsCount")),
    ratePerSecond: randomBetween(40, 70),
    lastTick: performance.now(),
    nextRateChange: performance.now() + randomBetween(4000, 9000),
  },
  subscribers: {
    element: document.querySelector("#subsCount"),
    count: parseInitialCount(document.querySelector("#subsCount")),
    nextBumpAt: performance.now() + randomBetween(5000, 8000),
  },
};

function scheduleSubscriberBump(now = performance.now()) {
  liveNumbers.subscribers.nextBumpAt = now + randomBetween(5000, 8000);
}

function pickViewRate() {
  return randomBetween(40, 70);
}

function seedMetrics(metrics) {
  if (!metrics) return;

  if (metrics.views) {
    liveNumbers.views.count = metrics.views;
    liveNumbers.views.lastTick = performance.now();
    liveNumbers.views.ratePerSecond = pickViewRate();
    liveNumbers.views.nextRateChange = performance.now() + randomBetween(4000, 9000);
  }

  if (metrics.subscribers) {
    liveNumbers.subscribers.count = metrics.subscribers;
    scheduleSubscriberBump();
  }

  if (revenueNumber && metrics.revenue) {
    revenueNumber.dataset.revenueTarget = String(metrics.revenue);
  }

  drawChart(metrics.chart || MOCK_METRICS.chart);
}

async function refreshMetrics() {
  const endpoints = ["/api/metrics", "https://ashercreates.cc/api/metrics"];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) continue;
      const data = await response.json();
      seedMetrics(data.metrics);
      document.documentElement.dataset.metricsState = "live";
      return;
    } catch (error) {
      continue;
    }
  }

  seedMetrics(MOCK_METRICS);
  document.documentElement.dataset.metricsState = "mock";
}

let metricsSeeded = false;

async function initMetrics() {
  if (metricsSeeded) return;
  await refreshMetrics();
  metricsSeeded = true;
}

function updateLiveNumbers(now = performance.now()) {
  const views = liveNumbers.views;
  if (views.element) {
    const elapsed = Math.max((now - views.lastTick) / 1000, 0);
    views.count += elapsed * views.ratePerSecond;
    views.lastTick = now;

    if (now >= views.nextRateChange) {
      views.ratePerSecond = pickViewRate();
      views.nextRateChange = now + randomBetween(4000, 9000);
    }

    setTextNumber(views.element, views.count);
  }

  const subscribers = liveNumbers.subscribers;
  if (subscribers.element) {
    if (now >= subscribers.nextBumpAt) {
      subscribers.count += randomInt(1, 4);
      scheduleSubscriberBump(now);
    }

    setTextNumber(subscribers.element, subscribers.count);
  }

  requestAnimationFrame(updateLiveNumbers);
}

if (liveNumbers.views.element) {
  (async () => {
    await initMetrics();
    requestAnimationFrame(updateLiveNumbers);
  })();
}

const chartLine = document.querySelector("#chartLine");
const chartArea = document.querySelector("#chartArea");
const chartDot = document.querySelector("#chartDot");
const chartArrow = document.querySelector("#chartArrow");

function pathFromPoints(points, width = 760, height = 260) {
  if (!points.length) return { line: "", area: "", last: { x: 0, y: height } };

  const values = points.map((point) => point.views);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  const pad = 22;
  const step = width / Math.max(points.length - 1, 1);
  const coords = points.map((point, index) => ({
    x: index * step,
    y: height - pad - ((point.views - min) / range) * (height - pad * 2),
  }));

  const line = coords.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    const prev = coords[index - 1];
    const cx = (prev.x + point.x) / 2;
    return `${path} C ${cx.toFixed(2)} ${prev.y.toFixed(2)}, ${cx.toFixed(2)} ${point.y.toFixed(2)}, ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }, "");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return { line, area, last: coords[coords.length - 1] };
}

function drawChart(points) {
  const paths = pathFromPoints(points);
  if (chartLine) chartLine.setAttribute("d", paths.line);
  if (chartArea) chartArea.setAttribute("d", paths.area);
  if (chartDot) {
    chartDot.setAttribute("cx", paths.last.x);
    chartDot.setAttribute("cy", paths.last.y);
  }
  if (chartArrow) {
    chartArrow.setAttribute("transform", `translate(${paths.last.x}, ${paths.last.y})`);
    setTimeout(() => {
      chartArrow.setAttribute("opacity", "1");
    }, 1200);
  }
}

function updateScrollFlow() {
  const viewport = window.innerHeight || 1;
  document.querySelectorAll("[data-flow]").forEach((section) => {
    const rect = section.getBoundingClientRect();
    const progress = section.classList.contains("final-track")
      ? Math.min(Math.max(-rect.top / Math.max(rect.height - viewport, 1), 0), 1)
      : Math.min(Math.max((viewport - rect.top) / (viewport + rect.height), 0), 1);
    section.style.setProperty("--flow", progress.toFixed(4));
    section.style.setProperty("--flow-y", `${((progress - 0.5) * 70).toFixed(2)}px`);
  });
  if (revenueCard && revenueNumber) {
    const rect = revenueCard.getBoundingClientRect();
    const start = viewport * 0.88;
    const end = viewport * 0.28;
    const raw = (start - rect.top) / Math.max(start - end, 1);
    const progress = Math.min(Math.max(raw, 0), 1);
    const target = Number(revenueNumber.dataset.revenueTarget || 0);
    revenueNumber.textContent = moneyFormatter.format(Math.round(target * easeOutCubic(progress)));
  }
  document.documentElement.style.setProperty("--scroll-shift", `${Math.min(window.scrollY * 0.05, 120)}px`);
  requestAnimationFrame(updateScrollFlow);
}

requestAnimationFrame(updateScrollFlow);

document.querySelector(".scroll-hint")?.addEventListener("click", () => {
  const current = document.querySelector(".profile-stage");
  const next = current?.nextElementSibling;
  if (next) {
    window.scrollTo({ top: next.offsetTop, behavior: "smooth" });
  }
});

function setTimezoneFields(root = document) {
  root.querySelectorAll("[data-timezone]").forEach((input) => {
    try {
      input.value = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (error) {
      input.value = "";
    }
  });
}

setTimezoneFields();

function updateYppDependentFields(form) {
  const select = form.querySelector("[data-ypp-status]");
  const revenueField = form.querySelector("[data-revenue-field]");
  const revenueInput = revenueField?.querySelector("input");
  const note = form.querySelector("[data-acceptance-note]");
  if (!select) return;

  const value = select.value;
  const isMonetized = value === "10 mil engaged // 4K+ watch hours";
  if (revenueField) revenueField.classList.toggle("is-hidden", !isMonetized);
  if (revenueInput) {
    revenueInput.required = isMonetized;
    if (!isMonetized) revenueInput.value = "";
  }

  const ranges = {
    "No YPP": "1-2",
    "3 mil engaged // 3K+ watch hours": "2-3",
    "10 mil engaged // 4K+ watch hours": "3-5",
  };
  if (note) {
    const range = ranges[value] || "1-2";
    note.textContent = `Asher only accepts ${range} people each month in your current bracket.`;
  }
}

function labelForControl(control) {
  const wrapper = control.closest(".field, .check-row, .discord-connect");
  const labelText = wrapper?.querySelector("span")?.textContent || control.name || "This field";
  return labelText.replace("*", "").trim();
}

function clearFieldError(wrapper) {
  if (!wrapper) return;
  wrapper.classList.remove("is-invalid");
  wrapper.querySelector(".field-error")?.remove();
}

function setFieldError(wrapper, message) {
  if (!wrapper) return;
  wrapper.classList.add("is-invalid");
  let error = wrapper.querySelector(".field-error");
  if (!error) {
    error = document.createElement("p");
    error.className = "field-error";
    wrapper.appendChild(error);
  }
  error.textContent = message;
}

function clearApplicationErrors(form) {
  form.querySelectorAll(".is-invalid").forEach((wrapper) => clearFieldError(wrapper));
}

function isValidUrlForHost(value, hosts) {
  if (!value) return true;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return ["http:", "https:"].includes(url.protocol) && hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch (error) {
    return false;
  }
}

function validateApplicationForm(form) {
  clearApplicationErrors(form);
  const errors = [];
  const visibleRequired = Array.from(form.querySelectorAll("[required]")).filter((control) => {
    const wrapper = control.closest(".field, .check-row, .discord-connect");
    return wrapper && !wrapper.classList.contains("is-hidden");
  });

  visibleRequired.forEach((control) => {
    const wrapper = control.closest(".field, .check-row, .discord-connect");
    const label = labelForControl(control);
    const missing = control.type === "checkbox" ? !control.checked : !String(control.value || "").trim();
    if (missing) {
      const message = control.dataset.requiredMessage || `${label} is required.`;
      setFieldError(wrapper, message);
      errors.push(message);
    }
  });

  const email = form.querySelector('input[type="email"], input[name="contact_email"]');
  if (email?.value.trim() && !email.validity.valid) {
    const message = "Enter a real email address.";
    setFieldError(email.closest(".field"), message);
    errors.push(message);
  }

  const urlFields = [
    { selector: 'input[name="channel_url"]', hosts: ["youtube.com", "youtu.be"], message: "Enter a valid YouTube channel URL." },
    { selector: 'input[name="website_url"]', hosts: null, message: "Enter a valid website or social URL." },
    { selector: 'input[name="tiktok_url"]', hosts: ["tiktok.com"], message: "TikTok must be a valid tiktok.com URL, or leave it blank." },
    { selector: 'input[name="instagram_url"]', hosts: ["instagram.com"], message: "Instagram must be a valid instagram.com URL, or leave it blank." },
  ];

  urlFields.forEach(({ selector, hosts, message }) => {
    const input = form.querySelector(selector);
    const value = input?.value.trim();
    if (!input || !value) return;
    const valid = hosts ? isValidUrlForHost(value, hosts) : isValidUrlForHost(value, []);
    const genericValid = (() => {
      try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol);
      } catch (error) {
        return false;
      }
    })();
    if (!(hosts ? valid : genericValid)) {
      setFieldError(input.closest(".field"), message);
      errors.push(message);
    }
  });

  const discordUser = form.querySelector('input[name="discord_user"]');
  if (discordUser && !discordUser.value) {
    const message = "Connect Discord before sending.";
    setFieldError(form.querySelector("[data-discord-connect]"), message);
    errors.push(message);
  }

  return errors;
}

function formToObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

const statusCopy = {
  processing: "Your application is in #applications and being reviewed.",
  approved: "You're approved. Check Discord for next steps from the team.",
  denied: "This application was denied. You can re-apply with stronger proof.",
};

function renderApplicationStatus(form, payload) {
  const card = form.querySelector("[data-application-status]");
  if (!card || !payload?.status) return;

  card.hidden = false;
  card.classList.remove("is-hidden", "is-processing", "is-approved", "is-denied");
  card.classList.add(`is-${payload.status}`);

  const label = card.querySelector("[data-status-label]");
  const copy = card.querySelector("[data-status-copy]");
  const id = card.querySelector("[data-status-id]");

  if (label) label.textContent = `${payload.emoji || ""} ${payload.label || payload.status}`.trim();
  if (copy) copy.textContent = statusCopy[payload.status] || "Status updated.";
  if (id) id.textContent = payload.id ? `Application ID: ${payload.id}` : "";
}

let statusPollTimer;

function pollApplicationStatus(form, applicationId) {
  clearInterval(statusPollTimer);
  statusPollTimer = setInterval(async () => {
    try {
      const response = await fetch(`/api/applications/${applicationId}/status`, { cache: "no-store" });
      const data = await response.json();
      if (!data.ok) return;
      renderApplicationStatus(form, data);
      if (data.status === "approved" || data.status === "denied") {
        clearInterval(statusPollTimer);
      }
    } catch {
      // keep polling while server is up
    }
  }, 4000);
}

document.querySelectorAll("[data-application-form]").forEach((form) => {
  const ypp = form.querySelector("[data-ypp-status]");
  if (ypp) {
    updateYppDependentFields(form);
    ypp.addEventListener("change", () => updateYppDependentFields(form));
  }
});

const faqItems = document.querySelectorAll(".faq-item");

function setFaqOpen(item, shouldOpen) {
  const button = item.querySelector(".faq-question");
  const answer = item.querySelector(".faq-answer");
  if (!button || !answer) return;

  item.classList.toggle("is-open", shouldOpen);
  button.setAttribute("aria-expanded", String(shouldOpen));
  answer.setAttribute("aria-hidden", String(!shouldOpen));
  answer.style.height = shouldOpen ? `${answer.scrollHeight}px` : "0px";
}

faqItems.forEach((item) => {
  const button = item.querySelector(".faq-question");
  if (!button) return;
  button.addEventListener("click", () => {
    setFaqOpen(item, !item.classList.contains("is-open"));
  });
});

window.addEventListener("resize", () => {
  faqItems.forEach((item) => {
    if (item.classList.contains("is-open")) {
      setFaqOpen(item, true);
    }
  });
});

document.querySelectorAll("[data-application-form]").forEach((form) => {
  const status = form.querySelector("[data-form-status]");
  const submit = form.querySelector('button[type="submit"]');
  const discordButton = form.querySelector("[data-discord-button]");
  const discordLabel = form.querySelector("[data-discord-label]");
  const discordWrap = form.querySelector("[data-discord-connect]");
  const discordUser = form.querySelector('input[name="discord_user"]');
  const discordId = form.querySelector('input[name="discord_id"]');
  const discordAvatar = form.querySelector('input[name="discord_avatar"]');

  if (discordButton) {
    discordButton.addEventListener("click", () => {
      if (discordButton.dataset.oauthEnabled !== "true") {
        if (discordLabel) discordLabel.textContent = "Discord OAuth is not configured yet.";
        return;
      }
      const popup = window.open("/auth/discord", "asherscalesDiscord", "width=520,height=720");
      if (!popup && discordLabel) {
        discordLabel.textContent = "Popup blocked. Allow popups and try again.";
      }
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const validationErrors = validateApplicationForm(form);
    if (validationErrors.length) {
      if (status) {
        status.textContent = validationErrors[0];
        status.className = "is-error";
      }
      form.querySelector(".is-invalid input, .is-invalid select, .is-invalid textarea, .is-invalid button")?.focus();
      return;
    }
    if (status) {
      status.textContent = "Sending application...";
      status.className = "";
    }
    if (submit) submit.disabled = true;

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToObject(form)),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Application failed.");
      }

      renderApplicationStatus(form, {
        id: data.id,
        status: data.status || "processing",
        label: "Processing application",
        emoji: "⏳",
      });
      pollApplicationStatus(form, data.id);

      if (status) {
        status.textContent = data.message;
        status.className = "is-success";
      }
    } catch (error) {
      if (status) {
        status.textContent = error.message || "Could not submit. Run `npm start` and configure Discord in .env.";
        status.className = "is-error";
      }
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data || {};
    if (data.type !== "asherscales-discord-oauth") return;
    if (!data.ok || !data.user) {
      if (discordLabel) discordLabel.textContent = data.message || "Discord connection failed.";
      return;
    }
    clearFieldError(discordWrap);
    if (discordUser) discordUser.value = data.user.username || "";
    if (discordId) discordId.value = data.user.id || "";
    if (discordAvatar) discordAvatar.value = data.user.avatar || "";
    if (discordLabel) discordLabel.textContent = `Connected as ${data.user.username}`;
    if (discordWrap) discordWrap.classList.add("is-connected");
    if (discordButton) discordButton.textContent = "Discord connected";
  });
});
