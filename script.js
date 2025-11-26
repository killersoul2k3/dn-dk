const userCard = document.getElementById("userCard");
const overlaySwitches = document.querySelectorAll("[data-switch]");
const forms = document.querySelectorAll("form");
const feedbackEl = document.getElementById("feedback");

let currentUserMode = "login";

const setUserMode = (mode) => {
  currentUserMode = mode;
  userCard.classList.toggle("show-register", mode === "register");
};

overlaySwitches.forEach((btn) =>
  btn.addEventListener("click", () => setUserMode(btn.dataset.switch))
);

const submitAuth = async (endpoint, payload) => {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return { ok: response.ok, data };
  } catch (error) {
    console.error(error);
    return { ok: false, data: { message: "Không thể kết nối máy chủ." } };
  }
};

forms.forEach((form) =>
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const action = form.dataset.action;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    const targetEndpoint = action === "register" ? "/api/register" : "/api/login";

    submitAuth(targetEndpoint, payload).then(({ ok, data }) => {
      feedbackEl.textContent = data.message || "Đã xảy ra lỗi.";
      feedbackEl.className = `feedback ${ok ? "success" : "error"}`;

      if (!ok) return;

      if (action === "register") {
        setUserMode("login");
        form.reset();
      }

      if (data.redirect) {
        window.location.href = data.redirect;
      }
    });
  })
);
