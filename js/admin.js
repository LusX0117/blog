(function () {
  "use strict";

  const form = document.getElementById("loginForm");
  const errorMsg = document.getElementById("errorMsg");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    // 静态演示站点：真实项目应将鉴权放在服务端，勿在前端硬编码凭据
    if (username === "LusX" && password === "admin123") {
      sessionStorage.setItem("isLoggedIn", "true");
      window.location.href = "manage.html";
    } else if (errorMsg) {
      errorMsg.textContent = "用户名或密码错误，请重新输入。";
    }
  });

  document.getElementById("homeBtn")?.addEventListener("click", () => {
    window.location.href = "index.html";
  });
})();
