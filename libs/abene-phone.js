/* Genius Raros — adaptation téléphone (navigation, menus, zoom page). N’altère pas le bureau.
   Fix #7: Arquivo mobile — historique Retour (aperçu→fichiers→dossiers), chrome ouvert.
   Word phone UX: caret + clavier virtuel, barre outils si friso replié, status ≤44px (CSS), zoom/scroll. */
(function () {
    var MQ = '(max-width: 820px), (max-width: 960px) and (pointer: coarse), (max-width: 960px) and (max-height: 480px) and (orientation: landscape)';
    var userZoomed = false;
    var origSetZoom = null;
    var lastViewportWidth = 0;
    var ribbonTouched = false;
    var ribbonCollapsedByKb = false;
    var caretTimer = null;
    var lastKbOpen = false;

    function isPhone() {
        try { return window.matchMedia(MQ).matches; } catch (e) { return window.innerWidth <= 820; }
    }
    function pageW() {
        if (typeof getPageWidth === 'function') return getPageWidth();
        if (window.PageGeometry) return window.PageGeometry.width;
        var ed = document.getElementById('editor');
        return (ed && ed.offsetWidth) || 794;
    }
    function visSize() {
        var vv = window.visualViewport;
        return {
            w: (vv && vv.width) || window.innerWidth,
            h: (vv && vv.height) || window.innerHeight,
            dx: (vv && vv.offsetLeft) || 0,
            dy: (vv && vv.offsetTop) || 0
        };
    }
    function markPhone() {
        var on = isPhone();
        document.body.classList.toggle('abene-phone', on);
        var slider = document.getElementById('zoomSlider');
        if (slider) {
            slider.min = '30';
            slider.max = '200';
        }
        return on;
    }
    function removePhoneSizer() {
        var el = document.getElementById('abenePhoneSizer');
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    function sizerEl() {
        var area = document.getElementById('editorArea');
        if (!area) return null;
        if (document.body.classList.contains('abene-excel-mode')) {
            removePhoneSizer();
            return null;
        }
        var el = document.getElementById('abenePhoneSizer');
        if (!el) {
            el = document.createElement('div');
            el.id = 'abenePhoneSizer';
            el.setAttribute('aria-hidden', 'true');
            el.style.cssText = 'pointer-events:none;flex-shrink:0;visibility:hidden;';
            area.appendChild(el);
        }
        return el;
    }
    function layoutPhoneZoom() {
        var box = document.getElementById('pageContainer');
        var area = document.getElementById('editorArea');
        var sizer = document.getElementById('abenePhoneSizer');
        if (!box || !area) return;
        var z = ((window.abene && window.abene.currentZoom) || 100) / 100;
        if (document.body.classList.contains('abene-excel-mode')) {
            removePhoneSizer();
            box.style.position = '';
            box.style.left = '';
            box.style.top = '';
            box.style.transformOrigin = 'top center';
            return;
        }
        if (!document.body.classList.contains('abene-phone') || document.body.classList.contains('abene-printing')) {
            box.style.position = '';
            box.style.left = '';
            box.style.top = '';
            box.style.transformOrigin = 'top center';
            if (sizer && sizer.parentNode) sizer.parentNode.removeChild(sizer);
            return;
        }
        sizer = sizerEl();
        box.style.transformOrigin = 'top left';
        box.style.position = 'absolute';
        box.style.left = '8px';
        box.style.top = '8px';
        var w = pageW();
        var h = Math.max(box.scrollHeight, box.offsetHeight, 1);
        if (sizer) {
            sizer.style.width = Math.ceil(w * z + 16) + 'px';
            sizer.style.height = Math.ceil(h * z + 16) + 'px';
        }
    }
    function zoomFrozen() {
        return !!(window._abeneFreezeZoom || (document.body && document.body.classList.contains('abene-printing')));
    }
    function fitPageToPhone(force) {
        if (zoomFrozen()) return;
        if (!markPhone()) {
            layoutPhoneZoom();
            return;
        }
        if (!force && userZoomed) {
            layoutPhoneZoom();
            return;
        }
        var area = document.getElementById('editorArea');
        if (!area) return;
        if (document.body.classList.contains('abene-web-layout')) {
            /* "Texto grande": text at its real size across the phone width. */
            userZoomed = false;
            if (typeof window.setZoom === 'function') window.setZoom(100);
            return;
        }
        var avail = Math.max(180, area.clientWidth - 16);
        var pct = Math.max(30, Math.min(100, Math.floor((avail / pageW()) * 100)));
        userZoomed = false;
        if (typeof window.setZoom === 'function') window.setZoom(pct);
        else layoutPhoneZoom();
    }
    function syncPhoneViewBtn() {
        var b = document.getElementById('phoneViewToggle');
        if (!b) return;
        var web = document.body.classList.contains('abene-web-layout');
        var tr = function (k, d) { return (typeof window.t === 'function' && window.t(k) && window.t(k) !== k) ? window.t(k) : d; };
        b.textContent = web ? ('📄 ' + tr('phoneViewPage', 'Página')) : ('Aa ' + tr('phoneViewText', 'Texto grande'));
    }
    function clampEl(el) {
        if (!el || el.id === 'abeneExportRoot') return;
        var style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return;
        if (!el.classList.contains('visible') && style.display !== 'flex' && style.display !== 'block') return;
        var pad = 8;
        var v = visSize();
        el.style.maxWidth = Math.max(160, v.w - pad * 2) + 'px';
        el.style.maxHeight = Math.max(120, v.h - pad * 2) + 'px';
        el.style.overflowY = 'auto';
        var r = el.getBoundingClientRect();
        var left = r.left;
        var top = r.top;
        if (r.right > v.w - pad) left = Math.max(pad, v.w - r.width - pad);
        if (left < pad) left = pad;
        if (r.bottom > v.h - pad) top = Math.max(pad, v.h - r.height - pad);
        if (top < pad) top = pad;
        if (el.style.position === 'fixed' || style.position === 'fixed' || style.position === 'absolute') {
            el.style.left = left + 'px';
            el.style.top = top + 'px';
            el.style.right = 'auto';
        }
    }
    function clampOpenUi() {
        if (!document.body.classList.contains('abene-phone')) return;
        ['fileMenu', 'ribbonFlyout', 'tableSizePicker', 'miniToolbar'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el && el.classList.contains('visible')) clampEl(el);
        });
        document.querySelectorAll('.dropdown-menu.visible, .ribbon-flyout.visible, .table-size-picker.visible, .mini-toolbar.visible').forEach(clampEl);
        document.querySelectorAll('.modal-overlay.visible .modal').forEach(function (box) {
            box.style.maxHeight = Math.max(160, visSize().h - 12) + 'px';
        });
    }
    function placeSheetMenu(menu, ev) {
        if (!menu) return;
        menu.classList.add('visible');
        if (!document.body.classList.contains('abene-phone') && !isPhone()) return false;
        var v = visSize();
        var kb = 0;
        try { kb = parseFloat(getComputedStyle(document.body).getPropertyValue('--abene-kb')) || 0; } catch (e) {}
        var gap = Math.max(8, window.innerHeight - (v.dy + v.h) + 8, kb);
        menu.style.left = '8px';
        menu.style.right = '8px';
        menu.style.width = 'auto';
        menu.style.top = 'auto';
        menu.style.bottom = gap + 'px';
        menu.style.maxHeight = Math.max(140, Math.min(v.h * 0.7, v.h - 16)) + 'px';
        menu.style.overflowY = 'auto';
        return true;
    }
    function bindLongPress(el, handler) {
        if (!el || el._abeneLp) return;
        el._abeneLp = true;
        var timer, sx, sy, fired;
        function clear() { clearTimeout(timer); timer = null; }
        el.addEventListener('touchstart', function (e) {
            if (!document.body.classList.contains('abene-phone')) return;
            var t = e.touches && e.touches[0];
            if (!t) return;
            sx = t.clientX; sy = t.clientY; fired = false;
            timer = setTimeout(function () {
                fired = true;
                handler({
                    clientX: sx, clientY: sy, target: e.target,
                    preventDefault: function () {}, stopPropagation: function () {}
                });
            }, 520);
        }, { passive: true });
        el.addEventListener('touchmove', function (e) {
            var t = e.touches && e.touches[0];
            if (!t || Math.hypot(t.clientX - sx, t.clientY - sy) > 14) clear();
        }, { passive: true });
        el.addEventListener('touchend', function (e) {
            if (fired) e.preventDefault();
            clear();
        });
        el.addEventListener('touchcancel', clear);
    }
    function wrapZoom() {
        if (typeof window.setZoom !== 'function' || window.setZoom._abenePhone) return;
        origSetZoom = window.setZoom;
        window.setZoom = function (val) {
            if (zoomFrozen()) return;
            var n = parseInt(val, 10);
            if (document.body.classList.contains('abene-phone')) n = Math.max(30, Math.min(200, n));
            origSetZoom(n);
            layoutPhoneZoom();
        };
        window.setZoom._abenePhone = true;
        var zin = window.zoomIn;
        var zout = window.zoomOut;
        var zreset = window.zoomReset;
        window.zoomIn = function () {
            userZoomed = true;
            var cur = (window.abene && window.abene.currentZoom) || 100;
            window.setZoom(Math.min(200, cur + 10));
        };
        window.zoomOut = function () {
            userZoomed = true;
            var min = document.body.classList.contains('abene-phone') ? 30 : 50;
            var cur = (window.abene && window.abene.currentZoom) || 100;
            window.setZoom(Math.max(min, cur - 10));
        };
        window.zoomReset = function () {
            userZoomed = true;
            if (document.body.classList.contains('abene-phone')) fitPageToPhone(true);
            else if (zreset) zreset();
            else window.setZoom(100);
        };
        if (typeof zin === 'function') window.zoomIn._orig = zin;
        if (typeof zout === 'function') window.zoomOut._orig = zout;
        var slider = document.getElementById('zoomSlider');
        if (slider && !slider._abenePhone) {
            slider.addEventListener('input', function () { userZoomed = true; });
            slider._abenePhone = true;
        }
        if (typeof window.refreshPagination === 'function' && !window.refreshPagination._abenePhone) {
            var rp = window.refreshPagination;
            window.refreshPagination = function () {
                var out = rp.apply(this, arguments);
                layoutPhoneZoom();
                return out;
            };
            window.refreshPagination._abenePhone = true;
        }
    }
    function wrapFileMenu() {
        if (typeof window.showFileMenu !== 'function' || window.showFileMenu._abenePhone) return;
        var orig = window.showFileMenu;
        window.showFileMenu = function (e) {
            orig(e);
            if (document.body.classList.contains('abene-phone')) {
                var menu = document.getElementById('fileMenu');
                if (menu) {
                    menu.style.left = '8px';
                    menu.style.right = '8px';
                    menu.style.width = 'auto';
                    clampEl(menu);
                }
            }
        };
        window.showFileMenu._abenePhone = true;
    }
    function scrollActiveNav() {
        if (!document.body.classList.contains('abene-phone')) return;
        var btn = document.querySelector('.menu-tabs button.active, .menu-tabs button[aria-selected="true"]');
        if (btn && btn.scrollIntoView) {
            try { btn.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
        }
        var tab = document.querySelector('.ribbon-tab-content.active');
        if (tab) {
            try { tab.scrollLeft = 0; } catch (e2) {}
        }
    }
    function wrapSwitchTab() {
        if (typeof window.switchTab !== 'function' || window.switchTab._abenePhoneNav) return;
        var orig = window.switchTab;
        window.switchTab = function (name) {
            if (document.body.classList.contains('abene-phone')) {
                ribbonTouched = true;
                document.body.classList.remove('abene-ribbon-collapsed');
            }
            var out = orig.apply(this, arguments);
            scrollActiveNav();
            syncPhoneWordBar();
            return out;
        };
        window.switchTab._abenePhoneNav = true;
    }
    function wrapRibbonToggle() {
        if (typeof window.toggleRibbonCollapse !== 'function' || window.toggleRibbonCollapse._abenePhone) return;
        var orig = window.toggleRibbonCollapse;
        window.toggleRibbonCollapse = function () {
            if (document.body.classList.contains('abene-phone')) {
                ribbonTouched = true;
                ribbonCollapsedByKb = false;
            }
            var out = orig.apply(this, arguments);
            syncPhoneWordBar();
            return out;
        };
        window.toggleRibbonCollapse._abenePhone = true;
    }
    function wrapExcelMode() {
        var ent = window.abeneExcelEnter;
        if (typeof ent === 'function' && !ent._abenePhone) {
            window.abeneExcelEnter = function () {
                var out = ent.apply(this, arguments);
                layoutPhoneZoom();
                syncPhoneWordBar();
                return out;
            };
            window.abeneExcelEnter._abenePhone = true;
        }
        var lv = window.abeneExcelLeave;
        if (typeof lv === 'function' && !lv._abenePhone) {
            window.abeneExcelLeave = function () {
                var out = lv.apply(this, arguments);
                layoutPhoneZoom();
                syncPhoneWordBar();
                return out;
            };
            window.abeneExcelLeave._abenePhone = true;
        }
    }
    function onKb() {
        if (!document.body.classList.contains('abene-phone')) {
            document.body.classList.remove('abene-kb-open');
            document.body.style.removeProperty('--abene-kb');
            var barOff = document.querySelector('.status-bar');
            if (barOff) barOff.style.marginBottom = '';
            lastKbOpen = false;
            return;
        }
        var vv = window.visualViewport;
        if (!vv) return;
        var kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        document.body.style.setProperty('--abene-kb', kb + 'px');
        var open = kb > 80;
        document.body.classList.toggle('abene-kb-open', open);
        var bar = document.querySelector('.status-bar');
        if (bar) bar.style.marginBottom = open ? kb + 'px' : '';
        /* Collapse ribbon while typing to free editor height; restore when KB closes if we collapsed it. */
        if (open && !lastKbOpen) {
            if (!document.body.classList.contains('abene-ribbon-collapsed')) {
                document.body.classList.add('abene-ribbon-collapsed');
                ribbonCollapsedByKb = true;
            }
            syncPhoneWordBar();
            scheduleCaretVisible(60);
        } else if (!open && lastKbOpen) {
            if (ribbonCollapsedByKb && !ribbonTouched) {
                document.body.classList.remove('abene-ribbon-collapsed');
            }
            ribbonCollapsedByKb = false;
            syncPhoneWordBar();
        } else if (open) {
            scheduleCaretVisible(40);
        }
        lastKbOpen = open;
        clampOpenUi();
    }

    function scheduleCaretVisible(delay) {
        if (caretTimer) clearTimeout(caretTimer);
        caretTimer = setTimeout(function () {
            caretTimer = null;
            ensureCaretVisible();
        }, delay == null ? 50 : delay);
    }

    function ensureCaretVisible() {
        if (!document.body.classList.contains('abene-phone')) return;
        if (document.body.classList.contains('abene-excel-mode')) return;
        if (isArqOpen()) return;
        var area = document.getElementById('editorArea');
        var editor = document.getElementById('editor');
        if (!area || !editor) return;
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var node = sel.focusNode || sel.anchorNode;
        if (!node || !editor.contains(node.nodeType === 1 ? node : node.parentNode)) return;
        var range;
        try { range = sel.getRangeAt(0).cloneRange(); } catch (e) { return; }
        var rect = range.getBoundingClientRect();
        if ((!rect || (!rect.height && !rect.width)) && typeof range.getClientRects === 'function') {
            var rects = range.getClientRects();
            if (rects && rects.length) rect = rects[rects.length - 1];
        }
        if (!rect || (!rect.top && !rect.bottom && !rect.height)) return;
        var a = area.getBoundingClientRect();
        var vv = window.visualViewport;
        var viewBottom = vv ? (vv.offsetTop + vv.height) : window.innerHeight;
        var visibleBottom = Math.min(a.bottom, viewBottom) - 12;
        var visibleTop = a.top + 10;
        var y = rect.bottom || rect.top;
        if (y > visibleBottom) {
            area.scrollTop += (y - visibleBottom + 28);
        } else if (rect.top < visibleTop) {
            area.scrollTop = Math.max(0, area.scrollTop - (visibleTop - rect.top + 12));
        }
        /* Mild horizontal keep-in-view when zoomed past fit width */
        var x = rect.left;
        if (x < a.left + 6) area.scrollLeft = Math.max(0, area.scrollLeft - (a.left + 6 - x));
        else if (rect.right > a.right - 6) area.scrollLeft += (rect.right - (a.right - 6));
    }

    function syncPhoneWordBar() {
        var bar = document.getElementById('abenePhoneWordBar');
        var phone = document.body.classList.contains('abene-phone') || isPhone();
        var hide = !phone || document.body.classList.contains('abene-excel-mode') || isArqOpen();
        if (hide) {
            if (bar) bar.hidden = true;
            return;
        }
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'abenePhoneWordBar';
            bar.className = 'abene-phone-word-bar';
            bar.setAttribute('role', 'toolbar');
            bar.setAttribute('aria-label', 'Word téléphone');
            bar.innerHTML =
                '<button type="button" data-act="ribbon" title="Friso">⌃ Friso</button>' +
                '<button type="button" data-act="break" title="Quebra de página">📃 Quebra</button>' +
                '<button type="button" data-act="fit" title="Ajustar zoom">⊡ Zoom</button>' +
                '<button type="button" data-act="file" title="Ficheiro — Guardar / Export / Arquivo">📁 Ficheiro</button>';
            bar.addEventListener('click', function (ev) {
                var btn = ev.target && ev.target.closest && ev.target.closest('button[data-act]');
                if (!btn) return;
                ev.preventDefault();
                var act = btn.getAttribute('data-act');
                if (act === 'ribbon') {
                    ribbonTouched = true;
                    ribbonCollapsedByKb = false;
                    if (typeof window.toggleRibbonCollapse === 'function') window.toggleRibbonCollapse();
                    setTimeout(syncPhoneWordBar, 0);
                } else if (act === 'break') {
                    if (typeof window.insertPageBreak === 'function') window.insertPageBreak();
                    else if (typeof window.abeneInsertPageBreak === 'function') window.abeneInsertPageBreak();
                    scheduleCaretVisible(120);
                } else if (act === 'fit') {
                    userZoomed = false;
                    fitPageToPhone(true);
                } else if (act === 'file') {
                    var fe = document.getElementById('btnFile');
                    if (typeof window.showFileMenu === 'function' && fe) {
                        window.showFileMenu({
                            stopPropagation: function () {},
                            preventDefault: function () {},
                            currentTarget: fe,
                            target: fe
                        });
                    }
                }
            });
            var sb = document.querySelector('.status-bar');
            if (sb && sb.parentNode) sb.parentNode.insertBefore(bar, sb);
            else document.body.appendChild(bar);
        }
        var show = document.body.classList.contains('abene-ribbon-collapsed') ||
            document.body.classList.contains('abene-kb-open');
        bar.hidden = !show;
        bar.setAttribute('aria-hidden', show ? 'false' : 'true');
        var ribBtn = bar.querySelector('button[data-act="ribbon"]');
        if (ribBtn) {
            var collapsed = document.body.classList.contains('abene-ribbon-collapsed');
            ribBtn.textContent = collapsed ? '▾ Friso' : '⌃ Friso';
            ribBtn.title = collapsed ? 'Mostrar friso' : 'Ocultar friso';
        }
    }

    function bindEditorCaret() {
        var editor = document.getElementById('editor');
        if (!editor || editor._abenePhoneCaret) return;
        editor._abenePhoneCaret = true;
        ['focusin', 'keyup', 'input'].forEach(function (evt) {
            editor.addEventListener(evt, function () {
                if (!document.body.classList.contains('abene-phone')) return;
                scheduleCaretVisible(evt === 'input' ? 30 : 50);
            }, { passive: true });
        });
        document.addEventListener('selectionchange', function () {
            if (!document.body.classList.contains('abene-phone')) return;
            if (document.activeElement !== editor && !(editor.contains && editor.contains(document.activeElement))) {
                var sel = window.getSelection();
                if (!sel || !sel.anchorNode || !editor.contains(sel.anchorNode)) return;
            }
            scheduleCaretVisible(80);
        });
    }
    function isArqOpen() {
        var el = document.getElementById('arqOverlay');
        return !!(el && el.classList.contains('open'));
    }
    function syncArqOpenClass() {
        var open = isArqOpen();
        document.body.classList.toggle('abene-arq-open', open);
        try {
            document.documentElement.style.overflow = (open && isPhone()) ? 'hidden' : '';
        } catch (e) {}
    }
    function onArqOpen(mobile) {
        syncArqOpenClass();
        if (mobile || isPhone()) {
            try {
                if (!history.state || !history.state.abeneArq) {
                    history.pushState({ abeneArq: true, root: true }, '');
                }
            } catch (e) {}
            layoutPhoneZoom();
            syncPhoneWordBar();
        }
    }
    function onArqClose() {
        syncArqOpenClass();
        layoutPhoneZoom();
        syncPhoneWordBar();
    }
    function onArqPane(pane, mobile) {
        /* Pane changes are handled inside abene-arquivo (tabs + Voltar). */
        if ((mobile || isPhone()) && isArqOpen()) layoutPhoneZoom();
    }
    function onPopState(ev) {
        if (!isPhone() || !isArqOpen()) return;
        /* Hardware/browser back: step preview→files→folders, then close. */
        if (typeof window.abeneArquivoMobileBack === 'function' && window.abeneArquivoMobileBack()) {
            try { history.pushState({ abeneArq: true }, ''); } catch (e) {}
            return;
        }
        if (typeof window.closeArquivoWindow === 'function') window.closeArquivoWindow();
    }
    function watchArquivoOverlay() {
        var boot = function () {
            var el = document.getElementById('arqOverlay');
            if (!el || el._abenePhoneWatch) return !!el;
            el._abenePhoneWatch = true;
            if (window.MutationObserver) {
                new MutationObserver(function () {
                    syncArqOpenClass();
                    if (isArqOpen() && isPhone()) layoutPhoneZoom();
                    syncPhoneWordBar();
                }).observe(el, { attributes: true, attributeFilter: ['class'] });
            }
            return true;
        };
        if (!boot()) {
            setTimeout(boot, 400);
            setTimeout(boot, 1200);
        }
    }
    function bind() {
        markPhone();

        lastViewportWidth = visSize().w;
        if (isPhone()) {
            var savedRibbon = null;
            try { savedRibbon = localStorage.getItem('abeneRibbonCollapsed'); } catch (e) {}
            if (visSize().h <= 480 || (savedRibbon === null && visSize().h <= 740)) {
                document.body.classList.add('abene-ribbon-collapsed');
            }
        }
        wrapZoom();
        wrapFileMenu();
        wrapExcelMode();
        wrapSwitchTab();
        wrapRibbonToggle();
        setTimeout(wrapSwitchTab, 80);
        fitPageToPhone(false);
        scrollActiveNav();
        bindEditorCaret();
        syncPhoneWordBar();
        onKb();
        bindLongPress(document.getElementById('editor'), function (ev) {
            if (typeof window.showContextMenu === 'function') {
                ev.preventDefault();
                window.showContextMenu(ev);
            }
        });
        bindLongPress(document.getElementById('excelGrid'), function (ev) {
            var td = ev.target && ev.target.closest && ev.target.closest('.xl-cell');
            if (td && typeof window.abeneExcelOpenCellMenu === 'function') {
                window.abeneExcelOpenCellMenu(Number(td.getAttribute('data-c')), Number(td.getAttribute('data-r')), ev);
            }
        });
        if (window.matchMedia) {
            var mql = window.matchMedia(MQ);
            var onMq = function () {
                if (zoomFrozen()) return;
                if (!isPhone()) {
                    markPhone();
                    layoutPhoneZoom();
                    return;
                }
                userZoomed = false;
                fitPageToPhone(true);
            };
            if (mql.addEventListener) mql.addEventListener('change', onMq);
            else if (mql.addListener) mql.addListener(onMq);
        }
        window.addEventListener('orientationchange', function () {
            if (zoomFrozen()) return;
            userZoomed = false;
            setTimeout(function () {
                if (isPhone() && visSize().h <= 480 && !ribbonTouched) {
                    document.body.classList.add('abene-ribbon-collapsed');
                }
                fitPageToPhone(true);
                scrollActiveNav();
                syncPhoneWordBar();
            }, 180);
        });
        window.addEventListener('resize', function () {
            if (zoomFrozen()) return;
            markPhone();
            var nextWidth = visSize().w;
            if (document.body.classList.contains('abene-phone') && visSize().h <= 480 && !ribbonTouched) {
                document.body.classList.add('abene-ribbon-collapsed');
            }
            if (document.body.classList.contains('abene-phone') && !userZoomed && Math.abs(nextWidth - lastViewportWidth) > 8) {
                fitPageToPhone(true);
            } else {
                layoutPhoneZoom();
            }
            lastViewportWidth = nextWidth;
            clampOpenUi();
            syncPhoneWordBar();
        });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', onKb);
            window.visualViewport.addEventListener('scroll', onKb);
        }
        window.abeneEnsureCaretVisible = ensureCaretVisible;
        window.abenePlaceSheetMenu = placeSheetMenu;
        window.abeneIsPhone = function () { return document.body.classList.contains('abene-phone') || isPhone(); };
        window.abeneLayoutPhoneZoom = layoutPhoneZoom;
        var fly = document.getElementById('ribbonFlyout');
        if (fly && window.MutationObserver) {
            new MutationObserver(function () { clampOpenUi(); }).observe(fly, { attributes: true, attributeFilter: ['class', 'style'] });
        }
        document.addEventListener('click', function () {
            setTimeout(clampOpenUi, 0);
        }, true);
        requestAnimationFrame(function () {
            setTimeout(function () { fitPageToPhone(false); }, 80);
        });
        if (typeof window.setViewMode === 'function' && !window.setViewMode._abenePhone) {
            var origView = window.setViewMode;
            window.setViewMode = function (mode) {
                var out = origView.apply(this, arguments);
                if (document.body.classList.contains('abene-phone')) {
                    setTimeout(function () { fitPageToPhone(true); syncPhoneViewBtn(); }, 30);
                }
                return out;
            };
            window.setViewMode._abenePhone = true;
        }
        /* PDF, Word, print and Google Docs always use the faithful page layout:
           leave "Texto grande" first, let pagination settle, then export. */
        ['exportPDF', 'exportDocx', 'printDocument', 'abeneSendToGoogleDocs', 'abeneOpenInGoogleDocs'].forEach(function (name) {
            var fn = window[name];
            if (typeof fn !== 'function' || fn._abenePhonePrint) return;
            var wrapped = function () {
                var self = this;
                var args = arguments;
                if (!document.body.classList.contains('abene-web-layout')) return fn.apply(self, args);
                if (typeof window.setViewMode === 'function') window.setViewMode('print');
                return new Promise(function (resolve) {
                    setTimeout(function () {
                        try { resolve(fn.apply(self, args)); } catch (e) { resolve(null); }
                    }, 700);
                });
            };
            wrapped._abenePhonePrint = true;
            Object.keys(fn).forEach(function (k) { try { wrapped[k] = fn[k]; } catch (eK) {} });
            window[name] = wrapped;
        });
        window.abeneTogglePhoneView = function () {
            var web = document.body.classList.contains('abene-web-layout');
            if (typeof window.setViewMode === 'function') window.setViewMode(web ? 'print' : 'web');
        };
        syncPhoneViewBtn();
        window.abeneArquivoOnOpen = onArqOpen;
        window.abeneArquivoOnClose = onArqClose;
        window.abeneArquivoOnMobilePane = onArqPane;
        window.addEventListener('popstate', onPopState);
        watchArquivoOverlay();
        syncArqOpenClass();
    }
    window.abenePlaceSheetMenu = placeSheetMenu;
    window.abeneIsPhone = function () { return document.body.classList.contains('abene-phone') || isPhone(); };
    window.abeneLayoutPhoneZoom = layoutPhoneZoom;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();
})();
