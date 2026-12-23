(function () {
  "use strict";

  const { escapeHtml, safeUrl } = window.BlogUtils;

  // 登录验证：未授权时立即终止后续初始化
  if (sessionStorage.getItem("isLoggedIn") !== "true") {
    alert("未授权访问，请先登录。");
    window.location.replace("admin.html");
    return;
  }

  // 数据仅存于当前页面内存（与原实现一致，刷新后重置）
  const blogs = [];
  const recommends = [];

  const blogList = document.getElementById("blogList");
  const recList = document.getElementById("recList");

  function renderBlogs() {
    blogList.innerHTML = blogs
      .map(
        (blog, index) => `
          <div class="item">
            <strong>${escapeHtml(blog.title)}</strong><br>
            ${escapeHtml(blog.excerpt)}<br>
            <button type="button" data-index="${index}">删除</button>
          </div>
        `
      )
      .join("");
  }

  function renderRecs() {
    recList.innerHTML = recommends
      .map((rec, index) => {
        const url = safeUrl(rec.link);
        return `
          <div class="item">
            <strong>[${escapeHtml(rec.category)}] ${escapeHtml(rec.title)}</strong><br>
            ${escapeHtml(rec.excerpt)}<br>
            ${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.link)}</a><br>` : escapeHtml(rec.link) + "<br>"}
            <button type="button" data-index="${index}">删除</button>
          </div>
        `;
      })
      .join("");
  }

  function bindForm(formId, fields, onSubmit) {
    const form = document.getElementById(formId);
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = fields.map((id) => document.getElementById(id).value.trim());
      if (values.some((value) => !value)) return;
      onSubmit(values);
      form.reset();
    });
  }

  bindForm("blogForm", ["blogTitle", "blogExcerpt", "blogContent"], ([title, excerpt, content]) => {
    blogs.push({ title, excerpt, content });
    renderBlogs();
  });

  bindForm("recForm", ["recCategory", "recTitle", "recExcerpt", "recLink"], ([category, title, excerpt, link]) => {
    recommends.push({ category, title, excerpt, link });
    renderRecs();
  });

  // 事件委托：删除后无需重新绑定每个按钮
  blogList?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-index]");
    if (!button) return;
    blogs.splice(Number(button.dataset.index), 1);
    renderBlogs();
  });

  recList?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-index]");
    if (!button) return;
    recommends.splice(Number(button.dataset.index), 1);
    renderRecs();
  });

  document.getElementById("saveAboutBtn")?.addEventListener("click", () => {
    const aboutContent = document.getElementById("aboutText").value;
    alert("关于我内容已保存（仅在当前浏览器中模拟保存）");
    console.log("关于我内容：", aboutContent);
  });
})();
