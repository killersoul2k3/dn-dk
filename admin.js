const adminForm = document.getElementById("adminLoginForm");
const feedbackEl = document.getElementById("adminFeedback");

adminForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  const payload = Object.fromEntries(formData.entries());

  fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
    .then(async (response) => {
      const data = await response.json();
      feedbackEl.textContent = data.message || "Đã xảy ra lỗi.";
      feedbackEl.className = `feedback ${response.ok ? "success" : "error"}`;

      if (response.ok && data.redirect) {
        window.location.href = data.redirect;
      }
    })
    .catch((error) => {
      console.error(error);
      feedbackEl.textContent = "Không thể kết nối máy chủ.";
      feedbackEl.className = "feedback error";
    });
});

