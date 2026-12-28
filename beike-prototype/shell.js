(function () {
      var MODULES = {
        home: { doc: "home", label: "个人备课" },
        analysis: { doc: "analysis", label: "分析报告" },
        mine: { doc: "mine", label: "我的备课" },
        collective: { doc: "collective", label: "集体备课" },
        resources: { doc: "resources", label: "备课资源" },
        management: { doc: "management", label: "备课管理" }
      };

      function moduleDoc(key) {
        var docs = window.MODULE_DOCS || {};
        return docs[key] || "";
      }

      function loadModule(mod) {
        frame.removeAttribute("src");
        var html = moduleDoc(mod.doc);
        if (!html) {
          frame.removeAttribute("data-doc");
          frame.srcdoc = "<!DOCTYPE html><html><body style=\"font:14px/1.6 sans-serif;padding:24px;color:#4d5b6b\">模块内容未加载。请使用本地 preview 或稍后重试。</body></html>";
          return;
        }
        if (frame.getAttribute("data-doc") === mod.doc && frame.srcdoc) {
          paintFrameWhite();
          return;
        }
        frame.setAttribute("data-doc", mod.doc);
        frame.srcdoc = html;
      }

      var SEC_ICONS = {
        "备课": '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="4.5" width="14" height="15" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 9h7M8.5 12.2h7M8.5 15.4h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
        "任务": '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="4.5" width="14" height="15" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M8.4 9.4 9.8 10.8 12.4 8M8.4 14.2 9.8 15.6 12.4 12.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 9.6h2.4M14 14.4h2.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
        "学业评价": '<svg viewBox="0 0 24 24" fill="none"><path d="M5 18.5V12M12 18.5V6.5M19 18.5v-4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
        "报告单": '<svg viewBox="0 0 24 24" fill="none"><path d="M7 4h7l3.5 3.5V20H7V4Z" stroke="currentColor" stroke-width="1.6"/><path d="M14 4v4h3.5M9.5 12h5M9.5 15.2h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
      };

      var SECONDARY = {
        "教学": [
          { id: "beike", label: "备课" },
          { id: "task", label: "任务" },
          { id: "eval", label: "学业评价" },
          { id: "report", label: "报告单" }
        ]
      };

      var DEFAULT_SOLID = { resources: true, management: true };

      var state = {
        primary: "教学",
        secondaryId: "beike",
        view: "home"
      };

      var frame = document.getElementById("moduleFrame");
      var blankPane = document.getElementById("blankPane");
      var placeholder = document.getElementById("placeholder");
      var beikeHead = document.getElementById("beikeHead");
      var pageTitle = document.getElementById("pageTitle");
      var beikeTabs = document.getElementById("beikeTabs");
      var toastEl = document.getElementById("toast");
      var morePanel = document.getElementById("morePanel");
      var toastTimer = null;
      var BACK_ARROW = '<span class="gz-back-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

      function toast(msg) {
        toastEl.textContent = msg;
        toastEl.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
      }

      function paintFrameWhite() {
        try {
          var doc = frame.contentDocument;
          if (!doc || !doc.head) return;
          if (doc.getElementById("gz-shell-white")) return;
          var style = doc.createElement("style");
          style.id = "gz-shell-white";
          style.textContent = "html,body,body.mod{background:#fff !important;}";
          doc.head.appendChild(style);
        } catch (err) {}
      }

      var homeAiObserver = null;

      function setHomeAiFullscreen(on) {
        frame.classList.toggle("is-home-ai-full", !!on);
      }

      function syncHomeAiFullscreen() {
        var on = false;
        try {
          if (state.view === "home" || !state.view) {
            var doc = frame.contentDocument;
            var ai = doc && doc.getElementById("aiFull");
            on = !!(ai && ai.classList.contains("is-open"));
          }
        } catch (err) {}
        setHomeAiFullscreen(on);
      }

      function watchHomeAiFullscreen() {
        if (homeAiObserver) {
          homeAiObserver.disconnect();
          homeAiObserver = null;
        }
        syncHomeAiFullscreen();
        if (state.view && state.view !== "home") return;
        try {
          var doc = frame.contentDocument;
          var ai = doc && doc.getElementById("aiFull");
          if (!ai || typeof MutationObserver !== "function") return;
          homeAiObserver = new MutationObserver(syncHomeAiFullscreen);
          homeAiObserver.observe(ai, { attributes: true, attributeFilter: ["class", "aria-hidden"] });
        } catch (err) {}
      }

      var mgmtOverlayObserver = null;

      var mgmtOverlayBox = null;

      function applyMgmtOverlayFrame(on) {
        try {
          var doc = frame.contentDocument;
          if (!doc || !doc.head) return;
          var style = doc.getElementById("gz-mgmt-overlay-frame");
          if (!on) {
            if (style) style.remove();
            return;
          }
          if (!style) {
            style = doc.createElement("style");
            style.id = "gz-mgmt-overlay-frame";
            doc.head.appendChild(style);
          }
          var top = mgmtOverlayBox ? Math.round(mgmtOverlayBox.top) : 0;
          var left = mgmtOverlayBox ? Math.round(mgmtOverlayBox.left) : 0;
          style.textContent = "html,body,body.embed,body.mod{background:transparent !important;}" +
            "body.embed{padding:" + top + "px 0 0 " + left + "px !important;box-sizing:border-box !important;}";
        } catch (err) {}
      }

      function setMgmtOverlayFullscreen(on) {
        if (on && !frame.classList.contains("is-mgmt-overlay-full")) {
          var rect = frame.getBoundingClientRect();
          mgmtOverlayBox = { top: rect.top, left: rect.left };
        }
        frame.classList.toggle("is-mgmt-overlay-full", !!on);
        applyMgmtOverlayFrame(!!on);
        if (!on) mgmtOverlayBox = null;
      }

      function managementHasOverlay(doc) {
        if (!doc || !doc.querySelectorAll) return false;
        var nodes = doc.querySelectorAll(".mask, .modal-mask, .ai-plan-mask, .ca-dlg-mask, .ca-detail-mask, .drawer.is-open, .ppd");
        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if ((el.classList.contains("ca-dlg-mask") || el.classList.contains("ca-detail-mask")) && !el.classList.contains("is-open")) continue;
          if (el.hidden) continue;
          if (el.getAttribute("aria-hidden") === "true" && !el.classList.contains("is-open")) continue;
          var view = doc.defaultView;
          var style = view && view.getComputedStyle(el);
          if (style && style.display === "none") continue;
          return true;
        }
        return false;
      }

      function syncMgmtOverlayFullscreen() {
        var on = false;
        try {
          if (state.view === "management") on = managementHasOverlay(frame.contentDocument);
        } catch (err) {}
        setMgmtOverlayFullscreen(on);
      }

      function watchMgmtOverlayFullscreen() {
        if (mgmtOverlayObserver) {
          mgmtOverlayObserver.disconnect();
          mgmtOverlayObserver = null;
        }
        syncMgmtOverlayFullscreen();
        if (state.view !== "management") return;
        try {
          var doc = frame.contentDocument;
          if (!doc || !doc.documentElement || typeof MutationObserver !== "function") return;
          mgmtOverlayObserver = new MutationObserver(syncMgmtOverlayFullscreen);
          mgmtOverlayObserver.observe(doc.documentElement, {
            subtree: true,
            attributes: true,
            attributeFilter: ["hidden", "class", "aria-hidden", "style"]
          });
        } catch (err) {}
      }

      var pendingMineLesson = null;

      function sendMineLesson(payload) {
        if (!payload) return;
        try {
          var win = frame.contentWindow;
          if (win && win.postMessage) win.postMessage(payload, "*");
        } catch (err) {}
      }

      frame.addEventListener("load", function () {
        paintFrameWhite();
        watchHomeAiFullscreen();
        watchMgmtOverlayFullscreen();
        if (state.view === "mine") {
          var scheme = pendingMineScheme || "b";
          pendingMineScheme = scheme;
          syncMineSchemeTabs(scheme);
          try {
            var win = frame.contentWindow;
            if (win && typeof win.__mineSetScheme === "function") {
              win.__mineSetScheme(scheme);
            } else if (win && win.postMessage) {
              win.postMessage({ type: "beike-set-scheme", scheme: scheme }, "*");
            }
          } catch (err) {}
          if (pendingMineLesson) {
            sendMineLesson(pendingMineLesson);
            setTimeout(function () { sendMineLesson(pendingMineLesson); }, 240);
          }
        }
        if (state.view === "analysis") {
          try {
            var analysisWin = frame.contentWindow;
            if (analysisWin && analysisWin.postMessage) {
              analysisWin.postMessage({ type: "beike-analysis-view", view: state.analysisView || "lead" }, "*");
            }
          } catch (err) {}
        }
      });

      function parseHash() {
        var raw = (location.hash || "").replace(/^#/, "");
        if (MODULES[raw]) return raw;
        return "home";
      }

      function setHash(view) {
        /* htmlpreview 会插入指向 raw.githubusercontent 的 base。
           replaceState("#mine") 会按 base 解析成跨源地址并抛错，后面的方案按钮就绑不上。 */
        try {
          var url = new URL(location.href);
          url.hash = view ? view : "";
          if ((location.hash || "") === (url.hash || "")) return;
          history.replaceState(null, "", url.href);
        } catch (err) {}
      }

      function renderPrimary() {
        document.querySelectorAll(".gz-p-item[data-primary]").forEach(function (btn) {
          var on = btn.getAttribute("data-primary") === state.primary;
          btn.classList.toggle("is-on", on);
          if (on) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
      }

      function secIcon(name) {
        return SEC_ICONS[name] || '<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="5" width="14" height="14" rx="3" stroke="currentColor" stroke-width="1.6"/></svg>';
      }

      function renderSecondary() {
        var title = document.getElementById("secTitle");
        var list = document.getElementById("secList");
        title.textContent = state.primary === "教学" ? "教学" : state.primary;
        var items = SECONDARY[state.primary];
        if (!items) {
          list.innerHTML = "";
          return;
        }
        list.innerHTML = items.map(function (item) {
          var on = item.id === state.secondaryId ? " is-on" : "";
          return '<button type="button" class="gz-s-item' + on + '" data-sec-id="' + item.id + '" data-sec="' + item.label + '"><span class="gz-s-ico">' + secIcon(item.label) + "</span>" + item.label + "</button>";
        }).join("");
      }

      function renderButtons() {
        document.querySelectorAll(".gz-mod-btn").forEach(function (btn) {
          var view = btn.getAttribute("data-view");
          var solid;
          if (!state.view || state.view === "home") solid = !!DEFAULT_SOLID[view];
          else solid = view === state.view;
          btn.classList.toggle("is-solid", solid);
          btn.setAttribute("aria-selected", state.view && state.view !== "home" && view === state.view ? "true" : "false");
        });
      }

      function renderHeadChrome() {
        var chromeLabel = "";
        if (state.view === "mine") chromeLabel = "我的备课";
        else if (state.view === "resources") chromeLabel = "备课资源";
        else if (state.view === "collective") chromeLabel = "集体备课";
        else if (state.view === "analysis") chromeLabel = "分析报告";
        if (chromeLabel) {
          pageTitle.innerHTML = BACK_ARROW + chromeLabel;
          pageTitle.setAttribute("title", "返回备课");
          beikeTabs.hidden = true;
        } else {
          pageTitle.textContent = "备课";
          pageTitle.removeAttribute("title");
          beikeTabs.hidden = false;
        }
      }

      function inBeike() {
        return state.primary === "教学" && state.secondaryId === "beike";
      }

      var mineSchemeFloat = document.getElementById("mineSchemeFloat");
      var pendingMineScheme = null;

      function syncMineSchemeTabs(which) {
        if (!mineSchemeFloat) return;
        var isA = which !== "b";
        Array.prototype.forEach.call(mineSchemeFloat.querySelectorAll(".mine-scheme-tab"), function (tab) {
          var on = tab.getAttribute("data-scheme") === (isA ? "a" : "b");
          tab.classList.toggle("is-on", on);
          tab.setAttribute("aria-selected", on ? "true" : "false");
        });
      }

      function setMineSchemeFloatVisible(show) {
        if (!mineSchemeFloat) return;
        mineSchemeFloat.hidden = !show;
        mineSchemeFloat.classList.toggle("is-visible", !!show);
        mineSchemeFloat.setAttribute("aria-hidden", show ? "false" : "true");
      }

      function requestMineScheme(which) {
        var next = which === "b" ? "b" : "a";
        pendingMineScheme = next;
        syncMineSchemeTabs(next);
        var applied = false;
        try {
          var win = frame.contentWindow;
          /* 只走一条通道，避免 setScheme 被调用两次导致蒙层计数错乱 */
          if (win && typeof win.__mineSetScheme === "function") {
            win.__mineSetScheme(next);
            applied = true;
          } else if (win && win.postMessage) {
            win.postMessage({ type: "beike-set-scheme", scheme: next }, "*");
            applied = true;
          }
        } catch (err) {}
        toast(applied ? ("已切换到方案 " + (next === "b" ? "B" : "A")) : "正在加载我的备课…");
        return applied;
      }

      function enableHostSchemeFloatDrag(bar) {
        if (!bar || bar.__dragWired) return;
        bar.__dragWired = true;
        var active = false;
        var dragging = false;
        var startX = 0;
        var startY = 0;
        var origL = 0;
        var origT = 0;
        var pid = null;

        function onMove(e) {
          if (!active || (pid != null && e.pointerId !== pid)) return;
          var dx = e.clientX - startX;
          var dy = e.clientY - startY;
          if (!dragging && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
            dragging = true;
            bar.__suppressClick = true;
            bar.classList.add("is-dragging");
            var rect = bar.getBoundingClientRect();
            origL = rect.left;
            origT = rect.top;
            startX = e.clientX;
            startY = e.clientY;
            bar.style.left = origL + "px";
            bar.style.top = origT + "px";
            bar.style.right = "auto";
            try { bar.setPointerCapture(pid); } catch (err) {}
          }
          if (!dragging) return;
          e.preventDefault();
          var maxX = Math.max(0, document.documentElement.clientWidth - bar.offsetWidth);
          var maxY = Math.max(0, document.documentElement.clientHeight - bar.offsetHeight);
          bar.style.left = Math.min(maxX, Math.max(0, origL + (e.clientX - startX))) + "px";
          bar.style.top = Math.min(maxY, Math.max(0, origT + (e.clientY - startY))) + "px";
        }

        function onUp(e) {
          if (!active || (pid != null && e.pointerId !== pid)) return;
          var wasDragging = dragging;
          active = false;
          document.removeEventListener("pointermove", onMove, true);
          document.removeEventListener("pointerup", onUp, true);
          document.removeEventListener("pointercancel", onUp, true);
          try { if (pid != null) bar.releasePointerCapture(pid); } catch (err) {}
          pid = null;
          bar.classList.remove("is-dragging");
          dragging = false;
          if (wasDragging) {
            bar.__suppressClick = true;
            setTimeout(function () { bar.__suppressClick = false; }, 80);
          }
        }

        /* 方案按钮只负责切换。拖拽从按钮以外的边距开始，避免轻微移动把点击吃掉。 */
        bar.addEventListener("pointerdown", function (e) {
          if (e.button !== 0) return;
          var tab = e.target && e.target.closest && e.target.closest(".mine-scheme-tab");
          if (tab && bar.contains(tab)) {
            bar.__pressTab = tab;
            bar.__pressX = e.clientX;
            bar.__pressY = e.clientY;
            bar.__suppressClick = false;
            return;
          }
          active = true;
          dragging = false;
          bar.__suppressClick = false;
          pid = e.pointerId;
          startX = e.clientX;
          startY = e.clientY;
          document.addEventListener("pointermove", onMove, true);
          document.addEventListener("pointerup", onUp, true);
          document.addEventListener("pointercancel", onUp, true);
        });
      }

      function wireHostSchemeFloat() {
        if (!mineSchemeFloat || mineSchemeFloat.__schemeWired) return;
        mineSchemeFloat.__schemeWired = true;
        mineSchemeFloat.style.touchAction = "manipulation";
        enableHostSchemeFloatDrag(mineSchemeFloat);
        mineSchemeFloat.addEventListener("pointerup", function (e) {
          var tab = mineSchemeFloat.__pressTab;
          mineSchemeFloat.__pressTab = null;
          if (!tab || !mineSchemeFloat.contains(tab)) return;
          var dx = Math.abs(e.clientX - mineSchemeFloat.__pressX);
          var dy = Math.abs(e.clientY - mineSchemeFloat.__pressY);
          if (dx > 10 || dy > 10) return;
          mineSchemeFloat.__switchedByPointer = true;
          requestMineScheme(tab.getAttribute("data-scheme"));
        });
        mineSchemeFloat.addEventListener("click", function (e) {
          if (mineSchemeFloat.__switchedByPointer) {
            mineSchemeFloat.__switchedByPointer = false;
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (mineSchemeFloat.__suppressClick) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          var tab = e.target && e.target.closest && e.target.closest(".mine-scheme-tab");
          if (!tab || !mineSchemeFloat.contains(tab)) return;
          e.preventDefault();
          e.stopPropagation();
          requestMineScheme(tab.getAttribute("data-scheme"));
        });
      }

      function renderMain() {
        var modalHost = document.getElementById("moduleFrame");
        if (modalHost && modalHost.classList.contains("is-modal-cover")) {
          try { modalHost.contentWindow.__analysisCloseModals(); } catch (err) {}
          modalHost.classList.remove("is-modal-cover");
          modalHost.removeAttribute("style");
        }
        setHomeAiFullscreen(false);
        setMgmtOverlayFullscreen(false);
        if (inBeike()) {
          var view = MODULES[state.view] ? state.view : "home";
          beikeHead.hidden = view === "management";
          renderHeadChrome();
          renderButtons();
          placeholder.hidden = true;
          blankPane.hidden = true;
          frame.hidden = false;
          var mod = MODULES[view];
          frame.title = mod.label;
          loadModule(mod);
          watchHomeAiFullscreen();
          watchMgmtOverlayFullscreen();
          setMineSchemeFloatVisible(view === "mine");
          if (view === "mine") {
            wireHostSchemeFloat();
            if (!pendingMineScheme) pendingMineScheme = "b";
            syncMineSchemeTabs(pendingMineScheme);
          } else {
            pendingMineScheme = null;
          }
          setHash(view === "home" ? "" : view);
        } else {
          beikeHead.hidden = true;
          frame.hidden = true;
          blankPane.hidden = true;
          placeholder.hidden = false;
          setMineSchemeFloatVisible(false);
          pendingMineScheme = null;
          setHash("");
        }
      }

      function showHome() {
        state.primary = "教学";
        state.secondaryId = "beike";
        state.view = "home";
        renderPrimary();
        renderSecondary();
        renderMain();
      }

      function showView(view) {
        var coverWrap = document.getElementById("frameWrap");
        if (coverWrap) coverWrap.classList.remove("is-cover");
        document.body.classList.remove("analysis-cover");
        state.primary = "教学";
        state.secondaryId = "beike";
        state.view = MODULES[view] ? view : "home";
        renderPrimary();
        renderSecondary();
        renderMain();
      }

      document.querySelector(".gz-primary").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-primary]");
        if (!btn) return;
        var name = btn.getAttribute("data-primary");
        if (name === "更多") {
          morePanel.hidden = !morePanel.hidden;
          return;
        }
        morePanel.hidden = true;
        state.primary = name;
        if (name === "教学") {
          state.secondaryId = "beike";
        } else {
          state.secondaryId = name;
        }
        renderPrimary();
        renderSecondary();
        renderMain();
      });

      document.getElementById("secondaryNav").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-sec-id]");
        if (!btn) return;
        state.secondaryId = btn.getAttribute("data-sec-id");
        renderSecondary();
        renderMain();
      });

      var analysisDrop = document.getElementById("analysisDrop");
      var analysisBtn = document.querySelector('#analysisWrap [data-view="analysis"]');
      state.analysisView = state.analysisView || "lead";

      function closeAnalysisDrop() {
        if (!analysisDrop) return;
        analysisDrop.hidden = true;
        if (analysisBtn) analysisBtn.setAttribute("aria-expanded", "false");
      }

      function sendAnalysisView() {
        if (state.view !== "analysis") return;
        try {
          var win = frame.contentWindow;
          if (win && win.postMessage) win.postMessage({ type: "beike-analysis-view", view: state.analysisView || "lead" }, "*");
        } catch (err) {}
      }

      function markAnalysisItems() {
        if (!analysisDrop) return;
        analysisDrop.querySelectorAll("[data-analysis-view]").forEach(function (btn) {
          btn.classList.toggle("is-on", state.view === "analysis" && btn.getAttribute("data-analysis-view") === state.analysisView);
        });
      }

      document.getElementById("beikeTabs").addEventListener("click", function (e) {
        var analysisItem = e.target.closest("[data-analysis-view]");
        if (analysisItem) {
          state.analysisView = analysisItem.getAttribute("data-analysis-view");
          closeAnalysisDrop();
          showView("analysis");
          markAnalysisItems();
          sendAnalysisView();
          setTimeout(sendAnalysisView, 80);
          return;
        }
        var tab = e.target.closest("[data-view]");
        if (!tab) return;
        if (tab.getAttribute("data-view") === "analysis") {
          var open = analysisDrop && analysisDrop.hidden;
          closeAnalysisDrop();
          if (analysisDrop) analysisDrop.hidden = !open;
          if (analysisBtn) analysisBtn.setAttribute("aria-expanded", open ? "true" : "false");
          markAnalysisItems();
          return;
        }
        closeAnalysisDrop();
        showView(tab.getAttribute("data-view"));
      });

      document.addEventListener("click", function (e) {
        if (!analysisDrop || analysisDrop.hidden) return;
        if (e.target.closest("#analysisWrap")) return;
        closeAnalysisDrop();
      });

      document.getElementById("pageTitle").addEventListener("click", function () {
        showHome();
      });
      document.getElementById("pageTitle").style.cursor = "pointer";

      document.getElementById("btnBell").addEventListener("click", function () {
        toast("暂无新通知");
      });
      document.getElementById("btnDownload").addEventListener("click", function () {
        toast("下载中心稍后接入");
      });
      document.getElementById("btnUser").addEventListener("click", function () {
        toast("当前用户：宏宇");
      });
      document.getElementById("searchBox").addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          var q = e.target.value.trim();
          toast(q ? "搜索「" + q + "」稍后接入" : "请输入课表或功能关键词");
        }
      });

      morePanel.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-more]");
        if (!btn) return;
        morePanel.hidden = true;
        toast(btn.getAttribute("data-more") + "稍后接入");
      });

      document.addEventListener("click", function (e) {
        if (morePanel.hidden) return;
        if (e.target.closest("#morePanel") || e.target.closest("#btnMore")) return;
        morePanel.hidden = true;
      });

      window.addEventListener("hashchange", function () {
        showView(parseHash());
      });

      var aiFullMask = document.getElementById("aiFullMask");
      var aiFullFrame = document.getElementById("aiFullFrame");

      function openAiFull() {
        aiFullMask.classList.add("is-open");
        aiFullMask.setAttribute("aria-hidden", "false");
        var html = moduleDoc("home");
        if (html && aiFullFrame.getAttribute("data-doc") !== "home") {
          aiFullFrame.setAttribute("data-doc", "home");
          aiFullFrame.srcdoc = html;
        } else if (html && !aiFullFrame.srcdoc) {
          aiFullFrame.srcdoc = html;
        }
      }

      function closeAiFull() {
        aiFullMask.classList.remove("is-open");
        aiFullMask.setAttribute("aria-hidden", "true");
        aiFullFrame.removeAttribute("srcdoc");
        aiFullFrame.removeAttribute("data-doc");
      }

      document.getElementById("aiFullClose").addEventListener("click", closeAiFull);
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && aiFullMask.classList.contains("is-open")) closeAiFull();
      });

      var pageVeil = document.getElementById("pageVeil");
      var veilCount = 0;
      function openPageVeil() {
        veilCount += 1;
        pageVeil.classList.add("is-open");
        pageVeil.setAttribute("aria-hidden", "false");
      }
      function closePageVeil() {
        veilCount = Math.max(0, veilCount - 1);
        if (veilCount > 0) return;
        pageVeil.classList.remove("is-open");
        pageVeil.setAttribute("aria-hidden", "true");
      }
      function forceClosePageVeil() {
        veilCount = 0;
        pageVeil.classList.remove("is-open");
        pageVeil.setAttribute("aria-hidden", "true");
      }

      window.addEventListener("message", function (e) {
        var data = e.data || {};
        if (!data || !data.type) return;
        if (data.type === "beike-ai-open") openAiFull();
        if (data.type === "beike-ai-close") closeAiFull();
        if (data.type === "beike-veil-open") openPageVeil();
        if (data.type === "beike-veil-close") closePageVeil();
        if (data.type === "beike-veil-force-close") forceClosePageVeil();
        if (data.type === "beike-analysis-cover-open" || data.type === "beike-analysis-cover-close") {
          var coverOn = data.type === "beike-analysis-cover-open";
          var coverWrap = document.getElementById("frameWrap");
          if (coverWrap) coverWrap.classList.toggle("is-cover", coverOn);
          document.body.classList.toggle("analysis-cover", coverOn);
        }
        if (data.type === "beike-nav" && data.view) showView(data.view);
        if (data.type === "beike-mine-open-lesson") {
          pendingMineLesson = data;
          closeAiFull();
          forceClosePageVeil();
          showView("mine");
          setHash("mine");
          sendMineLesson(data);
          setTimeout(function () { sendMineLesson(pendingMineLesson); }, 280);
        }
        if (data.type === "beike-scheme-changed") {
          pendingMineScheme = data.scheme === "b" ? "b" : "a";
          syncMineSchemeTabs(pendingMineScheme);
        }
      });

      showView(parseHash());
    })();
