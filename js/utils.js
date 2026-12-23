/**
 * 所有页面共用的轻量工具，避免各模块重复实现。
 * 使用普通脚本而非 ES Module，保证直接以 file:// 打开时也能正常工作。
 */
(function (global) {
  "use strict";

  const ESCAPE_MAP = Object.freeze({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  });

  /** 转义动态文本，防止破坏 HTML 结构或注入脚本 */
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
  }

  /** 按日期倒序比较，不修改原数组 */
  function byDateDesc(a, b) {
    return Date.parse(b.date) - Date.parse(a.date);
  }

  /** 仅放行安全的链接协议，防止 javascript: 等危险 URL */
  function safeUrl(url) {
    const trimmed = String(url ?? "").trim();
    if (!trimmed) return "";

    const scheme = /^([a-z][a-z\d+.-]*):/i.exec(trimmed);
    if (scheme) {
      return /^(https?|mailto)$/i.test(scheme[1]) ? trimmed : "";
    }
    return trimmed;
  }

  global.BlogUtils = Object.freeze({ escapeHtml, byDateDesc, safeUrl });
})(window);
