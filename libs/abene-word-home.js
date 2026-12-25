/* Genius Raros — moteur Accueil / Police / Paragraphe / Règle (Word 2013+) */
(function () {
    var DPI = (window.PageGeometry && window.PageGeometry.dpi) || 96;
    var PX_CM = DPI / 2.54;
    var WORD_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
    var formatPainterLocked = false;
    var currentTabStops = [];
    var lastIndent = { first: 0, left: 0, right: 0 };
    var lastIndentBlock = null;
    var PAGE_SEAM = 40;

    function A() { return window.abene || {}; }
    function tt(key, vars) { return typeof window.t === 'function' ? window.t(key, vars) : key; }
    function ed() { return (A().editor) || document.getElementById('editor'); }
    function runExec(cmd, value) {
        if (window.EditorCommands && window.EditorCommands.useEngine && typeof window.EditorCommands.exec === 'function') {
            return window.EditorCommands.exec(cmd, value);
        }
        var editor = ed();
        if (editor) editor.focus();
        try { return document.execCommand(cmd, false, value == null ? null : value); } catch (e) { return false; }
    }
    function runInsertHTML(html) {
        if (window.EditorCommands && window.EditorCommands.useEngine && typeof window.EditorCommands.insertHTML === 'function') {
            return window.EditorCommands.insertHTML(html);
        }
        try { return document.execCommand('insertHTML', false, html); } catch (e) { return false; }
    }
    function runInsertText(text) {
        if (window.EditorCommands && window.EditorCommands.useEngine && typeof window.EditorCommands.insertText === 'function') {
            return window.EditorCommands.insertText(text);
        }
        try { return document.execCommand('insertText', false, text); } catch (e) { return false; }
    }
    function cm(px) { return (Number(px) || 0) / PX_CM; }
    function px(c) { return Math.round((Number(c) || 0) * PX_CM); }
    function pageW() {
        if (typeof getPageWidth === 'function') return getPageWidth();
        if (window.PageGeometry) return window.PageGeometry.width;
        return (ed() && ed().offsetWidth) || 794;
    }
    function pageH() {
        if (typeof getPageHeight === 'function') return getPageHeight();
        if (window.PageGeometry) return window.PageGeometry.height;
        return 1123;
    }
    function hideFly() {
        var f = document.getElementById('ribbonFlyout');
        if (f) {
            f.classList.remove('visible');
            f.classList.remove('hf-gallery-fly');
        }
        var mini = document.getElementById('miniToolbar');
        if (mini) mini.classList.remove('visible');
    }
    function showFly(ev, html) {
        var f = document.getElementById('ribbonFlyout');
        if (!f) return;
        f.classList.remove('hf-gallery-fly');
        f.innerHTML = html;
        f.classList.add('visible');
        var r = (ev.currentTarget || ev.target).getBoundingClientRect();
        f.style.left = r.left + 'px';
        f.style.top = r.bottom + 'px';
        ev.stopPropagation();
    }
    function getBlock() {
        var sel = window.getSelection();
        if (!sel.rangeCount) return null;
        var n = sel.anchorNode;
        if (n && n.nodeType !== 1) n = n.parentElement;
        if (!n) return null;
        return n.closest('p, h1, h2, h3, h4, h5, h6, blockquote, pre, li, td, th') || n.closest('#editor > *');
    }
    function wrapInline(mutator) {
        var editor = ed();
        editor.focus();
        var sel = window.getSelection();
        if (!sel.rangeCount) return;
        var range = sel.getRangeAt(0);
        var span = document.createElement('span');
        mutator(span);
        if (range.collapsed) {
            span.appendChild(document.createTextNode('\u200b'));
            range.insertNode(span);
        } else {
            /* Selection = the whole text of an existing span (e.g. after a first size change):
               change that span instead of nesting one more around the same text. */
            var host = range.commonAncestorContainer;
            if (host.nodeType === 3) host = host.parentNode;
            var selText = range.toString();
            var target = null;
            while (host && host !== editor && host.tagName === 'SPAN' && !host.classList.length &&
                   host.textContent === selText) {
                target = host;
                host = host.parentNode;
            }
            if (target) {
                for (var ti = 0; ti < span.style.length; ti++) {
                    var tp = span.style[ti];
                    target.style.setProperty(tp, span.style.getPropertyValue(tp));
                }
                Array.prototype.slice.call(target.querySelectorAll('[style]')).forEach(function (el) {
                    for (var tj = 0; tj < span.style.length; tj++) el.style.removeProperty(span.style[tj]);
                    if (!el.getAttribute('style')) el.removeAttribute('style');
                    if (el.tagName === 'SPAN' && !el.attributes.length) {
                        while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el);
                        el.parentNode.removeChild(el);
                    }
                });
                try {
                    var tr = document.createRange();
                    tr.selectNodeContents(target);
                    sel.removeAllRanges();
                    sel.addRange(tr);
                } catch (eT) {}
                if (typeof saveUndoState === 'function') saveUndoState();
                return;
            }
            span.appendChild(range.extractContents());
            /* The new setting must win over the same setting already inside the selection
               (e.g. a second Ctrl+] or a new size wrapped around an older one had no visible
               effect). Strip those properties inside, drop spans left empty, keep the text selected. */
            var props = [];
            for (var pi = 0; pi < span.style.length; pi++) props.push(span.style[pi]);
            Array.prototype.slice.call(span.querySelectorAll('[style]')).forEach(function (el) {
                props.forEach(function (pr) { el.style.removeProperty(pr); });
                if (!el.getAttribute('style')) el.removeAttribute('style');
                if (el.tagName === 'SPAN' && !el.attributes.length) {
                    while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el);
                    el.parentNode.removeChild(el);
                }
            });
            range.insertNode(span);
            try {
                var nr = document.createRange();
                nr.selectNodeContents(span);
                sel.removeAllRanges();
                sel.addRange(nr);
            } catch (eSel) {}
        }
        if (typeof saveUndoState === 'function') saveUndoState();
    }
    function applyToBlocks(fn) {
        var block = getBlock();
        if (!block) return;
        fn(block);
        if (typeof saveUndoState === 'function') saveUndoState();
        if (typeof updateRulerFromSelection === 'function') updateRulerFromSelection();
    }

    window.showPasteMenu = function (ev) {
        showFly(ev,
            '<button type="button" onclick="pasteContent(\'source\')">' + tt('pasteSource') + '</button>' +
            '<button type="button" onclick="pasteContent(\'merge\')">' + tt('pasteMerge') + '</button>' +
            '<button type="button" onclick="pasteContent(\'text\')">' + tt('pasteText') + '</button>' +
            '<button type="button" onclick="pasteContent(\'link\')">' + tt('pasteLink') + '</button>' +
            '<button type="button" onclick="pasteContent(\'formulas\')">' + tt('xlPasteFml') + '</button>'
        );
    };
    function tdFromCaret() {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return null;
        var n = sel.anchorNode;
        if (n && n.nodeType !== 1) n = n.parentElement;
        return n && n.closest ? n.closest('td,th') : null;
    }
    function styleFromTd(td) {
        var cs = td.style || {};
        var ce = { raw: (td.getAttribute('data-raw') != null ? td.getAttribute('data-raw') : (td.innerText || '').replace(/\u00a0/g, ' ')), value: (td.innerText || '').trim() };
        var computed = window.getComputedStyle(td);
        var fw = cs.fontWeight || computed.fontWeight;
        if (fw === 'bold' || Number(fw) >= 700 || td.tagName === 'TH') ce.bold = true;
        if ((cs.fontStyle || computed.fontStyle) === 'italic') ce.italic = true;
        if (String(cs.textDecoration || computed.textDecoration || '').indexOf('underline') >= 0) ce.under = true;
        var bg = cs.backgroundColor || computed.backgroundColor;
        if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') ce.fill = bg;
        if (cs.color || (computed.color && computed.color !== 'rgb(0, 0, 0)')) ce.color = cs.color || computed.color;
        if (cs.textAlign || computed.textAlign) ce.align = cs.textAlign || computed.textAlign;
        var fs = parseFloat(cs.fontSize || computed.fontSize);
        if (fs) ce.size = fs;
        if (cs.fontFamily || computed.fontFamily) ce.font = cs.fontFamily || computed.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
        return ce;
    }
    function applyTdFromCell(td, ce, mode) {
        if (!td || !ce) return;
        var txt;
        if (mode === 'link') {
            txt = ce._link || cellPackValue(ce);
            td.setAttribute('data-abene-xl-link', ce._link || '');
            td.style.color = '#0563c1';
            td.style.textDecoration = 'underline';
        } else if (mode === 'formulas') {
            txt = ce.raw != null ? String(ce.raw) : cellPackValue(ce);
            if (ce.raw) td.setAttribute('data-raw', ce.raw);
        } else if (mode === 'text' || mode === 'val') {
            txt = cellPackValue(ce);
        } else {
            txt = cellPackValue(ce);
            if (ce.raw) td.setAttribute('data-raw', ce.raw);
        }
        if (mode !== 'merge' && mode !== 'text' && mode !== 'val') {
            if (ce.bold) td.style.fontWeight = 'bold'; else td.style.fontWeight = '';
            if (ce.italic) td.style.fontStyle = 'italic';
            if (ce.under) td.style.textDecoration = (td.style.textDecoration || '') + ' underline';
            if (ce.fill) td.style.background = ce.fill;
            if (ce.color && mode !== 'link') td.style.color = ce.color;
            if (ce.align) td.style.textAlign = ce.align;
            if (ce.size) td.style.fontSize = ce.size + 'px';
            if (ce.font) td.style.fontFamily = ce.font;
            if (ce.border) td.style.border = '1px solid ' + (ce.border === true ? '#616161' : ce.border);
        } else if (mode === 'merge') {
            if (ce.bold) td.style.fontWeight = 'bold';
            if (ce.italic) td.style.fontStyle = 'italic';
        }
        td.textContent = txt;
    }
    function cellPackValue(ce) {
        if (!ce) return '';
        if (ce.value != null && String(ce.raw || '').charAt(0) === '=') return String(ce.value);
        if (ce.value != null && ce.value !== '' && ce.raw == null) return String(ce.value);
        return ce.raw != null ? String(ce.raw) : String(ce.value || '');
    }
    function pasteGridIntoWord(pack, mode) {
        var editor = ed();
        if (!editor || !pack || !pack.cells) return false;
        var rows = pack.cells;
        var start = tdFromCaret();
        if (start && start.closest('#editor')) {
            var table = start.closest('table');
            var tr0 = start.closest('tr');
            var r0 = Array.prototype.indexOf.call(table.rows, tr0);
            var c0 = Array.prototype.indexOf.call(tr0.cells, start);
            var r, c, dest;
            for (r = 0; r < rows.length; r++) {
                for (c = 0; c < rows[r].length; c++) {
                    dest = table.rows[r0 + r] && table.rows[r0 + r].cells[c0 + c];
                    if (!dest) continue;
                    var ce = JSON.parse(JSON.stringify(rows[r][c] || {}));
                    if (mode === 'link' && pack.meta && pack.meta.type === 'excel') {
                        var sh = pack.meta.sheet || 'Folha1';
                        if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(sh)) sh = "'" + String(sh).replace(/'/g, "''") + "'";
                        ce._link = '=' + sh + '!$' + colNameWord(pack.meta.c0 + c) + '$' + (pack.meta.r0 + r + 1);
                    }
                    applyTdFromCell(dest, ce, mode);
                }
            }
            if (typeof saveUndoState === 'function') saveUndoState();
            return true;
        }
        var html = buildWordTableHtml(pack, mode);
        editor.focus();
        runInsertHTML(html + '<p></p>');
        if (typeof saveUndoState === 'function') saveUndoState();
        return true;
    }
    function colNameWord(c) {
        var s = '';
        c = Number(c) + 1;
        while (c > 0) { c--; s = String.fromCharCode(65 + (c % 26)) + s; c = Math.floor(c / 26); }
        return s;
    }
    function buildWordTableHtml(pack, mode) {
        var rows = pack.cells || [];
        var html = '<table style="border-collapse:collapse;font-family:Calibri,sans-serif;font-size:11pt;">';
        rows.forEach(function (row, r) {
            html += '<tr>';
            row.forEach(function (ce, c) {
                var st = ['border:1px solid #c8c6c4', 'padding:2px 6px'];
                var txt = cellPackValue(ce);
                var extra = '';
                if (mode === 'link' && pack.meta && pack.meta.type === 'excel') {
                    var sh = pack.meta.sheet || 'Folha1';
                    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(sh)) sh = "'" + String(sh).replace(/'/g, "''") + "'";
                    var linkRef = '=' + sh + '!$' + colNameWord(pack.meta.c0 + c) + '$' + (pack.meta.r0 + r + 1);
                    extra = ' data-abene-xl-link="' + linkRef.replace(/"/g, '&quot;') + '"';
                    st.push('color:#0563c1'); st.push('text-decoration:underline');
                    txt = linkRef;
                } else if (mode === 'formulas') {
                    txt = ce.raw != null ? String(ce.raw) : txt;
                    extra = ce.raw ? ' data-raw="' + String(ce.raw).replace(/"/g, '&quot;') + '"' : '';
                } else if (mode !== 'text' && mode !== 'val' && mode !== 'merge') {
                    if (ce.bold) st.push('font-weight:bold');
                    if (ce.italic) st.push('font-style:italic');
                    if (ce.under) st.push('text-decoration:underline');
                    if (ce.fill) st.push('background:' + ce.fill);
                    if (ce.color) st.push('color:' + ce.color);
                    if (ce.align) st.push('text-align:' + ce.align);
                    if (ce.size) st.push('font-size:' + ce.size + 'px');
                    extra = ce.raw ? ' data-raw="' + String(ce.raw).replace(/"/g, '&quot;') + '"' : '';
                } else if (mode === 'merge') {
                    if (ce.bold) st.push('font-weight:bold');
                    if (ce.italic) st.push('font-style:italic');
                }
                html += '<td style="' + st.join(';') + '"' + extra + '>' + String(txt).replace(/[&<>]/g, function (ch) {
                    return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch];
                }) + '</td>';
            });
            html += '</tr>';
        });
        return html + '</table>';
    }
    window.abeneCaptureWordCopy = function () {
        var editor = ed();
        if (!editor) return false;
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return false;
        var n = sel.anchorNode;
        if (n && n.nodeType !== 1) n = n.parentElement;
        var table = n && n.closest ? n.closest('#editor table') : null;
        if (!table) return false;
        var range = sel.getRangeAt(0);
        var cells = [];
        Array.prototype.forEach.call(table.rows, function (tr) {
            var row = [];
            Array.prototype.forEach.call(tr.cells, function (td) {
                var hit = false;
                try { hit = range.intersectsNode(td); } catch (e) { hit = table.contains(td); }
                if (hit) row.push(styleFromTd(td));
            });
            if (row.length) cells.push(row);
        });
        if (!cells.length) return false;
        var pack = { type: 'word-table', cells: cells, meta: { type: 'word-table' } };
        if (typeof window.abeneSetClipPack === 'function') window.abeneSetClipPack(pack);
        else window.abeneClipPack = pack;
        return true;
    };
    window.pasteContent = function (mode) {
        hideFly();
        mode = mode || 'source';
        if (document.body.classList.contains('abene-excel-mode') && typeof window.abeneExcelPaste === 'function') {
            var map = { source: 'all', merge: 'val', text: 'val', val: 'val', link: 'link', formulas: 'formulas' };
            window.abeneExcelPaste(map[mode] || 'all');
            return;
        }
        var pack = (typeof window.abeneGetClipPack === 'function' ? window.abeneGetClipPack() : window.abeneClipPack) || null;
        var editor = ed();
        if (pack && pack.cells && pack.cells.length && !(navigator.clipboard && navigator.clipboard.read)) {
            pasteGridIntoWord(pack, mode);
            return;
        }
        if (navigator.clipboard && navigator.clipboard.read) {
            navigator.clipboard.read().then(async function (items) {
                var htmlItem = items.find(function (e) { return e.types.includes('text/html'); });
                var textItem = items.find(function (e) { return e.types.includes('text/plain'); });
                var html = htmlItem ? await (await htmlItem.getType('text/html')).text() : '';
                var text = textItem ? await (await textItem.getType('text/plain')).text() : '';
                var parsed = typeof window.abeneParseHtmlToCells === 'function' ? window.abeneParseHtmlToCells(html) : null;
                if (parsed && parsed.cells && parsed.cells.length && (mode === 'link' || mode === 'formulas' || tdFromCaret() || /<table/i.test(html))) {
                    pasteGridIntoWord(parsed, mode);
                    return;
                }
                if (pack && pack.cells && pack.cells.length && (mode === 'link' || mode === 'formulas' || tdFromCaret())) {
                    pasteGridIntoWord(pack, mode);
                    return;
                }
                if (mode === 'text' || (!html && text)) {
                    runInsertText(text || '');
                } else if (mode === 'merge' && html) {
                    var tmp = document.createElement('div');
                    tmp.innerHTML = html;
                    tmp.querySelectorAll('*').forEach(function (node) {
                        node.removeAttribute('class');
                        node.removeAttribute('id');
                        var keep = '';
                        if (node.style.fontWeight === 'bold' || node.tagName === 'B' || node.tagName === 'STRONG') keep += 'font-weight:bold;';
                        if (node.style.fontStyle === 'italic' || node.tagName === 'I' || node.tagName === 'EM') keep += 'font-style:italic;';
                        node.removeAttribute('style');
                        if (keep) node.setAttribute('style', keep);
                    });
                    runInsertHTML(tmp.innerHTML);
                } else if (typeof insertClipboardHTML === 'function') {
                    insertClipboardHTML(html || text);
                } else {
                    runInsertHTML(html || text);
                }
                if (typeof saveUndoState === 'function') saveUndoState();
            }).catch(function () {
                if (pack && pack.cells && pack.cells.length) pasteGridIntoWord(pack, mode);
                else runExec('paste');
            });
            return;
        }
        if (pack && pack.cells && pack.cells.length) { pasteGridIntoWord(pack, mode); return; }
        runExec('paste');
    };
    window.abenePasteWordGrid = function (mode) {
        var pack = (typeof window.abeneGetClipPack === 'function' ? window.abeneGetClipPack() : window.abeneClipPack) || null;
        if (pack && pack.cells && pack.cells.length) return pasteGridIntoWord(pack, mode || 'source');
        return false;
    };

    (function bindWordClip() {
        function onCopy(ev) {
            if (!window.abeneCaptureWordCopy()) return;
            var pack = window.abeneGetClipPack && window.abeneGetClipPack();
            if (!pack || !pack.cells || !ev.clipboardData) return;
            ev.preventDefault();
            var html = window.abeneCellsToHtml ? window.abeneCellsToHtml(pack.cells, pack.meta) : '';
            var text = pack.cells.map(function (row) {
                return row.map(function (ce) { return (ce && (ce.raw || ce.value)) || ''; }).join('\t');
            }).join('\n');
            try {
                ev.clipboardData.setData('text/html', html);
                ev.clipboardData.setData('text/plain', text);
            } catch (e) {}
        }
        function attach() {
            var editor = ed();
            if (!editor || editor._abeneClipBound) return;
            editor._abeneClipBound = true;
            editor.addEventListener('copy', onCopy);
            editor.addEventListener('cut', function (ev) {
                onCopy(ev);
            });
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach);
        else attach();
    })();

    window.formatPainter = function (lock) {
        var sel = window.getSelection();
        if (sel.rangeCount && sel.anchorNode) {
            var el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
            var cs = window.getComputedStyle(el);
            var block = getBlock();
            window.savedFormat = {
                fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
                fontStyle: cs.fontStyle, color: cs.color, backgroundColor: cs.backgroundColor,
                textDecoration: cs.textDecoration,
                textAlign: block ? block.style.textAlign || cs.textAlign : '',
                lineHeight: block ? block.style.lineHeight : '',
                marginLeft: block ? block.style.marginLeft : '',
                textIndent: block ? block.style.textIndent : ''
            };
            window.isFormatPainterActive = true;
            formatPainterLocked = !!lock;
            document.body.style.cursor = 'copy';
            var btn = document.getElementById('btnFormatPainter');
            if (btn) btn.classList.add('active');
        }
    };

    window.changeFontSize = function (val) {
        var n = Number(val);
        if (!n || n < 1) return;
        var inp = document.getElementById('fontSize');
        if (inp) inp.value = String(n);
        wrapInline(function (span) { span.style.fontSize = n + 'pt'; });
    };
    window.stepFontSize = function (delta) {
        var inp = document.getElementById('fontSize');
        var current = Number(inp && inp.value) || 11;
        /* next size of the list above / below the current one (13 -> 14, not 16) */
        var next;
        if (delta > 0) {
            next = WORD_SIZES.find(function (s) { return s > current; });
            if (next === undefined) next = WORD_SIZES[WORD_SIZES.length - 1];
        } else {
            var lower = WORD_SIZES.filter(function (s) { return s < current; });
            next = lower.length ? lower[lower.length - 1] : WORD_SIZES[0];
        }
        window.changeFontSize(next);
    };

    window.changeLineSpacing = function (val) {
        if (val === 'options') { window.openParagraphDialog(); return; }
        applyToBlocks(function (block) {
            if (val === 'exactly') return;
            block.style.lineHeight = String(val || '1.08');
        });
    };

    window.clearFormatting = function () {
        var editor = ed();
        editor.focus();
        runExec('removeFormat');
        runExec('unlink');
        var block = getBlock();
        if (block && block !== editor) {
            block.removeAttribute('style');
            block.removeAttribute('data-abene-style');
            var keep = (block.className || '').split(/\s+/).filter(function (c) {
                return c && !/^abene-/.test(c) && c !== 'selected';
            });
            block.className = keep.join(' ').trim();
            if (/^H[1-6]$/.test(block.tagName) || block.tagName === 'BLOCKQUOTE' || block.tagName === 'PRE') {
                runExec('formatBlock', 'p');
            }
        }
        if (typeof saveUndoState === 'function') saveUndoState();
    };

    var STYLE_DEFS = {
        normal: { tag: 'p', cls: 'abene-normal' },
        nospacing: { tag: 'p', cls: 'abene-nospacing' },
        title: { tag: 'p', cls: 'abene-title' },
        subtitle: { tag: 'p', cls: 'abene-subtitle' },
        h1: { tag: 'h1' }, h2: { tag: 'h2' }, h3: { tag: 'h3' }, h4: { tag: 'h4' },
        h5: { tag: 'h5' }, h6: { tag: 'h6' },
        h7: { tag: 'p', cls: 'abene-h7' }, h8: { tag: 'p', cls: 'abene-h8' }, h9: { tag: 'p', cls: 'abene-h9' },
        quote: { tag: 'blockquote', cls: 'abene-quote' },
        intensequote: { tag: 'blockquote', cls: 'abene-intense-quote' },
        listpara: { tag: 'p', cls: 'abene-list-para' },
        emphasis: { inline: 'abene-emphasis' },
        strong: { inline: 'abene-strong' },
        booktitle: { inline: 'abene-book-title' },
        pre: { tag: 'pre' },
        p: { tag: 'p', cls: 'abene-normal' },
        blockquote: { tag: 'blockquote', cls: 'abene-quote' }
    };
    var STYLE_PROPS = {
        normal: { font: 'Calibri', size: 11, weight: '400', italic: false, color: '#000000', align: 'left', before: 0, after: 8, line: '1.08' },
        nospacing: { font: 'Calibri', size: 11, weight: '400', italic: false, color: '#000000', align: 'left', before: 0, after: 0, line: '1' },
        title: { font: 'Calibri Light', size: 28, weight: '300', italic: false, color: '#2b579a', align: 'left', before: 0, after: 4, line: '1.1' },
        subtitle: { font: 'Calibri', size: 11, weight: '400', italic: true, color: '#5b9bd5', align: 'left', before: 0, after: 8, line: '1.08' },
        h1: { font: 'Calibri Light', size: 16, weight: '300', italic: false, color: '#2b579a', align: 'left', before: 12, after: 0, line: '1.15', keepNext: true },
        h2: { font: 'Calibri Light', size: 13, weight: '300', italic: false, color: '#2b579a', align: 'left', before: 8, after: 0, line: '1.15', keepNext: true },
        h3: { font: 'Calibri', size: 12, weight: '400', italic: false, color: '#1e4e79', align: 'left', before: 8, after: 0, line: '1.15', keepNext: true },
        h4: { font: 'Calibri', size: 11, weight: '700', italic: false, color: '#2b579a', align: 'left', before: 8, after: 0, line: '1.15', keepNext: true },
        h5: { font: 'Calibri', size: 11, weight: '400', italic: true, color: '#2b579a', align: 'left', before: 8, after: 0, line: '1.15' },
        h6: { font: 'Calibri', size: 11, weight: '400', italic: false, color: '#404040', align: 'left', before: 8, after: 0, line: '1.15' },
        h7: { font: 'Calibri', size: 10, weight: '700', italic: false, color: '#000000', align: 'left', before: 6, after: 0, line: '1.08' },
        h8: { font: 'Calibri', size: 10, weight: '400', italic: true, color: '#000000', align: 'left', before: 6, after: 0, line: '1.08' },
        h9: { font: 'Calibri', size: 9, weight: '700', italic: false, color: '#000000', align: 'left', before: 6, after: 0, line: '1.08' },
        quote: { font: 'Calibri', size: 11, weight: '400', italic: true, color: '#404040', align: 'left', before: 8, after: 8, line: '1.15' },
        intensequote: { font: 'Calibri', size: 11, weight: '700', italic: true, color: '#2b579a', align: 'left', before: 8, after: 8, line: '1.15' },
        listpara: { font: 'Calibri', size: 11, weight: '400', italic: false, color: '#000000', align: 'left', before: 0, after: 0, line: '1.08', indent: 36 },
        pre: { font: 'Courier New', size: 10, weight: '400', italic: false, color: '#000000', align: 'left', before: 8, after: 8, line: '1.2' }
    };
    function builtinStyleKeys() {
        return Object.keys(STYLE_DEFS);
    }
    function loadUserStyles() {
        try { return JSON.parse(localStorage.getItem('abeneDocStyles') || '{}') || {}; } catch (e) { return {}; }
    }
    function saveUserStyles(map) {
        try { localStorage.setItem('abeneDocStyles', JSON.stringify(map || {})); } catch (e) {}
    }
    function mergeStyle(a, b) {
        var out = {}, k;
        [a, b].forEach(function (obj) {
            Object.keys(obj || {}).forEach(function (key) {
                if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') out[key] = obj[key];
            });
        });
        return out;
    }
    function resolveStyle(key) {
        var base = mergeStyle(STYLE_DEFS[key] || {}, STYLE_PROPS[key] || {});
        var user = loadUserStyles()[key] || {};
        var out = mergeStyle(base, user);
        out.id = key;
        if (!out.name) out.name = styleDisplayName(key);
        return out;
    }
    function styleDisplayName(key) {
        var map = {
            normal: tt('styleNormal'), nospacing: tt('styleNoSpace'), title: tt('styleTitle'),
            subtitle: tt('styleSubtitle'), h1: tt('styleH1'), h2: tt('styleH2'), h3: tt('styleH3'),
            h4: tt('styleH4'), h5: tt('styleH5'), h6: tt('styleH6'), h7: tt('styleH7'),
            h8: tt('styleH8'), h9: tt('styleH9'), quote: tt('styleQuote'),
            intensequote: tt('styleIntenseQuote'), listpara: tt('styleListPara'),
            emphasis: tt('styleEmphasis'), strong: tt('styleStrong'), booktitle: tt('styleBook'),
            pre: tt('styleCode')
        };
        var user = loadUserStyles()[key];
        if (user && user.name) return user.name;
        return map[key] || key;
    }
    function allStyleKeys() {
        var keys = builtinStyleKeys().slice();
        Object.keys(loadUserStyles()).forEach(function (k) {
            if (keys.indexOf(k) < 0) keys.push(k);
        });
        return keys;
    }
    function applyResolvedProps(block, props) {
        if (!block || !props || props.inline) return;
        if (props.font) block.style.fontFamily = props.font;
        if (props.size) block.style.fontSize = props.size + 'pt';
        if (props.weight) block.style.fontWeight = String(props.weight);
        block.style.fontStyle = props.italic ? 'italic' : 'normal';
        if (props.color) block.style.color = props.color;
        if (props.align) block.style.textAlign = props.align;
        if (props.before != null) block.style.marginTop = Number(props.before) + 'pt';
        if (props.after != null) block.style.marginBottom = Number(props.after) + 'pt';
        if (props.line) block.style.lineHeight = String(props.line);
        if (props.indent != null) block.style.marginLeft = Number(props.indent) + 'px';
        if (props.firstLine != null) block.style.textIndent = Number(props.firstLine) + 'px';
        block.classList.toggle('abene-keep-next', !!props.keepNext);
        if (props.id) block.setAttribute('data-abene-style', props.id);
    }
    function readBlockStyle(block) {
        if (!block) return {};
        var cs = window.getComputedStyle(block);
        var sizePx = parseFloat(cs.fontSize) || 16;
        return {
            font: (block.style.fontFamily || cs.fontFamily || 'Calibri').replace(/['"]/g, '').split(',')[0].trim(),
            size: Math.round((/pt$/i.test(block.style.fontSize) ? parseFloat(block.style.fontSize) : sizePx * 72 / 96) || 11),
            weight: (parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === 'bold') ? '700' : '400',
            italic: cs.fontStyle === 'italic',
            color: block.style.color || rgbToHex(cs.color) || '#000000',
            align: (block.style.textAlign || cs.textAlign || 'left').replace('start', 'left'),
            before: cssToPt(block.style.marginTop || cs.marginTop),
            after: cssToPt(block.style.marginBottom || cs.marginBottom),
            line: block.style.lineHeight || (cs.lineHeight && cs.fontSize ? (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2) : '1.08'),
            indent: parseFloat(block.style.marginLeft) || 0,
            firstLine: parseFloat(block.style.textIndent) || 0,
            keepNext: block.classList.contains('abene-keep-next')
        };
    }
    function cssToPt(val) {
        var s = String(val || '');
        if (/pt$/i.test(s)) return parseFloat(s) || 0;
        if (/px$/i.test(s)) return Math.round((parseFloat(s) || 0) * 72 / 96);
        return parseFloat(s) || 0;
    }
    function rgbToHex(rgb) {
        var m = String(rgb || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
        if (!m) return '';
        return '#' + [m[1], m[2], m[3]].map(function (n) {
            return ('0' + Number(n).toString(16)).slice(-2);
        }).join('');
    }
    function currentStyleKey(block) {
        if (!block) block = getBlock();
        if (!block) return 'normal';
        var named = block.getAttribute('data-abene-style');
        if (named) return named;
        if (block.classList.contains('abene-nospacing')) return 'nospacing';
        if (block.classList.contains('abene-title')) return 'title';
        if (block.classList.contains('abene-subtitle')) return 'subtitle';
        if (block.classList.contains('abene-h7')) return 'h7';
        if (block.classList.contains('abene-h8')) return 'h8';
        if (block.classList.contains('abene-h9')) return 'h9';
        if (block.classList.contains('abene-list-para')) return 'listpara';
        if (block.classList.contains('abene-intense-quote')) return 'intensequote';
        if (/^H[1-6]$/.test(block.tagName)) return block.tagName.toLowerCase();
        if (block.tagName === 'BLOCKQUOTE') return 'quote';
        if (block.tagName === 'PRE') return 'pre';
        return 'normal';
    }
    function syncStyleSelect(key) {
        var sel = document.getElementById('styleSelect');
        if (!sel || !key) return;
        if (!Array.from(sel.options).some(function (o) { return o.value === key; })) {
            var opt = document.createElement('option');
            opt.value = key;
            opt.textContent = styleDisplayName(key);
            sel.appendChild(opt);
        }
        sel.value = key;
    }
    function fillStyleSelect() {
        var sel = document.getElementById('styleSelect');
        if (!sel) return;
        var current = sel.value;
        allStyleKeys().forEach(function (key) {
            if (STYLE_DEFS[key] && STYLE_DEFS[key].inline) return;
            if (Array.from(sel.options).some(function (o) { return o.value === key; })) return;
            var opt = document.createElement('option');
            opt.value = key;
            opt.textContent = styleDisplayName(key);
            sel.appendChild(opt);
        });
        if (current) sel.value = current;
    }
    function matchingStyleBlocks(editor, key) {
        var nodes = [];
        var safe = String(key || '').replace(/"/g, '');
        if (!editor || !safe) return nodes;
        editor.querySelectorAll('[data-abene-style="' + safe + '"]').forEach(function (el) { nodes.push(el); });
        var def = STYLE_DEFS[key];
        if (def && !def.inline) {
            var sel = def.cls ? '.' + def.cls : (def.tag || '');
            if (sel) {
                editor.querySelectorAll(sel).forEach(function (el) {
                    var named = el.getAttribute('data-abene-style');
                    if (named && named !== key) return;
                    if (nodes.indexOf(el) < 0) nodes.push(el);
                });
            }
        }
        return nodes;
    }
    function reapplyStyleToDocument(key) {
        var editor = ed();
        if (!editor || !key) return;
        var props = resolveStyle(key);
        matchingStyleBlocks(editor, key).forEach(function (el) {
            applyResolvedProps(el, props);
        });
    }
    window.applyStyle = function (key) {
        var def = resolveStyle(key);
        if (def.inline || (STYLE_DEFS[key] && STYLE_DEFS[key].inline)) {
            wrapInline(function (span) { span.className = def.cls || def.inline || STYLE_DEFS[key].inline; });
            return;
        }
        var editor = ed();
        editor.focus();
        if (def.tag && ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'blockquote', 'pre'].indexOf(def.tag) >= 0) {
            runExec('formatBlock', def.tag);
        }
        var block = getBlock();
        if (block && def.cls) {
            block.className = (block.className || '').replace(/abene-\S+/g, '').trim() + ' ' + def.cls;
        }
        if (block) applyResolvedProps(block, def);
        if (typeof updateNavigation === 'function') updateNavigation();
        if (typeof saveUndoState === 'function') saveUndoState();
        syncStyleSelect(key);
    };

    window.manageStyles = function () {
        if (typeof openGenericModal !== 'function') return;
        fillStyleSelect();
        var current = currentStyleKey();
        var list = allStyleKeys().filter(function (k) { return !(STYLE_DEFS[k] && STYLE_DEFS[k].inline); }).map(function (key) {
            var on = key === current ? ' style="background:#deecf9;border-color:#2b579a;"' : '';
            return '<button type="button" class="abene-style-item" data-style="' + key + '"' + on + ' onclick="applyStyle(\'' + key.replace(/'/g, '') + '\')">' +
                escStyle(styleDisplayName(key)) + '</button>';
        }).join('');
        openGenericModal(tt('stylesPaneTitle'),
            '<p style="font-size:12px;margin-bottom:8px;">' + tt('stylesPaneHint2') + '</p>' +
            '<div class="abene-style-list">' + list + '</div>' +
            '<div class="form-row" style="margin-top:10px;">' +
            '<label>' + tt('stylesTitleColor') + ' <input type="color" id="styleTitleColor" value="' + (localStorage.getItem('abeneTitleColor') || '#2b579a') + '"></label>' +
            '</div>',
            '<button class="btn-secondary" onclick="closeModal(\'genericModal\')">' + tt('cancel') + '</button>' +
            '<button class="btn-secondary" onclick="abeneStyleFromSelection()">' + tt('styleNewFromSel') + '</button>' +
            '<button class="btn-secondary" onclick="abeneStyleUpdateCurrent()">' + tt('styleUpdate') + '</button>' +
            '<button class="btn-secondary" onclick="abeneStyleModifyCurrent()">' + tt('styleModify') + '</button>' +
            '<button class="btn-primary" onclick="applyManagedStyles()">' + tt('ok') + '</button>'
        );
    };
    function escStyle(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    window.applyManagedStyles = function () {
        var c = document.getElementById('styleTitleColor');
        if (c) {
            localStorage.setItem('abeneTitleColor', c.value);
            var user = loadUserStyles();
            ['h1', 'h2', 'h3', 'h4', 'h5', 'title'].forEach(function (key) {
                user[key] = mergeStyle(user[key] || {}, { color: c.value });
            });
            saveUserStyles(user);
            ed().querySelectorAll('h1, h2, h3, h4, h5, h6, .abene-title').forEach(function (h) { h.style.color = c.value; });
            ['h1', 'h2', 'h3', 'h4', 'h5', 'title'].forEach(reapplyStyleToDocument);
        }
        closeModal('genericModal');
        if (typeof saveUndoState === 'function') saveUndoState();
    };
    window.abeneStyleUpdateCurrent = function (opts) {
        var key = currentStyleKey();
        var block = getBlock();
        if (!block || !key) return;
        var user = loadUserStyles();
        user[key] = mergeStyle(user[key] || { name: styleDisplayName(key) }, readBlockStyle(block));
        saveUserStyles(user);
        reapplyStyleToDocument(key);
        if (typeof saveUndoState === 'function') saveUndoState();
        if (typeof showToast === 'function') showToast(tt('styleUpdated'));
        if (!opts || !opts.silent) window.manageStyles();
    };
    window.abeneStyleFromSelection = function () {
        var block = getBlock();
        if (!block) return;
        var name = window.prompt(tt('styleNewName'), tt('styleCustom'));
        if (!name) return;
        var slug = String(name).toLowerCase().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
        var id = 'u_' + (slug || Date.now().toString(36));
        var user = loadUserStyles();
        user[id] = mergeStyle(readBlockStyle(block), { name: name, tag: 'p', cls: 'abene-normal', custom: true });
        saveUserStyles(user);
        fillStyleSelect();
        applyResolvedProps(block, resolveStyle(id));
        if (typeof saveUndoState === 'function') saveUndoState();
        if (typeof showToast === 'function') showToast(tt('styleCreated'));
        window.manageStyles();
    };
    window.abeneStyleModifyCurrent = function () {
        var key = currentStyleKey();
        var props = resolveStyle(key);
        if (typeof openGenericModal !== 'function') return;
        openGenericModal(tt('styleModify') + ' — ' + escStyle(props.name || key),
            '<div class="form-group"><label>' + tt('styleName') + '</label><input id="stName" type="text" value="' + escStyle(props.name || key) + '"></div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label>' + tt('dlgFont') + '</label><input id="stFont" type="text" value="' + escStyle(props.font || 'Calibri') + '"></div>' +
            '<div class="form-group"><label>' + tt('dlgSizePt') + '</label><input id="stSize" type="number" min="6" max="96" value="' + (props.size || 11) + '"></div>' +
            '</div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label>' + tt('dlgBefore') + '</label><input id="stBefore" type="number" min="0" value="' + (props.before || 0) + '"></div>' +
            '<div class="form-group"><label>' + tt('dlgAfter') + '</label><input id="stAfter" type="number" min="0" value="' + (props.after || 0) + '"></div>' +
            '</div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label>' + tt('dlgLineRule') + '</label><input id="stLine" type="text" value="' + escStyle(props.line || '1.08') + '"></div>' +
            '<div class="form-group"><label>' + tt('dlgAlign') + '</label><select id="stAlign">' +
            '<option value="left"' + (props.align === 'left' ? ' selected' : '') + '>' + tt('alignLeft') + '</option>' +
            '<option value="center"' + (props.align === 'center' ? ' selected' : '') + '>' + tt('alignCenter') + '</option>' +
            '<option value="right"' + (props.align === 'right' ? ' selected' : '') + '>' + tt('alignRight') + '</option>' +
            '<option value="justify"' + (props.align === 'justify' ? ' selected' : '') + '>' + tt('dlgJustify') + '</option>' +
            '</select></div></div>' +
            '<label><input type="checkbox" id="stBold"' + (String(props.weight) === '700' ? ' checked' : '') + '> ' + tt('bold') + '</label> ' +
            '<label><input type="checkbox" id="stItalic"' + (props.italic ? ' checked' : '') + '> ' + tt('italic') + '</label>',
            '<button class="btn-secondary" onclick="manageStyles()">' + tt('cancel') + '</button>' +
            ((props.custom || String(key).indexOf('u_') === 0) ? '<button class="btn-secondary" onclick="abeneStyleDelete(\'' + key.replace(/'/g, '') + '\')">' + tt('styleDelete') + '</button>' : '') +
            '<button class="btn-primary" onclick="abeneStyleSaveModify(\'' + key.replace(/'/g, '') + '\')">' + tt('ok') + '</button>'
        );
    };
    window.abeneStyleSaveModify = function (key) {
        var user = loadUserStyles();
        user[key] = mergeStyle(user[key] || {}, {
            name: (document.getElementById('stName') || {}).value || styleDisplayName(key),
            font: (document.getElementById('stFont') || {}).value || 'Calibri',
            size: Number((document.getElementById('stSize') || {}).value) || 11,
            before: Number((document.getElementById('stBefore') || {}).value) || 0,
            after: Number((document.getElementById('stAfter') || {}).value) || 0,
            line: (document.getElementById('stLine') || {}).value || '1.08',
            align: (document.getElementById('stAlign') || {}).value || 'left',
            weight: document.getElementById('stBold') && document.getElementById('stBold').checked ? '700' : '400',
            italic: !!(document.getElementById('stItalic') && document.getElementById('stItalic').checked)
        });
        saveUserStyles(user);
        reapplyStyleToDocument(key);
        fillStyleSelect();
        if (typeof saveUndoState === 'function') saveUndoState();
        window.manageStyles();
    };
    window.abeneStyleDelete = function (key) {
        if (STYLE_DEFS[key] && String(key).indexOf('u_') !== 0) return;
        var user = loadUserStyles();
        delete user[key];
        saveUserStyles(user);
        fillStyleSelect();
        window.manageStyles();
    };
    window.abeneCurrentStyleKey = currentStyleKey;
    window.abeneReadBlockStyle = readBlockStyle;
    window.abeneFillStyleSelect = fillStyleSelect;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillStyleSelect);
    else fillStyleSelect();

    window.showCaseMenu = function (ev) {
        showFly(ev,
            '<button onclick="changeCase(\'sentence\')">' + tt('caseSentence') + '</button>' +
            '<button onclick="changeCase(\'lower\')">' + tt('caseLower') + '</button>' +
            '<button onclick="changeCase(\'upper\')">' + tt('caseUpper') + '</button>' +
            '<button onclick="changeCase(\'caps\')">' + tt('caseCaps') + '</button>' +
            '<button onclick="changeCase(\'toggle\')">' + tt('caseToggle') + '</button>'
        );
    };
    window.changeCase = function (mode) {
        hideFly();
        var sel = window.getSelection();
        if (!sel.rangeCount) return;
        var text = sel.toString();
        if (!text) return;
        var out = text;
        if (mode === 'lower') out = text.toLocaleLowerCase();
        else if (mode === 'upper') out = text.toLocaleUpperCase();
        else if (mode === 'caps') out = text.replace(/\S+/g, function (w) { return w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase(); });
        else if (mode === 'toggle') out = text.replace(/[A-Za-zÀ-ÿ]/g, function (ch) {
            return ch === ch.toLocaleUpperCase() ? ch.toLocaleLowerCase() : ch.toLocaleUpperCase();
        });
        else {
            out = text.toLocaleLowerCase();
            out = out.replace(/(^\s*[a-zà-ÿ])|([.!?]\s+[a-zà-ÿ])/g, function (m) { return m.toLocaleUpperCase(); });
        }
        runInsertText(out);
        if (typeof saveUndoState === 'function') saveUndoState();
    };

    window.showUnderlineMenu = function (ev) {
        showFly(ev,
            '<button onclick="applyUnderline(\'solid\')">' + tt('dlgSolid') + '</button>' +
            '<button onclick="applyUnderline(\'double\')">' + tt('dlgDouble') + '</button>' +
            '<button onclick="applyUnderline(\'dotted\')">' + tt('dlgDotted') + '</button>' +
            '<button onclick="applyUnderline(\'dashed\')">' + tt('dlgDashed') + '</button>' +
            '<button onclick="applyUnderline(\'wavy\')">' + tt('dlgWavy') + '</button>' +
            '<button onclick="applyUnderline(\'none\')">' + tt('borderNone') + '</button>'
        );
    };
    window.applyUnderline = function (style) {
        hideFly();
        if (style === 'none') {
            wrapInline(function (span) { span.style.textDecoration = 'none'; });
            return;
        }
        wrapInline(function (span) {
            span.style.textDecorationLine = 'underline';
            span.style.textDecorationStyle = style;
        });
    };
    window.applyTextEffect = function (ev) {
        if (ev && ev.currentTarget) {
            showFly(ev,
                '<button onclick="applyTextFx(\'shadow\')">' + tt('fxShadow') + '</button>' +
                '<button onclick="applyTextFx(\'glow\')">' + tt('fxGlow') + '</button>' +
                '<button onclick="applyTextFx(\'outline\')">' + tt('fxOutline') + '</button>' +
                '<button onclick="applyTextFx(\'fill\')">' + tt('fxFill') + '</button>' +
                '<button onclick="applyTextFx(\'none\')">' + tt('fxNone') + '</button>'
            );
            return;
        }
        window.applyTextFx('shadow');
    };
    window.applyTextFx = function (kind) {
        hideFly();
        wrapInline(function (span) {
            span.classList.remove('abene-fx-shadow', 'abene-fx-glow', 'abene-fx-outline', 'abene-fx-fill');
            span.style.textShadow = '';
            span.style.webkitTextStroke = '';
            span.style.backgroundImage = '';
            span.style.webkitBackgroundClip = '';
            span.style.color = '';
            if (kind === 'none') return;
            span.classList.add('abene-fx-' + kind);
        });
    };

    window.toggleShowMarks = function () {
        var editor = ed();
        editor.classList.toggle('show-marks');
        var btn = document.getElementById('btnShowMarks');
        if (btn) btn.classList.toggle('active', editor.classList.contains('show-marks'));
    };

    window.applyParagraphShading = function (color) {
        applyToBlocks(function (b) { b.style.backgroundColor = color; });
    };

    window.showBorderMenu = function (ev) {
        showFly(ev,
            '<button onclick="setParaBorder(\'bottom\')">' + tt('borderBottom') + '</button>' +
            '<button onclick="setParaBorder(\'top\')">' + tt('borderTop') + '</button>' +
            '<button onclick="setParaBorder(\'left\')">' + tt('borderLeft') + '</button>' +
            '<button onclick="setParaBorder(\'right\')">' + tt('borderRight') + '</button>' +
            '<button onclick="setParaBorder(\'outside\')">' + tt('borderOutside') + '</button>' +
            '<button onclick="setParaBorder(\'all\')">' + tt('borderAll') + '</button>' +
            '<button onclick="setParaBorder(\'none\')">' + tt('borderNone') + '</button>'
        );
    };
    window.setParaBorder = function (kind) {
        hideFly();
        applyToBlocks(function (b) {
            b.style.border = '';
            b.style.borderBottom = b.style.borderTop = b.style.borderLeft = b.style.borderRight = '';
            var line = '1px solid #333';
            if (kind === 'none') return;
            if (kind === 'all' || kind === 'outside') b.style.border = line;
            else if (kind === 'bottom') b.style.borderBottom = line;
            else if (kind === 'top') b.style.borderTop = line;
            else if (kind === 'left') b.style.borderLeft = line;
            else if (kind === 'right') b.style.borderRight = line;
        });
    };
    window.addBorders = function () { window.setParaBorder('outside'); };

    window.showBulletMenu = function (ev) {
        showFly(ev,
            '<button onclick="applyList(\'ul\',\'disc\')">' + tt('bulletDisc') + '</button>' +
            '<button onclick="applyList(\'ul\',\'circle\')">' + tt('bulletCircle') + '</button>' +
            '<button onclick="applyList(\'ul\',\'square\')">' + tt('bulletSquare') + '</button>' +
            '<button onclick="applyList(\'ul\',\'\' ,\'✓ \')">' + tt('bulletCheck') + '</button>' +
            '<button onclick="applyList(\'ul\',\'\' ,\'➤ \')">' + tt('bulletArrow') + '</button>'
        );
    };
    window.showNumberMenu = function (ev) {
        showFly(ev,
            '<button onclick="applyList(\'ol\',\'decimal\')">' + tt('numDecimal') + '</button>' +
            '<button onclick="applyList(\'ol\',\'lower-alpha\')">' + tt('numAlpha') + '</button>' +
            '<button onclick="applyList(\'ol\',\'upper-alpha\')">' + tt('numAlphaU') + '</button>' +
            '<button onclick="applyList(\'ol\',\'lower-roman\')">' + tt('numRoman') + '</button>' +
            '<button onclick="applyList(\'ol\',\'upper-roman\')">' + tt('numRomanU') + '</button>' +
            '<button onclick="restartNumbering()">' + tt('numRestart') + '</button>'
        );
    };
    window.applyList = function (tag, style, prefix) {
        hideFly();
        ed().focus();
        runExec(tag === 'ol' ? 'insertOrderedList' : 'insertUnorderedList');
        if (typeof window.abeneNormalizeBlocks === 'function') window.abeneNormalizeBlocks();
        var block = getBlock();
        var list = block && block.closest('ul, ol');
        if (!list) return;
        if (style) list.style.listStyleType = style;
        if (prefix) {
            list.style.listStyle = 'none';
            Array.from(list.children).forEach(function (li) {
                if (!li.textContent.startsWith(prefix.trim())) li.insertAdjacentText('afterbegin', prefix);
            });
        }
        if (typeof saveUndoState === 'function') saveUndoState();
    };
    window.restartNumbering = function () {
        hideFly();
        var block = getBlock();
        var list = block && block.closest('ol');
        if (list) list.start = 1;
    };
    window.insertMultilevelList = function () {
        ed().focus();
        runExec('insertOrderedList');
        var block = getBlock();
        var list = block && block.closest('ol');
        if (list) list.classList.add('abene-ml');
        if (typeof saveUndoState === 'function') saveUndoState();
    };

    window.showSelectMenu = function (ev) {
        showFly(ev,
            '<button onclick="selectAll();hideRibbonFlyout()">' + tt('selAll') + '</button>' +
            '<button onclick="selectSimilarFormatting()">' + tt('selSimilar') + '</button>' +
            '<button onclick="selectObjects()">' + tt('selObjects') + '</button>'
        );
    };
    window.hideRibbonFlyout = hideFly;
    window.selectSimilarFormatting = function () {
        hideFly();
        var block = getBlock();
        if (!block) return;
        var sel = window.getSelection();
        var sample = sel.toString() ? (sel.anchorNode.parentElement || block) : block;
        var cs = window.getComputedStyle(sample);
        var range = document.createRange();
        range.selectNodeContents(ed());
        sel.removeAllRanges();
        var walker = document.createTreeWalker(ed(), NodeFilter.SHOW_TEXT);
        var first = null, last = null;
        while (walker.nextNode()) {
            var p = walker.currentNode.parentElement;
            if (!p) continue;
            var s = window.getComputedStyle(p);
            if (s.fontWeight === cs.fontWeight && s.fontStyle === cs.fontStyle && s.fontSize === cs.fontSize) {
                if (!first) first = walker.currentNode;
                last = walker.currentNode;
            }
        }
        if (first && last) {
            range = document.createRange();
            range.setStart(first, 0);
            range.setEnd(last, last.length);
            sel.removeAllRanges();
            sel.addRange(range);
        }
    };
    window.selectObjects = function () {
        hideFly();
        var img = ed().querySelector('img');
        if (img && typeof selectImage === 'function') selectImage(img);
        else if (img) img.classList.add('selected');
    };

    var _legacyGotoPage = window.gotoPage;
    window.openFindReplace = function (mode) {
        var panel = document.getElementById('findReplacePanel');
        if (panel) {
            panel.classList.add('visible');
            var goto = document.getElementById('gotoGroup');
            if (goto) goto.style.display = mode === 'goto' ? 'block' : 'none';
            var focusId = mode === 'replace' ? 'replaceInput' : mode === 'goto' ? 'gotoPageInput' : 'findInput';
            var el = document.getElementById(focusId);
            if (el) el.focus();
            if (mode !== 'goto') {
                var sel = window.getSelection();
                var picked = sel && sel.toString ? String(sel.toString()).trim() : '';
                var findIn = document.getElementById('findInput');
                if (picked && findIn && !findIn.value) findIn.value = picked.slice(0, 200);
            }
            try { bindFindPanelOnce(); updateFindStatus(); } catch (eOpen) {}
            return;
        }
    };
    window.gotoPage = function () {
        var n = Number((document.getElementById('gotoPageInput') || {}).value) || 1;
        var area = document.getElementById('editorArea');
        var h = pageH();
        try {
            var chrome = document.getElementById('pageChrome');
            var zones = chrome ? chrome.querySelectorAll('.page-header-zone[data-page]') : [];
            var zi;
            for (zi = 0; zi < zones.length; zi++) {
                if (Number(zones[zi].getAttribute('data-page') || '0') === n) {
                    if (zones[zi].scrollIntoView) zones[zi].scrollIntoView({ block: 'start' });
                    break;
                }
            }
        } catch (eGoto) {}
        if (area) area.scrollTop = Math.max(0, (n - 1) * h);
        else if (typeof _legacyGotoPage === 'function') return _legacyGotoPage.apply(this, arguments);
    };

    var _findBound = false;
    var _findIdx = -1;
    var _legacyFindNext = window.findNext;
    var _legacyReplaceOne = window.replaceOne;
    var _legacyReplaceAll = window.replaceAll;
    var _legacyCloseFind = window.closeFindReplace;
    var _legacyClearHi = window.clearHighlights;

    function findWordChar(ch) {
        if (!ch) return false;
        if (/[0-9A-Za-z_]/.test(ch)) return true;
        return ch.toLowerCase() !== ch.toUpperCase();
    }
    function findIsWhole(text, pos, len) {
        var before = pos > 0 ? text.charAt(pos - 1) : '';
        var after = pos + len < text.length ? text.charAt(pos + len) : '';
        return !findWordChar(before) && !findWordChar(after);
    }
    function findSkipNode(node) {
        var p = node && node.parentElement;
        if (!p || !p.closest) return true;
        return !!p.closest('.abene-page-flow, .abene-notes-source, .page-header-zone, .page-footer-zone, .watermark, .page-decoration, script, style, noscript');
    }
    function findOptions() {
        return {
            needle: String((document.getElementById('findInput') || {}).value || ''),
            caseSensitive: !!(document.getElementById('findCaseSensitive') && document.getElementById('findCaseSensitive').checked),
            wholeWord: !!(document.getElementById('findWholeWord') && document.getElementById('findWholeWord').checked)
        };
    }
    function collectFindHits(opts) {
        var root = ed();
        var hits = [];
        if (!root || !opts.needle) return hits;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
                if (findSkipNode(node)) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        var needle = opts.needle;
        var node;
        while ((node = walker.nextNode())) {
            var text = node.nodeValue;
            var hay = opts.caseSensitive ? text : text.toLowerCase();
            var nd = opts.caseSensitive ? needle : needle.toLowerCase();
            var from = 0, pos;
            while ((pos = hay.indexOf(nd, from)) >= 0) {
                if (opts.wholeWord && !findIsWhole(text, pos, needle.length)) { from = pos + 1; continue; }
                hits.push({ node: node, start: pos, end: pos + needle.length });
                from = pos + needle.length;
            }
        }
        return hits;
    }
    function setFindStatus(msg, empty) {
        var box = document.getElementById('findStatus');
        if (!box) return;
        box.textContent = msg || '';
        box.classList.toggle('is-empty', !!empty);
    }
    function updateFindStatus() {
        var opts = findOptions();
        if (!opts.needle) { setFindStatus(''); return; }
        var hits = collectFindHits(opts);
        if (!hits.length) {
            setFindStatus(tt('findNone') === 'findNone' ? 'Nenhuma ocorrência.' : tt('findNone'), true);
            return;
        }
        var n = _findIdx >= 0 ? (_findIdx + 1) : 0;
        var tpl = tt('findHits', { n: n || 1, total: hits.length });
        if (!tpl || tpl === 'findHits') tpl = (n || 1) + ' / ' + hits.length;
        setFindStatus(tpl);
    }
    function selectFindHit(hit) {
        if (!hit || !hit.node || !hit.node.parentNode) return false;
        var range = document.createRange();
        range.setStart(hit.node, hit.start);
        range.setEnd(hit.node, hit.end);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        var el = hit.node.parentElement;
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'nearest' });
        return true;
    }
    function stepFind(dir) {
        var opts = findOptions();
        if (!opts.needle) {
            var panel = document.getElementById('findReplacePanel');
            if (panel && !panel.classList.contains('visible') && typeof window.openFindReplace === 'function') window.openFindReplace('find');
            return;
        }
        var hits = collectFindHits(opts);
        if (!hits.length) {
            _findIdx = -1;
            setFindStatus(tt('findNone') === 'findNone' ? 'Nenhuma ocorrência.' : tt('findNone'), true);
            return;
        }
        if (dir < 0) _findIdx = _findIdx <= 0 ? hits.length - 1 : _findIdx - 1;
        else _findIdx = (_findIdx + 1) % hits.length;
        selectFindHit(hits[_findIdx]);
        var tpl = tt('findHits', { n: _findIdx + 1, total: hits.length });
        if (!tpl || tpl === 'findHits') tpl = (_findIdx + 1) + ' / ' + hits.length;
        setFindStatus(tpl);
    }
    function bindFindPanelOnce() {
        if (_findBound) return;
        _findBound = true;
        var findIn = document.getElementById('findInput');
        var caseEl = document.getElementById('findCaseSensitive');
        var wholeEl = document.getElementById('findWholeWord');
        function resetIdx() { _findIdx = -1; updateFindStatus(); }
        if (findIn) findIn.addEventListener('input', resetIdx);
        if (caseEl) caseEl.addEventListener('change', resetIdx);
        if (wholeEl) wholeEl.addEventListener('change', resetIdx);
        if (findIn) findIn.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') {
                ev.preventDefault();
                if (ev.shiftKey) window.findPrev();
                else window.findNext();
            }
            if (ev.key === 'Escape') {
                ev.preventDefault();
                window.closeFindReplace();
            }
        });
        var repIn = document.getElementById('replaceInput');
        if (repIn) repIn.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') { ev.preventDefault(); window.replaceOne(); }
            if (ev.key === 'Escape') { ev.preventDefault(); window.closeFindReplace(); }
        });
    }

    window.findNext = function () {
        try {
            if (ed()) { stepFind(1); return; }
        } catch (eNext) {}
        if (typeof _legacyFindNext === 'function') return _legacyFindNext.apply(this, arguments);
    };
    window.findPrev = function () {
        try { stepFind(-1); } catch (ePrev) {
            if (typeof _legacyFindNext === 'function') return _legacyFindNext.apply(this, arguments);
        }
    };
    window.replaceOne = function () {
        try {
            var opts = findOptions();
            var replaceText = String((document.getElementById('replaceInput') || {}).value || '');
            if (!opts.needle) return;
            var sel = window.getSelection();
            var selected = sel && sel.toString ? sel.toString() : '';
            var same = opts.caseSensitive ? selected === opts.needle : selected.toLowerCase() === opts.needle.toLowerCase();
            if (same) {
                if (typeof document.execCommand === 'function') document.execCommand('insertText', false, replaceText);
                else runInsertText(replaceText);
                if (typeof saveUndoState === 'function') saveUndoState();
            }
            stepFind(1);
            return;
        } catch (eRep) {}
        if (typeof _legacyReplaceOne === 'function') return _legacyReplaceOne.apply(this, arguments);
    };
    window.replaceAll = function () {
        try {
            var opts = findOptions();
            if (!opts.needle) return;
            var hits = collectFindHits(opts);
            if (hits.length) {
                var replaceText = String((document.getElementById('replaceInput') || {}).value || '');
                var i, hit, node, text;
                for (i = hits.length - 1; i >= 0; i--) {
                    hit = hits[i];
                    node = hit.node;
                    if (!node || !node.parentNode) continue;
                    text = node.nodeValue;
                    node.nodeValue = text.slice(0, hit.start) + replaceText + text.slice(hit.end);
                }
                _findIdx = -1;
                if (typeof saveUndoState === 'function') saveUndoState();
                if (typeof updateStats === 'function') updateStats();
                var msg = tt('replacements', { count: hits.length });
                if (!msg || msg === 'replacements') msg = String(hits.length);
                setFindStatus(msg);
                if (typeof window.t === 'function') {
                    try { window.alert(window.t('replacements', { count: hits.length })); } catch (eAl) {}
                }
                return;
            }
        } catch (eAll) {}
        if (typeof _legacyReplaceAll === 'function') return _legacyReplaceAll.apply(this, arguments);
    };
    window.closeFindReplace = function () {
        try {
            var panel = document.getElementById('findReplacePanel');
            if (panel) panel.classList.remove('visible');
            _findIdx = -1;
            setFindStatus('');
        } catch (eClose) {}
        if (typeof _legacyClearHi === 'function') try { _legacyClearHi(); } catch (eClr) {}
        if (typeof _legacyCloseFind === 'function' && _legacyCloseFind !== window.closeFindReplace) {
            try { _legacyCloseFind.apply(this, arguments); } catch (eLeg) {}
        }
    };
    window.clearHighlights = function () {
        if (typeof _legacyClearHi === 'function') try { _legacyClearHi(); } catch (eHi) {}
    };
    document.addEventListener('keydown', function (e) {
        if (document.body.classList.contains('abene-excel-mode')) return;
        var panel = document.getElementById('findReplacePanel');
        var open = panel && panel.classList.contains('visible');
        if (e.key === 'Escape' && open) {
            e.preventDefault();
            window.closeFindReplace();
            return;
        }
        var mod = e.ctrlKey || e.metaKey;
        if (!mod || e.altKey) return;
        var k = String(e.key || '').toLowerCase();
        var inFindUi = e.target && e.target.closest && e.target.closest('#findReplacePanel');
        if (k === 'f' && !e.shiftKey) {
            e.preventDefault();
            if (!inFindUi) window.openFindReplace('find');
            return;
        }
        if (k === 'h' && !e.shiftKey) {
            e.preventDefault();
            if (!inFindUi) window.openFindReplace('replace');
        }
    });

    window.switchFontTab = function (tab) {
        document.getElementById('fontPanePolice').style.display = tab === 'police' ? 'block' : 'none';
        document.getElementById('fontPaneAvance').style.display = tab === 'avance' ? 'block' : 'none';
        document.getElementById('fontTabPolice').classList.toggle('on', tab === 'police');
        document.getElementById('fontTabAvance').classList.toggle('on', tab === 'avance');
    };
    window.openFontDialog = function () {
        document.getElementById('fontDialog').classList.add('visible');
        var block = getBlock();
        if (!block) return;
        var cs = window.getComputedStyle(block);
        var name = document.getElementById('dlgFontName');
        var size = document.getElementById('dlgFontSize');
        if (name) {
            var opt = Array.from(name.options).find(function (o) { return cs.fontFamily.indexOf(o.value) >= 0; });
            if (opt) name.value = opt.value;
        }
        if (size) size.value = Math.round(parseFloat(cs.fontSize) * 72 / 96);
    };
    window.applyFontDialog = function () {
        var name = document.getElementById('dlgFontName').value;
        var size = document.getElementById('dlgFontSize').value;
        var style = document.getElementById('dlgFontStyle').value;
        var color = document.getElementById('dlgFontColor').value;
        var und = document.getElementById('dlgUnderline').value;
        wrapInline(function (span) {
            span.style.fontFamily = name;
            span.style.fontSize = size + 'pt';
            span.style.color = color;
            span.style.fontWeight = style.indexOf('bold') >= 0 ? '700' : '400';
            span.style.fontStyle = style.indexOf('italic') >= 0 ? 'italic' : 'normal';
            if (und) { span.style.textDecorationLine = 'underline'; span.style.textDecorationStyle = und; }
            if (document.getElementById('dlgStrike').checked) span.style.textDecorationLine = (span.style.textDecorationLine + ' line-through').trim();
            if (document.getElementById('dlgDStrike').checked) span.classList.add('abene-double-strike');
            if (document.getElementById('dlgSuper').checked) span.style.verticalAlign = 'super';
            if (document.getElementById('dlgSub').checked) span.style.verticalAlign = 'sub';
            if (document.getElementById('dlgSmallCaps').checked) span.style.fontVariant = 'small-caps';
            if (document.getElementById('dlgAllCaps').checked) span.style.textTransform = 'uppercase';
            if (document.getElementById('dlgHidden').checked) span.classList.add('abene-hidden');
            var scale = Number(document.getElementById('dlgScale').value) || 100;
            if (scale !== 100) span.style.transform = 'scaleX(' + (scale / 100) + ')';
            var kind = document.getElementById('dlgSpacingKind').value;
            var spt = Number(document.getElementById('dlgSpacingPt').value) || 0;
            if (kind === 'expanded') span.style.letterSpacing = spt + 'pt';
            if (kind === 'condensed') span.style.letterSpacing = (-spt) + 'pt';
            var pos = document.getElementById('dlgPosition').value;
            if (pos === 'raised') span.style.position = 'relative', span.style.bottom = '3pt';
            if (pos === 'lowered') span.style.position = 'relative', span.style.top = '3pt';
        });
        closeModal('fontDialog');
    };

    window.switchParaTab = function (tab) {
        document.getElementById('paraPaneIndent').style.display = tab === 'indent' ? 'block' : 'none';
        document.getElementById('paraPaneBreaks').style.display = tab === 'breaks' ? 'block' : 'none';
        document.getElementById('paraTabIndent').classList.toggle('on', tab === 'indent');
        document.getElementById('paraTabBreaks').classList.toggle('on', tab === 'breaks');
    };
    window.openParagraphDialog = function () {
        document.getElementById('paragraphDialog').classList.add('visible');
        var b = getBlock();
        if (!b) return;
        document.getElementById('dlgAlign').value = (b.style.textAlign || 'left').replace('start', 'left');
        document.getElementById('dlgIndLeft').value = cm(parseFloat(b.style.marginLeft) || 0).toFixed(2);
        document.getElementById('dlgIndRight').value = cm(parseFloat(b.style.marginRight) || 0).toFixed(2);
        document.getElementById('dlgSpBefore').value = cssToPt(b.style.marginTop || getComputedStyle(b).marginTop);
        document.getElementById('dlgSpAfter').value = b.style.marginBottom ? cssToPt(b.style.marginBottom) : cssToPt(getComputedStyle(b).marginBottom);
        document.getElementById('dlgWidow').checked = getComputedStyle(b).widows !== '1';
        document.getElementById('dlgKeepNext').checked = b.classList.contains('abene-keep-next');
        document.getElementById('dlgKeepLines').checked = b.classList.contains('abene-keep-together');
        document.getElementById('dlgPageBefore').checked = b.classList.contains('abene-break-before');
        document.getElementById('dlgNoHyphen').checked = b.classList.contains('abene-no-hyphen');
        var ti = parseFloat(b.style.textIndent) || 0;
        if (ti > 0) { document.getElementById('dlgIndSpecial').value = 'first'; document.getElementById('dlgIndBy').value = cm(ti).toFixed(2); }
        else if (ti < 0) { document.getElementById('dlgIndSpecial').value = 'hanging'; document.getElementById('dlgIndBy').value = cm(-ti).toFixed(2); }
        else document.getElementById('dlgIndSpecial').value = 'none';
        var lh = b.style.lineHeight || '';
        var ruleEl = document.getElementById('dlgLineRule');
        var atEl = document.getElementById('dlgLineAt');
        if (ruleEl && atEl) {
            if (/pt$/i.test(lh)) { ruleEl.value = 'exactly'; atEl.value = parseFloat(lh) || 12; }
            else if (lh === '1' || lh === '1.15' || lh === '1.5' || lh === '2') { ruleEl.value = lh; atEl.value = lh; }
            else if (lh) { ruleEl.value = 'multiple'; atEl.value = parseFloat(lh) || 1.08; }
            else {
                var csLh = getComputedStyle(b).lineHeight;
                var csFs = parseFloat(getComputedStyle(b).fontSize) || 16;
                var ratio = (parseFloat(csLh) / csFs) || 1.08;
                ruleEl.value = 'multiple';
                atEl.value = ratio.toFixed(2);
            }
        }
        var upd = document.getElementById('dlgUpdateStyle');
        if (upd) upd.checked = false;
    };
    window.applyParagraphDialog = function () {
        applyToBlocks(function (b) {
            b.style.textAlign = document.getElementById('dlgAlign').value;
            var left = px(document.getElementById('dlgIndLeft').value);
            var right = px(document.getElementById('dlgIndRight').value);
            var by = px(document.getElementById('dlgIndBy').value);
            var spec = document.getElementById('dlgIndSpecial').value;
            b.style.marginLeft = left + 'px';
            b.style.marginRight = right + 'px';
            if (spec === 'first') { b.style.textIndent = by + 'px'; }
            else if (spec === 'hanging') { b.style.marginLeft = (left + by) + 'px'; b.style.textIndent = (-by) + 'px'; }
            else b.style.textIndent = '0';
            b.style.marginTop = document.getElementById('dlgSpBefore').value + 'pt';
            b.style.marginBottom = document.getElementById('dlgSpAfter').value + 'pt';
            var rule = document.getElementById('dlgLineRule').value;
            var at = document.getElementById('dlgLineAt').value;
            b.setAttribute('data-abene-line-rule', rule);
            if (rule === 'exactly' || rule === 'atleast') b.style.lineHeight = at + 'pt';
            else if (rule === 'multiple') b.style.lineHeight = String(at || '1.08');
            else b.style.lineHeight = rule;
            b.classList.toggle('abene-same-style-tight', document.getElementById('dlgNoSpaceSame').checked);
            b.classList.toggle('abene-keep-next', document.getElementById('dlgKeepNext').checked);
            b.classList.toggle('abene-keep-together', document.getElementById('dlgKeepLines').checked);
            b.classList.toggle('abene-break-before', document.getElementById('dlgPageBefore').checked);
            b.classList.toggle('abene-no-hyphen', document.getElementById('dlgNoHyphen').checked);
            b.style.widows = document.getElementById('dlgWidow').checked ? '2' : '1';
            b.style.orphans = document.getElementById('dlgWidow').checked ? '2' : '1';
            lastIndent.left = parseFloat(b.style.marginLeft) || 0;
            lastIndent.right = parseFloat(b.style.marginRight) || 0;
            lastIndent.first = parseFloat(b.style.textIndent) || 0;
        });
        var updateStyle = document.getElementById('dlgUpdateStyle');
        if (updateStyle && updateStyle.checked && typeof window.abeneStyleUpdateCurrent === 'function') {
            window.abeneStyleUpdateCurrent({ silent: true });
        }
        closeModal('paragraphDialog');
        window.updateRulerFromSelection();
    };

    var PAGE_SIZES = (window.PageGeometry && window.PageGeometry.SIZES) || {
        a4: { w: 794, h: 1123 },
        a5: { w: 559, h: 794 },
        letter: { w: 816, h: 1056 },
        legal: { w: 816, h: 1344 },
        executive: { w: 696, h: 1008 },
        a3: { w: 1123, h: 1587 }
    };
    window.abenePageSizes = PAGE_SIZES;

    function near(a, b, tol) { return Math.abs((Number(a) || 0) - (Number(b) || 0)) <= (tol || 4); }
    function marginPresetId(m) {
        m = m || {};
        if (near(m.top, px(1.27)) && near(m.bottom, px(1.27)) && near(m.left, px(1.27)) && near(m.right, px(1.27))) return 'narrow';
        if (near(m.top, px(2.54)) && near(m.bottom, px(2.54)) && near(m.left, px(1.91)) && near(m.right, px(1.91))) return 'moderate';
        if (near(m.top, px(2.54)) && near(m.bottom, px(2.54)) && near(m.left, px(5.08)) && near(m.right, px(5.08))) return 'wide';
        if (near(m.top, px(2.5)) && near(m.bottom, px(2.5)) && near(m.left, px(3)) && near(m.right, px(3))) return 'word2013';
        if (near(m.top, 96) && near(m.bottom, 96) && near(m.left, 96) && near(m.right, 96)) return 'normal';
        return 'custom';
    }
    function sizeIdFromPage(ps) {
        ps = ps || {};
        var id;
        for (id in PAGE_SIZES) {
            if (PAGE_SIZES[id].w === ps.w && PAGE_SIZES[id].h === ps.h) return id;
        }
        return 'a4';
    }

    window.applyMarginPreset = function (name) {
        var m;
        if (name === 'custom') { window.openPageSetupDialog('margins'); return; }
        if (name === 'narrow') m = { top: px(1.27), bottom: px(1.27), left: px(1.27), right: px(1.27) };
        else if (name === 'moderate') m = { top: px(2.54), bottom: px(2.54), left: px(1.91), right: px(1.91) };
        else if (name === 'word2013') m = { top: px(2.5), bottom: px(2.5), left: px(3), right: px(3) };
        else if (name === 'wide') m = { top: px(2.54), bottom: px(2.54), left: px(5.08), right: px(5.08) };
        else m = { top: 96, bottom: 96, left: 96, right: 96 };
        window.setPageMargins(m);
    };
    function psUnit() {
        var el = document.getElementById('psMarginUnit');
        return (el && el.value) || localStorage.getItem('abeneMarginUnit') || 'cm';
    }
    function psToPx(val) {
        var n = Number(val) || 0;
        var u = psUnit();
        if (u === 'mm') return n * 96 / 25.4;
        if (u === 'in') return n * 96;
        return n * 96 / 2.54;
    }
    function pxToPs(pxVal) {
        var n = Number(pxVal) || 0;
        var u = psUnit();
        if (u === 'mm') return n * 25.4 / 96;
        if (u === 'in') return n / 96;
        return n * 2.54 / 96;
    }
    window.abeneConvertPageSetupUnits = function () {
        var prev = window._abenePsUnit || 'cm';
        var next = psUnit();
        if (prev === next) return;
        var ids = ['mTop', 'mBottom', 'mLeft', 'mRight', 'mGutter'];
        ids.forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            var n = Number(el.value) || 0;
            var pxVal = prev === 'mm' ? n * 96 / 25.4 : prev === 'in' ? n * 96 : n * 96 / 2.54;
            el.value = (next === 'mm' ? pxVal * 25.4 / 96 : next === 'in' ? pxVal / 96 : pxVal * 2.54 / 96).toFixed(2);
        });
        window._abenePsUnit = next;
        try { localStorage.setItem('abeneMarginUnit', next); } catch (e) {}
    };
    window.showPageSetupTab = function (tab) {
        if (tab !== 'paper' && tab !== 'bg') tab = 'margins';
        var margins = document.getElementById('psTabMargins');
        var paper = document.getElementById('psTabPaper');
        var bg = document.getElementById('psTabBg');
        if (margins) margins.style.display = tab === 'margins' ? 'block' : 'none';
        if (paper) paper.style.display = tab === 'paper' ? 'block' : 'none';
        if (bg) bg.style.display = tab === 'bg' ? 'block' : 'none';
        document.querySelectorAll('#pageSetupTabs button').forEach(function (b) {
            b.classList.toggle('on', b.getAttribute('data-ps-tab') === tab);
        });
    };
    window.openPageSetupDialog = function (tab) {
        window.openMarginsDialog();
        window.showPageSetupTab(tab === 'paper' || tab === 'bg' ? tab : 'margins');
    };
    window.openMarginsDialog = function () {
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var g = Number(A().pageGutter) || 0;
        var unitEl = document.getElementById('psMarginUnit');
        if (unitEl) unitEl.value = localStorage.getItem('abeneMarginUnit') || 'cm';
        window._abenePsUnit = psUnit();
        document.getElementById('mTop').value = pxToPs(m.top).toFixed(2);
        document.getElementById('mBottom').value = pxToPs(m.bottom).toFixed(2);
        document.getElementById('mLeft').value = pxToPs(m.left).toFixed(2);
        document.getElementById('mRight').value = pxToPs(m.right).toFixed(2);
        var gut = document.getElementById('mGutter');
        if (gut) gut.value = pxToPs(g).toFixed(2);
        var ps = document.getElementById('psPaperSize');
        if (ps) ps.value = A().pageSizeId || sizeIdFromPage(A().pageSize) || 'a4';
        var or = document.getElementById('psOrientation');
        if (or) or.value = A().pageOrientation || 'portrait';
        var col = document.getElementById('psColumns');
        if (col) col.value = String(A().pageColumns || '1');
        var rule = document.getElementById('psColRule');
        if (rule) rule.checked = !!A().pageColRule;
        var bg = document.getElementById('psPageBg');
        if (bg) {
            var edEl = ed();
            bg.value = (edEl && edEl.style.backgroundColor) ? rgbToHex(edEl.style.backgroundColor) : (localStorage.getItem('abenePageBg') || '#ffffff');
        }
        document.getElementById('marginsDialog').classList.add('visible');
        window.showPageSetupTab('margins');
    };
    function rgbToHex(c) {
        if (!c) return '#ffffff';
        if (c.charAt(0) === '#') return c.length === 4 ? ('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]) : c;
        var m = String(c).match(/\d+/g);
        if (!m || m.length < 3) return '#ffffff';
        return '#' + [0, 1, 2].map(function (i) {
            var h = Number(m[i]).toString(16);
            return h.length === 1 ? '0' + h : h;
        }).join('');
    }
    window.applyCustomMargins = function () {
        window.applyPageSetup();
    };
    window.applyPageSetup = function () {
        try { localStorage.setItem('abeneMarginUnit', psUnit()); } catch (e) {}
        var gutEl = document.getElementById('mGutter');
        A().pageGutter = gutEl ? psToPx(gutEl.value) : 0;
        try { localStorage.setItem('abeneGutter', String(A().pageGutter || 0)); } catch (e) {}
        window.setPageMargins({
            top: psToPx(document.getElementById('mTop').value),
            bottom: psToPx(document.getElementById('mBottom').value),
            left: psToPx(document.getElementById('mLeft').value),
            right: psToPx(document.getElementById('mRight').value)
        });
        var ps = document.getElementById('psPaperSize');
        if (ps && ps.value) window.abeneChangePaperSize(ps.value);
        var or = document.getElementById('psOrientation');
        if (or && or.value && typeof window.setOrientation === 'function') window.setOrientation(or.value);
        var col = document.getElementById('psColumns');
        if (col) window.applyPageColumns(col.value);
        var rule = document.getElementById('psColRule');
        A().pageColRule = !!(rule && rule.checked);
        try { localStorage.setItem('abeneColRule', A().pageColRule ? '1' : '0'); } catch (e) {}
        window.applyPageColumns(A().pageColumns || '1');
        var bg = document.getElementById('psPageBg');
        if (bg && bg.value) {
            try { localStorage.setItem('abenePageBg', bg.value); } catch (e) {}
            if (typeof window.changePageBg === 'function') window.changePageBg(bg.value);
            else {
                var editor = ed();
                if (editor) editor.style.backgroundColor = bg.value;
            }
            var ribbonBg = document.getElementById('pageBgColor');
            if (ribbonBg) ribbonBg.value = bg.value;
        }
        closeModal('marginsDialog');
    };
    window.setPageMargins = function (m) {
        A().pageMargins = m;
        var editor = ed();
        var left = (m.left || 0) + (Number(A().pageGutter) || 0);
        editor.style.padding = m.top + 'px ' + m.right + 'px ' + m.bottom + 'px ' + left + 'px';
        editor.style.setProperty('--pad-top', m.top + 'px');
        editor.style.setProperty('--pad-right', m.right + 'px');
        editor.style.setProperty('--pad-bottom', m.bottom + 'px');
        editor.style.setProperty('--pad-left', left + 'px');
        editor.style.setProperty('--write-h', Math.max(80, pageH() - m.top - m.bottom) + 'px');
        try { localStorage.setItem('abeneMargins', JSON.stringify(m)); } catch (e) {}
        if (typeof applyPageGeometry === 'function') applyPageGeometry();
        if (typeof updateRulerHandles === 'function') updateRulerHandles();
        if (typeof renderPageDecorations === 'function') renderPageDecorations();
        if (typeof refreshPagination === 'function') refreshPagination();
        if (window.abeneSyncLayoutUi) window.abeneSyncLayoutUi();
    };
    window.changeMargins = function (val) {
        var n = Number(val);
        if (n) window.setPageMargins({ top: n, bottom: n, left: n, right: n });
    };
    window.abeneChangePaperSize = function (val) {
        var size = PAGE_SIZES[val] || PAGE_SIZES.a4;
        A().pageSize = { w: size.w, h: size.h };
        A().pageSizeId = PAGE_SIZES[val] ? val : 'a4';
        try {
            localStorage.setItem('abenePageSize', JSON.stringify(A().pageSize));
            localStorage.setItem('abenePageSizeId', A().pageSizeId);
        } catch (e) {}
        if (typeof applyPageGeometry === 'function') applyPageGeometry();
        if (typeof refreshPagination === 'function') refreshPagination();
        if (window.abeneSyncLayoutUi) window.abeneSyncLayoutUi();
    };
    window.applyPageColumns = function (val) {
        var editor = ed();
        if (!editor) return;
        var n = String(val || '1');
        if (n !== '2' && n !== '3') n = '1';
        editor.classList.remove('abene-cols-1', 'abene-cols-2', 'abene-cols-3', 'abene-cols-rule');
        editor.style.columnCount = '';
        editor.style.columnGap = '';
        editor.style.columnRule = '';
        if (n !== '1') editor.classList.add('abene-cols-' + n);
        if (n !== '1' && A().pageColRule) editor.classList.add('abene-cols-rule');
        A().pageColumns = n;
        try { localStorage.setItem('abeneColumns', n); } catch (e) {}
        if (typeof refreshPagination === 'function') refreshPagination();
        if (window.abeneSyncLayoutUi) window.abeneSyncLayoutUi();
    };
    window.abeneSyncLayoutUi = function () {
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var ms = document.getElementById('marginSelect');
        if (ms) {
            var preset = marginPresetId(m);
            if (ms.querySelector('option[value="' + preset + '"]')) ms.value = preset;
        }
        var id = A().pageSizeId || sizeIdFromPage(A().pageSize);
        var paper = document.getElementById('paperSize');
        if (paper) {
            if (!paper.querySelector('option[value="' + id + '"]')) id = 'a4';
            paper.value = id;
        }
        var cols = document.getElementById('columnsSelect');
        if (cols) cols.value = String(A().pageColumns || '1');
        var btnP = document.getElementById('btnPortrait');
        var btnL = document.getElementById('btnLandscape');
        var ori = A().pageOrientation || 'portrait';
        if (btnP) btnP.classList.toggle('on', ori === 'portrait');
        if (btnL) btnL.classList.toggle('on', ori === 'landscape');
    };

    window.applyDocParagraphSpacing = function (preset) {
        var editor = ed();
        editor.classList.remove('abene-doc-compact', 'abene-doc-open');
        if (preset === 'compact') editor.classList.add('abene-doc-compact');
        if (preset === 'open') editor.classList.add('abene-doc-open');
        if (typeof showToast === 'function') showToast(tt('toastSpace', { s: preset }));
    };
    window.setThemeFonts = function (theme) {
        var map = { calibri: ['Calibri Light', 'Calibri'], cambria: ['Cambria', 'Cambria'], georgia: ['Georgia', 'Georgia'] };
        var pair = map[theme] || map.calibri;
        ed().style.fontFamily = pair[1];
        ed().querySelectorAll('h1, h2, .abene-title').forEach(function (h) { h.style.fontFamily = pair[0]; });
        var fam = document.getElementById('fontFamily');
        if (fam) fam.value = pair[1];
        if (typeof saveUndoState === 'function') saveUndoState();
    };

    window.updateRulerFromSelection = function () {
        var ruler = document.getElementById('ruler');
        if (!ruler) return;
        var m = A().pageMargins || { left: 96, right: 96, top: 96, bottom: 96 };
        var w = pageW();
        var padL = (m.left || 0) + (Number(A().pageGutter) || 0);
        var padR = m.right || 0;
        var block = getBlock() || lastIndentBlock;
        var leftInd = block ? parseFloat(block.style.marginLeft) || 0 : lastIndent.left;
        var rightInd = block ? parseFloat(block.style.marginRight) || 0 : lastIndent.right;
        var first = block ? parseFloat(block.style.textIndent) || 0 : lastIndent.first;
        var firstEl = document.getElementById('indentFirst');
        var leftEl = document.getElementById('indentLeft');
        var rightEl = document.getElementById('indentRight');
        if (firstEl) firstEl.style.left = (padL + leftInd + first) + 'px';
        if (leftEl) leftEl.style.left = (padL + leftInd) + 'px';
        if (rightEl) rightEl.style.left = (w - padR - rightInd) + 'px';
        if (block) {
            lastIndent.left = leftInd;
            lastIndent.right = rightInd;
            lastIndent.first = first;
            lastIndentBlock = block;
        }
        drawTabStops();
    };

    function ticksHtml(lengthPx, axis, offsetPx) {
        offsetPx = offsetPx || 0;
        var html = '';
        var n = Math.ceil(cm(lengthPx) * 4);
        for (var i = 0; i <= n; i++) {
            var pos = offsetPx + px(i / 4);
            if (pos > offsetPx + lengthPx + 0.5) break;
            var major = i % 4 === 0;
            var mid = i % 2 === 0;
            var size = major ? 11 : (mid ? 7 : 4);
            if (axis === 'h') {
                html += '<span class="ruler-tick h" style="left:' + pos + 'px;height:' + size + 'px"></span>';
                if (major && i > 0) html += '<span class="ruler-num" style="left:' + (pos + 2) + 'px;top:1px">' + (i / 4) + '</span>';
            } else {
                html += '<span class="ruler-tick v" style="top:' + pos + 'px;width:' + size + 'px"></span>';
                if (major && i > 0) html += '<span class="ruler-num" style="top:' + (pos + 1) + 'px;left:1px">' + (i / 4) + '</span>';
            }
        }
        return html;
    }

    function localPosOnEl(event, el, axis) {
        var rect = el.getBoundingClientRect();
        if (axis === 'y') {
            if (!rect.height) return 0;
            return (event.clientY - rect.top) * ((el.offsetHeight || rect.height) / rect.height);
        }
        if (!rect.width) return 0;
        return (event.clientX - rect.left) * ((el.offsetWidth || rect.width) / rect.width);
    }

    function applyMarginsLive(m) {
        m = {
            left: m.left, right: m.right, top: m.top, bottom: m.bottom
        };
        A().pageMargins = m;
        var editor = ed();
        if (!editor) return;
        var left = (m.left || 0) + (Number(A().pageGutter) || 0);
        editor.style.padding = m.top + 'px ' + m.right + 'px ' + m.bottom + 'px ' + left + 'px';
        editor.style.setProperty('--pad-top', m.top + 'px');
        editor.style.setProperty('--pad-right', m.right + 'px');
        editor.style.setProperty('--pad-bottom', m.bottom + 'px');
        editor.style.setProperty('--pad-left', left + 'px');
        editor.style.setProperty('--write-h', Math.max(80, pageH() - m.top - m.bottom) + 'px');
        try { localStorage.setItem('abeneMargins', JSON.stringify(m)); } catch (e) {}
        liveSyncChromeMargins(m);
        var editorNow = ed();
        if (editorNow) {
            abeneKeepBodyInWritingBands(editorNow, pageH(), m);
            keepSignClustersOnPage(editorNow, pageH(), m);
        }
        abeneScheduleBodyAlignToRuler(false);
    }

    function abeneScheduleBodyAlignToRuler(immediate) {
        clearTimeout(window._abeneRulerLayoutT);
        var run = function () {
            if (window._abeneLayingOut) {
                window._abeneRulerLayoutT = setTimeout(run, 40);
                return;
            }
            var holdDrag = !!window._abeneRulerDrag;
            window._abeneRulerLayoutOk = true;
            window._abeneRulerDrag = false;
            window._abenePointerDown = false;
            try {
                if (typeof window.abeneLayoutPageFlow === 'function') window.abeneLayoutPageFlow();
                liveSyncChromeMargins(A().pageMargins || {});
                if (typeof updateRulerHandles === 'function') updateRulerHandles();
            } finally {
                window._abeneRulerLayoutOk = false;
                window._abeneRulerDrag = holdDrag;
                if (holdDrag) window._abenePointerDown = true;
            }
        };
        if (immediate) run();
        else window._abeneRulerLayoutT = setTimeout(run, 50);
    }

    function liveSyncChromeMargins(m) {
        m = m || A().pageMargins || {};
        var chrome = document.getElementById('pageChrome');
        var h = pageH();
        var w = pageW();
        var ml = ((m.left || 0) + (Number(A().pageGutter) || 0)) + 'px';
        var mr = (m.right || 0) + 'px';
        if (chrome) {
            chrome.style.width = w + 'px';
            chrome.querySelectorAll('.page-header-zone').forEach(function (el) {
                var page = Math.max(1, Number(el.getAttribute('data-page')) || 1);
                el.style.top = ((page - 1) * h) + 'px';
                el.style.height = (m.top || 0) + 'px';
                el.style.setProperty('--ml', ml);
                el.style.setProperty('--mr', mr);
            });
            chrome.querySelectorAll('.page-footer-zone').forEach(function (el) {
                var page = Math.max(1, Number(el.getAttribute('data-page')) || 1);
                el.style.top = ((page - 1) * h + h - (m.bottom || 0)) + 'px';
                el.style.height = (m.bottom || 0) + 'px';
                el.style.setProperty('--ml', ml);
                el.style.setProperty('--mr', mr);
            });
        }
        var editor = ed();
        if (editor) {
            editor.querySelectorAll('.abene-cover, .abene-titlepage').forEach(function (el) {
                el.style.maxHeight = Math.max(80, h - (m.top || 0) - (m.bottom || 0)) + 'px';
            });
        }
        if (typeof updateRulerHandles === 'function') updateRulerHandles();
    }

    function showMarginTip(side, pxVal, event) {
        var tip = document.getElementById('rulerMarginTip');
        if (!tip) return;
        var names = { left: tt('rulerMarginLeft'), right: tt('rulerMarginRight'), top: tt('rulerMarginTop'), bottom: tt('rulerMarginBottom') };
        tip.textContent = (names[side] || '') + ' · ' + cm(pxVal).toFixed(2) + ' cm';
        tip.classList.add('on');
        if (event) {
            tip.style.position = 'fixed';
            tip.style.left = (event.clientX + 14) + 'px';
            tip.style.top = (event.clientY + 16) + 'px';
            if (tip.parentNode !== document.body) document.body.appendChild(tip);
        }
    }

    function hideMarginTip() {
        var tip = document.getElementById('rulerMarginTip');
        if (!tip) return;
        tip.classList.remove('on');
        var ruler = document.getElementById('ruler');
        if (ruler && tip.parentNode !== ruler) ruler.appendChild(tip);
        tip.style.position = '';
        tip.style.left = '';
        tip.style.top = '';
    }

    window.initRuler = function () {
        var ruler = document.getElementById('ruler');
        var editor = ed();
        if (!ruler || !editor) return;
        var w = pageW();
        var h = pageH();
        ruler.style.width = w + 'px';
        editor.style.setProperty('--page-w', w + 'px');
        editor.style.setProperty('--page-h', h + 'px');
        var html = '<div class="ruler-white-zone"></div>' + ticksHtml(w, 'h', 0);
        html += '<span class="ruler-handle horizontal" data-ruler-side="left" title="' + tt('rulerMarginLeft') + '"></span>' +
            '<span class="ruler-handle horizontal" data-ruler-side="right" title="' + tt('rulerMarginRight') + '"></span>' +
            '<span class="ruler-indent-first" id="indentFirst" title="Première ligne"></span>' +
            '<span class="ruler-indent-left" id="indentLeft" title="Retrait gauche / suspendu"></span>' +
            '<span class="ruler-indent-right" id="indentRight" title="Retrait droit"></span>' +
            '<span id="rulerTabs"></span>' +
            '<span class="ruler-margin-tip" id="rulerMarginTip"></span>';
        ruler.innerHTML = html;
        drawVerticalRuler(1);
        updateRulerHandles();
        bindRulerEvents(ruler);
        if (!ruler.dataset.abeneBound) {
            ruler.dataset.abeneBound = '1';
            ruler.addEventListener('click', function (ev) {
                if (ev.target.id === 'indentFirst' || ev.target.id === 'indentLeft' || ev.target.id === 'indentRight') return;
                if (ev.target.classList.contains('ruler-handle') || ev.target.classList.contains('ruler-tab-stop')) return;
                var rect = ruler.getBoundingClientRect();
                var x = ev.clientX - rect.left;
                var m = A().pageMargins || { left: 96, right: 96 };
                if (x <= m.left || x >= w - m.right) return;
                var kind = (document.getElementById('rulerTabKind') || {}).value || 'left';
                currentTabStops.push({ pos: x, align: kind });
                currentTabStops.sort(function (a, b) { return a.pos - b.pos; });
                drawTabStops();
            });
        }
    };

    function drawVerticalRuler(pages) {
        var vertical = document.getElementById('verticalRuler');
        if (!vertical) return;
        if (window._abeneRulerDrag) {
            if (typeof updateRulerHandles === 'function') updateRulerHandles();
            return;
        }
        var h = pageH();
        var m = A().pageMargins || { top: 96, bottom: 96 };
        pages = Math.max(1, pages || 1);
        var totalH = pages * h;
        vertical.style.height = totalH + 'px';
        vertical.style.minHeight = totalH + 'px';
        var vHtml = '';
        for (var p = 0; p < pages; p++) {
            var top = p * h;
            var bodyTop = top + m.top;
            var bodyH = Math.max(8, h - m.top - m.bottom);
            vHtml += '<div class="v-ruler-white" style="top:' + bodyTop + 'px;height:' + bodyH + 'px"></div>';
            vHtml += ticksHtml(h, 'v', top);
            if (p < pages - 1) {
                vHtml += '<div class="v-ruler-gap" style="top:' + (top + h - PAGE_SEAM) + 'px;height:' + PAGE_SEAM + 'px"></div>';
            }
            vHtml += '<span class="ruler-handle vertical" data-ruler-side="top" data-page="' + p + '" title="' + tt('rulerMarginTop') + '" style="top:' + (top + m.top) + 'px"></span>' +
                '<span class="ruler-handle vertical" data-ruler-side="bottom" data-page="' + p + '" title="' + tt('rulerMarginBottom') + '" style="top:' + (top + h - m.bottom) + 'px"></span>';
        }
        vertical.innerHTML = vHtml;
    }

    function bindRulerEvents(ruler) {
        var setIndent = function (event, type) {
            event.preventDefault();
            var w = pageW();
            var m = A().pageMargins || { left: 96, right: 96 };
            var padL = (m.left || 0) + (Number(A().pageGutter) || 0);
            var padR = m.right || 0;
            var x = localPosOnEl(event, ruler, 'x');
            var position = Math.max(padL, Math.min(w - padR, x));
            var el = document.getElementById(type);
            if (el) el.style.left = position + 'px';
            applyParagraphIndent(type, position);
            if (typeof updateRulerFromSelection === 'function') updateRulerFromSelection();
        };
        ['indentFirst', 'indentLeft', 'indentRight'].forEach(function (type) {
            var handle = document.getElementById(type);
            if (!handle) return;
            handle.addEventListener('pointerdown', function (event) {
                event.stopPropagation();
                handle.setPointerCapture(event.pointerId);
                setIndent(event, type);
                handle.onpointermove = function (move) { setIndent(move, type); };
                handle.onpointerup = function () { handle.onpointermove = null; if (typeof saveUndoState === 'function') saveUndoState(); abeneScheduleBodyAlignToRuler(true); };
            });
        });
        if (!window._abeneRulerMoveBound) {
            window._abeneRulerMoveBound = true;
            document.addEventListener('pointerdown', function (event) {
                var handle = event.target && event.target.closest && event.target.closest('.ruler-handle');
                if (!handle) return;
                event.preventDefault();
                event.stopPropagation();
                window._abeneRulerDrag = true;
                window._abenePointerDown = true;
                A().rulerDrag = { side: handle.dataset.rulerSide || 'top', el: handle };
                handle.classList.add('is-drag');
                try { handle.setPointerCapture(event.pointerId); } catch (err) {}
            }, true);
            document.addEventListener('pointermove', function (event) {
                if (!A().rulerDrag) return;
                var src = A().pageMargins || {};
                var m = {
                    left: Number(src.left) || 96,
                    right: Number(src.right) || 96,
                    top: Number(src.top) || 96,
                    bottom: Number(src.bottom) || 96
                };
                var w = pageW();
                var h = pageH();
                var side = A().rulerDrag.side;
                if (side === 'top' || side === 'bottom') {
                    var vertical = document.getElementById('verticalRuler');
                    if (!vertical) return;
                    var y = localPosOnEl(event, vertical, 'y');
                    var yInPage = ((y % h) + h) % h;
                    var position = side === 'top' ? yInPage : (h - yInPage);
                    m[side] = Math.max(36, Math.min(220, position));
                } else {
                    var rulerEl = document.getElementById('ruler');
                    if (!rulerEl) return;
                    var x = localPosOnEl(event, rulerEl, 'x');
                    var pos = side === 'left' ? x : (w - x);
                    m[side] = Math.max(24, Math.min(260, pos));
                }
                applyMarginsLive(m);
                showMarginTip(side, m[side], event);
            });
            document.addEventListener('pointerup', function () {
                if (!A().rulerDrag) return;
                var handle = A().rulerDrag.el;
                if (handle && handle.classList) handle.classList.remove('is-drag');
                A().rulerDrag = null;
                clearTimeout(window._abeneRulerLayoutT);
                window._abeneRulerDrag = false;
                window._abenePointerDown = false;
                hideMarginTip();
                var m = A().pageMargins;
                if (m && typeof window.setPageMargins === 'function') window.setPageMargins(m);
                else abeneScheduleBodyAlignToRuler(true);
            });
        }
    }

    window.updateRulerHandles = function () {
        var ruler = document.getElementById('ruler');
        var vertical = document.getElementById('verticalRuler');
        var m = A().pageMargins || { left: 96, right: 96, top: 96, bottom: 96 };
        var w = pageW();
        var h = pageH();
        if (ruler) {
            ruler.style.width = w + 'px';
            var left = ruler.querySelector('[data-ruler-side="left"]');
            var right = ruler.querySelector('[data-ruler-side="right"]');
            if (left) left.style.left = (m.left / w * 100) + '%';
            if (right) right.style.left = ((w - m.right) / w * 100) + '%';
            var zone = ruler.querySelector('.ruler-white-zone');
            if (zone) { zone.style.left = m.left + 'px'; zone.style.width = Math.max(0, w - m.left - m.right) + 'px'; }
        }
        if (vertical) {
            vertical.querySelectorAll('[data-ruler-side="top"]').forEach(function (el) {
                var p = Number(el.getAttribute('data-page')) || 0;
                el.style.top = (p * h + m.top) + 'px';
            });
            vertical.querySelectorAll('[data-ruler-side="bottom"]').forEach(function (el) {
                var p = Number(el.getAttribute('data-page')) || 0;
                el.style.top = (p * h + h - m.bottom) + 'px';
            });
            vertical.querySelectorAll('.v-ruler-white').forEach(function (el, idx) {
                el.style.top = (idx * h + m.top) + 'px';
                el.style.height = Math.max(8, h - m.top - m.bottom) + 'px';
            });
        }
        window.updateRulerFromSelection();
    };

    function indentTargetBlocks() {
        var editor = ed();
        var blocks = [];
        var sel = window.getSelection();
        if (editor && sel && sel.rangeCount && !sel.isCollapsed) {
            try {
                var range = sel.getRangeAt(0);
                editor.querySelectorAll('p, h1, h2, h3, h4, h5, h6, blockquote, pre, li').forEach(function (el) {
                    if (range.intersectsNode(el)) blocks.push(el);
                });
            } catch (err) {}
        }
        if (!blocks.length) {
            var one = getBlock() || lastIndentBlock;
            if (!one && editor) one = editor.querySelector('p, h1, h2, h3, h4, h5, h6, blockquote, pre, li');
            if (one && editor && !editor.contains(one)) one = null;
            if (one) blocks.push(one);
        }
        if (blocks[0]) lastIndentBlock = blocks[0];
        return blocks;
    }

    window.applyParagraphIndent = function (type, position) {
        var blocks = indentTargetBlocks();
        if (!blocks.length) return;
        var m = A().pageMargins || { left: 96, right: 96 };
        var w = pageW();
        var padL = (m.left || 0) + (Number(A().pageGutter) || 0);
        var padR = m.right || 0;
        position = Math.max(padL, Math.min(w - padR, Number(position) || padL));
        blocks.forEach(function (block) {
            if (!block || !block.style) return;
            if (type === 'indentFirst') {
                var bodyLeft = parseFloat(block.style.marginLeft) || 0;
                block.style.textIndent = (position - padL - bodyLeft) + 'px';
            }
            if (type === 'indentLeft') {
                var firstAbs = padL + (parseFloat(block.style.marginLeft) || 0) + (parseFloat(block.style.textIndent) || 0);
                if (firstAbs < padL) firstAbs = padL;
                block.style.marginLeft = Math.max(0, position - padL) + 'px';
                block.style.textIndent = (firstAbs - position) + 'px';
            }
            if (type === 'indentRight') {
                block.style.marginRight = Math.max(0, w - padR - position) + 'px';
            }
        });
        var block = blocks[0];
        lastIndent.left = parseFloat(block.style.marginLeft) || 0;
        lastIndent.right = parseFloat(block.style.marginRight) || 0;
        lastIndent.first = parseFloat(block.style.textIndent) || 0;
        if (typeof abeneScheduleBodyAlignToRuler === 'function') abeneScheduleBodyAlignToRuler(false);
    };

    function drawTabStops() {
        var box = document.getElementById('rulerTabs');
        if (!box) return;
        box.innerHTML = currentTabStops.map(function (t, i) {
            return '<span class="ruler-tab-stop ' + t.align + '" data-tab="' + i + '" style="left:' + t.pos + 'px" title="Taquet ' + t.align + '"></span>';
        }).join('');
        box.querySelectorAll('.ruler-tab-stop').forEach(function (el) {
            el.addEventListener('dblclick', function (ev) {
                ev.stopPropagation();
                currentTabStops.splice(Number(el.dataset.tab), 1);
                drawTabStops();
            });
        });
    }

    function isTrailingBlank(el) {
        if (!el || el.nodeType !== 1) return true;
        if (el.classList.contains('abene-page-flow')) return true;
        if (el.classList.contains('page-break-marker')) return false;
        if (el.hasAttribute('data-abene-block')) return false;
        if (el.tagName !== 'P') return false;
        if (el.querySelector('img, table, canvas, video, svg, hr, [data-abene-block]')) return false;
        var t = String(el.innerText || '').replace(/[\u200b\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();
        return !t;
    }

    function lastUsedChild(editor) {
        var n = editor.lastElementChild;
        while (n && (n.classList.contains('abene-page-flow') || n.classList.contains('abene-footnotes') ||
            n.classList.contains('watermark') || n.classList.contains('abene-wm') ||
            n.getAttribute('data-abene-notes') === 'footnotes')) n = n.previousElementSibling;
        // Skip trailing blanks AND terminal page-breaks (breaks that only leave blank landing pads).
        while (n) {
            if (isTrailingBlank(n)) {
                n = n.previousElementSibling;
                while (n && n.classList.contains('abene-page-flow')) n = n.previousElementSibling;
                continue;
            }
            if (n.classList.contains('page-break-marker')) {
                n = n.previousElementSibling;
                while (n && n.classList.contains('abene-page-flow')) n = n.previousElementSibling;
                continue;
            }
            break;
        }
        return n;
    }

    window.abeneCountUsedPages = function (editor) {
        editor = editor || ed();
        var h = pageH();
        if (!editor || !h) return 1;
        // Peel trailing blanks/flow; each terminal page-break adds exactly one sheet.
        // Avoid marker.y+2 which created phantom pages when the marker already sat on a boundary.
        var n = editor.lastElementChild;
        var trailingBreakPages = 0;
        while (n) {
            if (n.classList.contains('abene-page-flow') || n.classList.contains('abene-footnotes') ||
                n.classList.contains('watermark') || n.classList.contains('abene-wm') ||
                n.getAttribute('data-abene-notes') === 'footnotes') {
                n = n.previousElementSibling;
                continue;
            }
            if (isTrailingBlank(n)) {
                n = n.previousElementSibling;
                continue;
            }
            if (n.classList.contains('page-break-marker')) {
                trailingBreakPages++;
                n = n.previousElementSibling;
                continue;
            }
            break;
        }
        if (!n) return Math.max(1, trailingBreakPages || 1);
        var top = yInEditor(n, editor);
        var bottom = top + (n.offsetHeight || 0);
        var pages = Math.max(1, Math.ceil((bottom - 4) / h));
        return pages + trailingBreakPages;
    };

    window.abeneFitEditorSheets = function (editor) {
        editor = editor || ed();
        var h = pageH();
        if (!editor) return 1;
        editor.style.height = 'auto';
        editor.style.minHeight = h + 'px';
        var pages = window.abeneCountUsedPages(editor);
        editor.style.minHeight = (pages * h) + 'px';
        return pages;
    };

    function wmDefaultColor() { return 'rgba(180,180,180,0.35)'; }
    function wmClampSize(n) {
        n = Number(n);
        if (!isFinite(n) || n < 24) return 56;
        if (n > 120) return 120;
        return n;
    }
    function wmNormalizeColor(c) {
        c = String(c || '').trim();
        if (!c) return wmDefaultColor();
        if (/^rgba?\(/i.test(c)) return c;
        var hex = c.replace('#', '');
        if (hex.length === 3) hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) return wmDefaultColor();
        var n = parseInt(hex, 16);
        if (!isFinite(n)) return wmDefaultColor();
        return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',0.35)';
    }
    function wmToHex(css) {
        var m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(css || '');
        if (!m) return '#c8c8c8';
        function h(n) { return ('0' + Number(n).toString(16)).slice(-2); }
        return '#' + h(m[1]) + h(m[2]) + h(m[3]);
    }
    window.abeneReadWatermarkSpec = function (editor) {
        editor = editor || ed();
        if (!editor) return null;
        var first = editor.querySelector(':scope > .watermark');
        var text = (editor.getAttribute('data-abene-wm') || (first && first.getAttribute('data-abene-wm')) || (first && first.textContent) || '').trim();
        if (!text) return null;
        var color = editor.getAttribute('data-abene-wm-color') || (first && first.getAttribute('data-abene-wm-color')) || '';
        if (!color && first && first.style && first.style.color) color = first.style.color;
        color = color || wmDefaultColor();
        var size = parseFloat(editor.getAttribute('data-abene-wm-size') || (first && first.getAttribute('data-abene-wm-size')) || '');
        if (!size && first && first.style) size = parseFloat(first.style.fontSize);
        return { text: text, color: color, size: wmClampSize(size), hex: wmToHex(color) };
    };
    window.abeneLayoutWatermarks = function (editor, pageCount) {
        editor = editor || ed();
        if (!editor || window._abeneWmLayout) return;
        window._abeneWmLayout = true;
        try {
            var spec = window.abeneReadWatermarkSpec(editor);
            Array.prototype.slice.call(editor.querySelectorAll(':scope > .watermark')).forEach(function (n) { n.remove(); });
            if (!spec || !spec.text) {
                editor.removeAttribute('data-abene-wm');
                editor.removeAttribute('data-abene-wm-color');
                editor.removeAttribute('data-abene-wm-size');
                return;
            }
            editor.setAttribute('data-abene-wm', spec.text);
            editor.setAttribute('data-abene-wm-color', spec.color);
            editor.setAttribute('data-abene-wm-size', String(spec.size));
            var h = pageH();
            var pages = Number(pageCount);
            if (!isFinite(pages) || pages < 1) {
                pages = window.abeneCountUsedPages ? window.abeneCountUsedPages(editor) : 1;
            }
            if (pages > 80) pages = 80;
            var i;
            for (i = pages - 1; i >= 0; i--) {
                var watermark = document.createElement('div');
                watermark.className = 'watermark';
                watermark.setAttribute('data-abene-wm', spec.text);
                watermark.setAttribute('data-abene-wm-color', spec.color);
                watermark.setAttribute('data-abene-wm-size', String(spec.size));
                watermark.setAttribute('aria-hidden', 'true');
                watermark.contentEditable = 'false';
                watermark.textContent = spec.text;
                watermark.style.cssText = 'position:absolute;left:50%;top:' + ((i * h) + (h / 2)) +
                    'px;transform:translate(-50%,-50%) rotate(-45deg);font-size:' + spec.size +
                    'pt;color:' + spec.color + ';font-weight:bold;pointer-events:none;white-space:nowrap;z-index:0;user-select:none;letter-spacing:0.08em;';
                editor.insertBefore(watermark, editor.firstChild);
            }
        } finally {
            window._abeneWmLayout = false;
        }
    };
    window.abeneApplyWatermarkSpec = function (spec, opts) {
        spec = spec || {};
        opts = opts || {};
        var editor = ed();
        if (!editor) return;
        var prev = window.abeneReadWatermarkSpec(editor);
        var text = spec.text != null ? String(spec.text).trim() : ((prev && prev.text) || '');
        var color = wmNormalizeColor(spec.color || (prev && prev.color) || wmDefaultColor());
        var size = spec.size != null ? wmClampSize(spec.size) : ((prev && prev.size) || 56);
        Array.prototype.slice.call(editor.querySelectorAll(':scope > .watermark')).forEach(function (n) { n.remove(); });
        if (!text) {
            editor.removeAttribute('data-abene-wm');
            editor.removeAttribute('data-abene-wm-color');
            editor.removeAttribute('data-abene-wm-size');
            if (typeof saveUndoState === 'function') saveUndoState();
            if (typeof window.abeneSchedulePageFlow === 'function') window.abeneSchedulePageFlow(true);
            if (opts.toast && typeof showToast === 'function') showToast(tt('wmCleared') || tt('wmRemove'));
            return;
        }
        var seed = document.createElement('div');
        seed.className = 'watermark';
        seed.textContent = text;
        seed.setAttribute('data-abene-wm', text);
        seed.setAttribute('data-abene-wm-color', color);
        seed.setAttribute('data-abene-wm-size', String(size));
        seed.contentEditable = 'false';
        editor.insertBefore(seed, editor.firstChild);
        editor.setAttribute('data-abene-wm', text);
        editor.setAttribute('data-abene-wm-color', color);
        editor.setAttribute('data-abene-wm-size', String(size));
        window.abeneLayoutWatermarks(editor);
        if (typeof saveUndoState === 'function') saveUndoState();
        if (typeof window.abeneSchedulePageFlow === 'function') window.abeneSchedulePageFlow(true);
        if (opts.toast && typeof showToast === 'function') showToast(tt('wmApplied') || text);
    };

    function writingStart(page, h, m) {
        return page * h + (m.top || 0);
    }
    function writingLimit(page, h, m) {
        var extra = 0;
        if (window.ABENE && window.ABENE.Notes && typeof window.ABENE.Notes.spaceForPage === 'function') {
            extra = window.ABENE.Notes.spaceForPage(page) || 0;
        }
        var start = page * h + (m.top || 0);
        var limit = (page + 1) * h - (m.bottom || 0) - extra;
        return Math.max(start + 80, limit);
    }
    function nextWritingStart(page, h, m) {
        return (page + 1) * h + (m.top || 0);
    }

    window.abeneYInEditor = yInEditor;
    function yInEditor(el, editor) {
        if (!el || !editor) return 0;
        try {
            var er = editor.getBoundingClientRect();
            var rr = el.getBoundingClientRect();
            if (er.height) {
                return (rr.top - er.top) * (editor.offsetHeight / er.height);
            }
        } catch (err) {}
        var y = 0;
        var n = el;
        while (n && n !== editor) {
            y += n.offsetTop || 0;
            var next = n.offsetParent;
            if (!next || next === editor) break;
            if (editor.contains(next)) {
                n = next;
                continue;
            }
            break;
        }
        var pad = 0;
        try { pad = parseFloat(window.getComputedStyle(editor).paddingTop) || 0; } catch (err2) {}
        return y + pad;
    }

    function yRangeInEditor(range, editor, edge) {
        if (!range || !editor) return 0;
        try {
            var er = editor.getBoundingClientRect();
            var b = range.getBoundingClientRect();
            if (!er.height) return 0;
            var raw = edge === 'bottom' ? b.bottom : b.top;
            return (raw - er.top) * (editor.offsetHeight / er.height);
        } catch (err) {
            return 0;
        }
    }

    function isLayoutSkipNode(node) {
        if (!node) return true;
        var el = node.nodeType === 1 ? node : node.parentElement;
        if (!el || !el.closest) return false;
        return !!(el.closest('.abene-page-flow, .page-chrome, .page-header-zone, .page-footer-zone, .page-fn-zone, [data-abene-cloned-head]'));
    }

    function saveCaretBookmark(editor) {
        var sel = window.getSelection();
        if (!sel.rangeCount) return null;
        var r = sel.getRangeAt(0);
        if (!editor.contains(r.startContainer) && r.startContainer !== editor) return null;
        var walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                return isLayoutSkipNode(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
            }
        });
        var pos = 0;
        var n;
        var start = 0;
        var found = false;
        while ((n = walker.nextNode())) {
            if (n === r.startContainer) {
                start = pos + r.startOffset;
                found = true;
                break;
            }
            pos += n.nodeValue.length;
        }
        if (!found && r.startContainer.nodeType === 1) {
            start = pos;
        }
        return {
            node: r.startContainer,
            offset: r.startOffset,
            endNode: r.endContainer,
            endOffset: r.endOffset,
            start: start,
            collapsed: r.collapsed
        };
    }

    function restoreCaretBookmark(editor, bm) {
        if (!bm) return;
        var sel = window.getSelection();
        function clampOff(node, off) {
            if (!node) return 0;
            var max = node.nodeType === 3 ? node.nodeValue.length : node.childNodes.length;
            return Math.max(0, Math.min(off, max));
        }
        if (bm.node && editor.contains(bm.node) && !isLayoutSkipNode(bm.node)) {
            try {
                var r = document.createRange();
                r.setStart(bm.node, clampOff(bm.node, bm.offset));
                if (!bm.collapsed && bm.endNode && editor.contains(bm.endNode) && !isLayoutSkipNode(bm.endNode)) {
                    r.setEnd(bm.endNode, clampOff(bm.endNode, bm.endOffset));
                } else {
                    r.collapse(true);
                }
                sel.removeAllRanges();
                sel.addRange(r);
                return;
            } catch (err) {}
        }
        var walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                return isLayoutSkipNode(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
            }
        });
        var pos = 0;
        var n;
        var target = Math.max(0, bm.start || 0);
        while ((n = walker.nextNode())) {
            var len = n.nodeValue.length;
            if (pos + len >= target) {
                try {
                    var r2 = document.createRange();
                    r2.setStart(n, Math.max(0, Math.min(len, target - pos)));
                    r2.collapse(true);
                    sel.removeAllRanges();
                    sel.addRange(r2);
                } catch (err2) {}
                return;
            }
            pos += len;
        }
        try {
            var end = document.createRange();
            end.selectNodeContents(editor);
            end.collapse(false);
            sel.removeAllRanges();
            sel.addRange(end);
        } catch (err3) {}
    }

    function mergeContinuedTables(root) {
        if (!root || !root.querySelectorAll) return;
        var list = Array.prototype.slice.call(root.querySelectorAll('table[data-abene-cont]'));
        var i;
        for (i = list.length - 1; i >= 0; i--) {
            var t = list[i];
            if (!t.parentNode) continue;
            var prev = t.previousElementSibling;
            while (prev && prev.classList && prev.classList.contains('abene-page-flow')) prev = prev.previousElementSibling;
            if (!prev || prev.tagName !== 'TABLE') {
                t.removeAttribute('data-abene-cont');
                continue;
            }
            var dest = prev.tBodies[0] || prev;
            var srcRows = Array.prototype.slice.call(t.rows);
            srcRows.forEach(function (tr) {
                if (tr.getAttribute('data-abene-cloned-head')) return;
                if (t.tHead && tr.parentNode === t.tHead) return;
                dest.appendChild(tr);
            });
            t.parentNode.removeChild(t);
        }
    }

    function mergeContinuedBlocks(root) {
        if (!root || !root.querySelectorAll) return;
        var list = Array.prototype.slice.call(root.querySelectorAll('[data-abene-cont="p"]'));
        var i;
        for (i = list.length - 1; i >= 0; i--) {
            var t = list[i];
            if (!t.parentNode) continue;
            var prev = t.previousElementSibling;
            while (prev && prev.classList && prev.classList.contains('abene-page-flow')) prev = prev.previousElementSibling;
            if (!prev || prev.tagName !== t.tagName) {
                t.removeAttribute('data-abene-cont');
                continue;
            }
            while (t.firstChild) prev.appendChild(t.firstChild);
            t.parentNode.removeChild(t);
        }
    }

    function mergeContinuedContainers(root) {
        if (!root || !root.querySelectorAll) return;
        var list = Array.prototype.slice.call(root.querySelectorAll('[data-abene-cont="block"]'));
        var i;
        for (i = list.length - 1; i >= 0; i--) {
            var t = list[i];
            if (!t.parentNode) continue;
            var prev = t.previousElementSibling;
            while (prev && prev.classList && prev.classList.contains('abene-page-flow')) prev = prev.previousElementSibling;
            if (!prev || prev.tagName !== t.tagName) {
                var orphanKind = t.getAttribute('data-abene-origin-block');
                if (orphanKind) t.setAttribute('data-abene-block', orphanKind);
                t.removeAttribute('data-abene-cont');
                t.removeAttribute('data-abene-origin-block');
                continue;
            }
            while (t.firstChild) prev.appendChild(t.firstChild);
            t.parentNode.removeChild(t);
        }
    }

    function clampOverflowMedia(editor, writeH) {
        editor.querySelectorAll('img, video, canvas, svg').forEach(function (el) {
            if (el.closest && el.closest('.page-chrome, .hf-brand')) return;
            if (el.offsetHeight > writeH + 8) {
                el.style.maxHeight = writeH + 'px';
                el.style.width = 'auto';
                el.style.objectFit = 'contain';
            }
        });
    }

    function ensureTableColgroup(table) {
        var colg = table.querySelector('colgroup');
        if (colg) return colg;
        var row = table.rows[0];
        if (!row || !row.cells.length) return null;
        colg = document.createElement('colgroup');
        var i;
        for (i = 0; i < row.cells.length; i++) {
            var col = document.createElement('col');
            col.style.width = row.cells[i].offsetWidth + 'px';
            colg.appendChild(col);
        }
        table.insertBefore(colg, table.firstChild);
        return colg;
    }

    function headerRowsForClone(table) {
        if (table && table.getAttribute && table.getAttribute('data-abene-repeat-head') === '0') return [];
        var out = [];
        if (table.tHead && table.tHead.rows.length) {
            Array.prototype.forEach.call(table.tHead.rows, function (hr) { out.push(hr); });
            return out;
        }
        var first = table.rows[0];
        if (first && first.cells.length && first.querySelector('th') && !first.querySelector('td')) out.push(first);
        return out;
    }

    function trySplitList(list, limit, editor) {
        if (!list || (list.tagName !== 'UL' && list.tagName !== 'OL')) return false;
        var items = [];
        var node = list.firstElementChild;
        while (node) {
            if (node.tagName === 'LI') items.push(node);
            node = node.nextElementSibling;
        }
        if (items.length < 2) return false;
        var splitAt = -1;
        var i;
        for (i = 0; i < items.length; i++) {
            var li = items[i];
            var top = yInEditor(li, editor);
            var bottom = top + li.offsetHeight;
            if (bottom <= limit + 1) continue;
            if (i === 0) {
                var nested = null;
                var child = li.firstElementChild;
                while (child) {
                    if (child.tagName === 'UL' || child.tagName === 'OL') nested = child;
                    child = child.nextElementSibling;
                }
                if (nested && trySplitList(nested, limit, editor)) return true;
                return false;
            }
            splitAt = i;
            break;
        }
        if (splitAt < 1) return false;
        var clone = list.cloneNode(false);
        clone.removeAttribute('id');
        clone.setAttribute('data-abene-cont', 'list');
        if (list.tagName === 'OL') {
            var start = Number(list.getAttribute('start') || list.start || 1) || 1;
            clone.setAttribute('start', String(start + splitAt));
            try { clone.start = start + splitAt; } catch (errStart) {}
        }
        for (i = splitAt; i < items.length; i++) clone.appendChild(items[i]);
        if (!clone.children.length) return false;
        if (list.nextSibling) list.parentNode.insertBefore(clone, list.nextSibling);
        else list.parentNode.appendChild(clone);
        if (!list.querySelector('li')) {
            if (clone.parentNode) clone.parentNode.removeChild(clone);
            return false;
        }
        return true;
    }

    function isUnsplittableTable(table) {
        if (!table) return false;
        var cn = ' ' + (table.className || '') + ' ';
        if (/\sgr-(signs|letterhead|meta|parties|totals)\s/.test(cn)) return true;
        if (table.closest && (table.closest('.gr-sign-block') || table.closest('.gr-letterhead'))) return true;
        return false;
    }

    function trySplitTable(table, limit, editor) {
        if (isUnsplittableTable(table)) return false;
        if (window.ABENE && window.ABENE.Tables && window.ABENE.Tables.useEngine !== false &&
            typeof window.ABENE.Tables.trySplit === 'function') {
            return window.ABENE.Tables.trySplit(table, limit, editor, {
                yInEditor: yInEditor,
                ensureColgroup: ensureTableColgroup,
                headerRows: headerRowsForClone
            });
        }
        return trySplitTableLegacy(table, limit, editor);
    }

    function trySplitTableLegacy(table, limit, editor) {
        if (!table || table.tagName !== 'TABLE') return false;
        if (isUnsplittableTable(table)) return false;
        var rows = Array.prototype.slice.call(table.rows || []);
        if (rows.length < 2) return false;
        var splitAt = -1;
        var r, top, bot;
        for (r = 0; r < rows.length; r++) {
            top = yInEditor(rows[r], editor);
            bot = top + rows[r].offsetHeight;
            if (bot > limit + 1) { splitAt = r; break; }
        }
        if (splitAt < 1) return false;
        var heads = headerRowsForClone(table);
        var headCount = table.tHead ? table.tHead.rows.length : 0;
        if (headCount && splitAt < headCount) return false;
        var colg = ensureTableColgroup(table);
        var clone = table.cloneNode(false);
        clone.setAttribute('data-abene-cont', '1');
        clone.removeAttribute('id');
        if (table.style && table.style.cssText) clone.style.cssText = table.style.cssText;
        if (!clone.style.width) clone.style.width = table.offsetWidth + 'px';
        if (colg) clone.appendChild(colg.cloneNode(true));
        if (heads.length) {
            var nh = document.createElement('thead');
            heads.forEach(function (hr) {
                var copy = hr.cloneNode(true);
                copy.setAttribute('data-abene-cloned-head', '1');
                copy.setAttribute('contenteditable', 'false');
                nh.appendChild(copy);
            });
            clone.appendChild(nh);
        }
        var body = document.createElement('tbody');
        if (table.tBodies[0] && table.tBodies[0].className) body.className = table.tBodies[0].className;
        clone.appendChild(body);
        for (r = splitAt; r < rows.length; r++) {
            if (table.tHead && rows[r].parentNode === table.tHead) continue;
            body.appendChild(rows[r]);
        }
        if (!body.rows.length) return false;
        if (table.nextSibling) table.parentNode.insertBefore(clone, table.nextSibling);
        else table.parentNode.appendChild(clone);
        return true;
    }

    function canSplitBlock(el) {
        if (!el || el.nodeType !== 1) return false;
        if (el.classList.contains('page-break-marker') || el.classList.contains('abene-page-flow')) return false;
        if (el.hasAttribute('data-abene-block')) return false;
        if (/^(TABLE|IMG|HR|UL|OL|LI|FIGURE|VIDEO|CANVAS|THEAD|TBODY|TR|TD|TH)$/.test(el.tagName)) return false;
        if (el.querySelector('table, img, video, canvas, .page-break-marker, [data-abene-block]')) return false;
        return /^(P|H1|H2|H3|H4|H5|H6|BLOCKQUOTE|PRE)$/.test(el.tagName);
    }

    function snapSplitOffset(node, off) {
        var s = node.nodeValue || '';
        if (off <= 0 || off >= s.length) return off;
        if (/\s/.test(s.charAt(off)) || /\s/.test(s.charAt(off - 1))) return off;
        var k = off;
        while (k > 0 && !/\s/.test(s.charAt(k - 1))) k--;
        return k > 0 ? k : off;
    }

    function trySplitBlock(el, limit, editor) {
        if (!canSplitBlock(el)) return false;
        var texts = [];
        var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        var tn;
        while ((tn = w.nextNode())) {
            if (tn.nodeValue) texts.push(tn);
        }
        if (!texts.length) return false;
        var splitNode = null;
        var splitOff = 0;
        var i;
        var j;
        var foundOverflow = false;
        for (i = 0; i < texts.length && !foundOverflow; i++) {
            tn = texts[i];
            var len = tn.nodeValue.length;
            var step = Math.max(1, Math.ceil(len / 48));
            for (j = 1; j <= len; j += step) {
                var probe = document.createRange();
                var at = Math.min(j, len);
                if (at < len) {
                    probe.setStart(tn, at);
                    probe.setEnd(tn, Math.min(at + 1, len));
                } else {
                    probe.setStart(tn, Math.max(0, len - 1));
                    probe.setEnd(tn, len);
                }
                if (yRangeInEditor(probe, editor, 'bottom') > limit + 1) {
                    splitNode = tn;
                    splitOff = snapSplitOffset(tn, Math.max(0, at - step));
                    foundOverflow = true;
                    break;
                }
                splitNode = tn;
                splitOff = at;
            }
        }
        if (!foundOverflow || !splitNode) return false;
        if (splitNode === texts[0] && splitOff === 0) return false;
        if (splitNode === texts[texts.length - 1] && splitOff >= (splitNode.nodeValue || '').length) return false;
        try {
            var hBefore = el.offsetHeight;
            var tailRange = document.createRange();
            tailRange.setStart(splitNode, splitOff);
            tailRange.setEnd(el, el.childNodes.length);
            var tail = tailRange.extractContents();
            if (!tail || (!tail.textContent.replace(/[\u200b\s]/g, '').length && !tail.querySelector('br, img'))) {
                el.appendChild(tail);
                return false;
            }
            var clone = el.cloneNode(false);
            clone.setAttribute('data-abene-cont', 'p');
            clone.appendChild(tail);
            if (el.nextSibling) el.parentNode.insertBefore(clone, el.nextSibling);
            else el.parentNode.appendChild(clone);
            if (el.offsetHeight >= hBefore - 1) {
                while (clone.firstChild) el.appendChild(clone.firstChild);
                if (clone.parentNode) clone.parentNode.removeChild(clone);
                return false;
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    function canSplitContainerBlock(el) {
        if (!el || el.nodeType !== 1) return false;
        if (!/^(DIV|SECTION|ARTICLE|MAIN)$/.test(el.tagName)) return false;
        if (el.classList.contains('abene-page-flow') || el.classList.contains('page-chrome')) return false;
        if (el.getAttribute('data-abene-keep') === '1') return false;
        var kind = el.getAttribute('data-abene-block') || el.getAttribute('data-abene-origin-block') || '';
        if (/^(cover|titlepage|body-logo|signs)$/i.test(kind)) return false;
        if (el.closest && (el.closest('.gr-sign-block') || el.closest('.gr-letterhead'))) return false;
        var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (cs && /^(flex|inline-flex|grid|inline-grid|table)$/.test(cs.display)) return false;
        return true;
    }

    function hasMeaningfulContainerContent(el) {
        if (!el) return false;
        if ((el.textContent || '').replace(/[\u200b\s]/g, '').length) return true;
        return !!(el.querySelector && el.querySelector('br, img, video, canvas, svg, table'));
    }

    function trySplitContainerBlock(container, limit, editor) {
        if (!canSplitContainerBlock(container)) return false;
        var children = Array.prototype.slice.call(container.children || []).filter(function (child) {
            if (!child || child.offsetHeight <= 0) return false;
            if (child.classList && (child.classList.contains('page-chrome') || child.classList.contains('abene-page-flow'))) return false;
            var cs = window.getComputedStyle ? window.getComputedStyle(child) : null;
            return !cs || (cs.display !== 'none' && cs.position !== 'absolute' && cs.position !== 'fixed');
        });
        if (!children.length) return false;

        var splitAt = null;
        var i;
        for (i = 0; i < children.length; i++) {
            var child = children[i];
            var top = yInEditor(child, editor);
            var bottom = top + child.offsetHeight;
            if (bottom <= limit + 1) continue;
            splitAt = child;
            if (top < limit - 18) {
                var didInnerSplit = false;
                if (child.tagName === 'TABLE') didInnerSplit = trySplitTable(child, limit, editor);
                else if (child.tagName === 'UL' || child.tagName === 'OL') didInnerSplit = trySplitList(child, limit, editor);
                else if (canSplitBlock(child)) didInnerSplit = trySplitBlock(child, limit, editor);
                else if (canSplitContainerBlock(child)) didInnerSplit = trySplitContainerBlock(child, limit, editor);
                if (didInnerSplit) splitAt = child.nextSibling;
            }
            break;
        }
        if (!splitAt || !splitAt.parentNode) return false;

        var before = container.cloneNode(false);
        var node = container.firstChild;
        while (node && node !== splitAt) {
            before.appendChild(node.cloneNode(true));
            node = node.nextSibling;
        }
        if (!hasMeaningfulContainerContent(before)) return false;

        var clone = container.cloneNode(false);
        var originKind = container.getAttribute('data-abene-block') || container.getAttribute('data-abene-origin-block') || '';
        clone.setAttribute('data-abene-cont', 'block');
        if (originKind) clone.setAttribute('data-abene-origin-block', originKind);
        clone.removeAttribute('data-abene-block');
        clone.removeAttribute('id');
        while (splitAt) {
            var next = splitAt.nextSibling;
            clone.appendChild(splitAt);
            splitAt = next;
        }
        if (!hasMeaningfulContainerContent(clone)) {
            while (clone.firstChild) container.appendChild(clone.firstChild);
            return false;
        }
        if (container.nextSibling) container.parentNode.insertBefore(clone, container.nextSibling);
        else container.parentNode.appendChild(clone);
        return true;
    }

    window.abeneStripPageFlow = function (root) {
        if (!root || !root.querySelectorAll) return;
        root.querySelectorAll('.abene-page-flow').forEach(function (el) { el.remove(); });
        mergeContinuedContainers(root);
        mergeContinuedTables(root);
        mergeContinuedBlocks(root);
    };

    window.abeneSchedulePageFlow = function (immediate) {
        /* Fix #3 audit: never drop a layout request mid-pass — queue a rerun
           so Ctrl+Enter / Quebra during _abeneLayingOut still paginates. */
        if (window._abeneLayingOut) {
            window._abeneFlowNeedsRerun = true;
            if (immediate) window._abeneFlowNeedsImmediate = true;
            return;
        }
        clearTimeout(window._abeneFlowT);
        var run = function () {
            if (typeof refreshPagination === 'function') refreshPagination();
            else if (window.abeneLayoutPageFlow) {
                window.abeneLayoutPageFlow();
                if (typeof window.renderPageDecorations === 'function') window.renderPageDecorations();
            }
        };
        if (immediate) {
            run();
            return;
        }
        window._abeneFlowT = setTimeout(run, 70);
    };

﻿    /* Fix #3: after Ctrl+Enter / Quebra de pagina, caret + #editorArea follow
       the new page once layout (abeneSchedulePageFlow / bookmarks) finishes.
       Align the ENTIRE new page sheet to #editorArea (top), wait for layout,
       fit sheets / phone sizer / zoom margin, then retry scroll after paint.
       Audit 2026-09-21: wait for queued reruns too; keep break-caret mark until
       layout is stable; re-reveal from layout end; verify caret is on-screen. */
    function abeneRevealPageBreakTarget(target) {
        window._abeneBreakRevealGen = (window._abeneBreakRevealGen || 0) + 1;
        var myGen = window._abeneBreakRevealGen;
        function stale() {
            return myGen !== window._abeneBreakRevealGen;
        }
        function layoutBusy() {
            return !!(window._abeneLayingOut || window._abeneFlowNeedsRerun);
        }
        function resolve() {
            if (target && target.isConnected) return target;
            var root = ed();
            return root ? root.querySelector('[data-abene-break-caret="1"]') : null;
        }
        function placeCaret(el) {
            var editor = ed();
            if (!editor || !el || !el.isConnected) return;
            try { editor.focus({ preventScroll: true }); } catch (eFocus) {
                try { editor.focus(); } catch (eFocus2) {}
            }
            try {
                var sel = window.getSelection();
                var r = document.createRange();
                r.selectNodeContents(el);
                r.collapse(true);
                sel.removeAllRanges();
                sel.addRange(r);
            } catch (errCaret) {}
        }
        function stickyTopInset(area) {
            var inset = 0;
            if (!area) return 0;
            try {
                inset = Math.max(inset, parseFloat(window.getComputedStyle(area).paddingTop) || 0);
            } catch (ePad) {}
            try {
                var a = area.getBoundingClientRect();
                var nodes = document.querySelectorAll(
                    '.ribbon, .menu-bar, .title-bar, .abene-phone-word-bar, .ruler-area, [data-abene-sticky]'
                );
                var i;
                for (i = 0; i < nodes.length; i++) {
                    var el = nodes[i];
                    if (!el || el === area || (area.contains && area.contains(el))) continue;
                    var st = window.getComputedStyle(el);
                    var pos = st.position || '';
                    if (pos !== 'sticky' && pos !== 'fixed') continue;
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    var r = el.getBoundingClientRect();
                    if (r.height < 4 || r.width < 4) continue;
                    /* Only count bars that visually intrude into the editor viewport top. */
                    if (r.bottom <= a.top + 1 || r.top >= a.top + 96) continue;
                    if (r.right < a.left + 8 || r.left > a.right - 8) continue;
                    inset = Math.max(inset, Math.ceil(r.bottom - a.top));
                }
            } catch (eSticky) {}
            return inset;
        }
        function pageIndexFor(el, editor, ph) {
            if (!el || !editor) return 0;
            try {
                var yCss = yInEditor(el, editor);
                return Math.max(0, Math.floor((yCss + 1) / Math.max(1, ph)));
            } catch (eY) {
                return 0;
            }
        }
        function sheetTopView(el, editor, pageIndex, ph, scaleY) {
            /* Prefer page chrome header for that page, else preceding flow spacer bottom, else math. */
            try {
                var chrome = document.getElementById('pageChrome');
                if (chrome) {
                    var zone = chrome.querySelector('.page-header-zone[data-page="' + (pageIndex + 1) + '"]');
                    if (zone && zone.isConnected) return zone.getBoundingClientRect().top;
                    var gap = chrome.querySelector('.page-gap-band[data-page="' + pageIndex + '"]');
                    if (gap && gap.isConnected) return gap.getBoundingClientRect().bottom;
                }
            } catch (eChrome) {}
            try {
                if (el && el.isConnected) {
                    var prev = el.previousElementSibling;
                    while (prev && prev.classList && prev.classList.contains('abene-page-flow')) {
                        return prev.getBoundingClientRect().bottom;
                    }
                    /* Walk up to editor child then look for preceding flow. */
                    var host = el;
                    while (host && host.parentNode && host.parentNode !== editor) host = host.parentNode;
                    if (host && host.parentNode === editor) {
                        prev = host.previousElementSibling;
                        while (prev) {
                            if (prev.classList && prev.classList.contains('abene-page-flow')) {
                                return prev.getBoundingClientRect().bottom;
                            }
                            if (prev.classList && prev.classList.contains('page-break-marker')) {
                                prev = prev.previousElementSibling;
                                continue;
                            }
                            break;
                        }
                    }
                }
            } catch (eFlow) {}
            var er = editor ? editor.getBoundingClientRect() : null;
            if (er) return er.top + (pageIndex * ph) * scaleY;
            return el.getBoundingClientRect().top;
        }
        function ensureSheetRoom(editor, pageIndex, ph) {
            if (!editor) return;
            try {
                if (typeof window.abeneFitEditorSheets === 'function') {
                    window.abeneFitEditorSheets(editor);
                }
            } catch (eFit) {}
            try {
                var needPages = Math.max(1, pageIndex + 1);
                var minH = needPages * Math.max(1, ph);
                var cur = parseFloat(editor.style.minHeight) || 0;
                if (cur < minH) editor.style.minHeight = minH + 'px';
                /* Keep scrollHeight from clipping the last sheet under zoom/phone sizer. */
                if ((editor.scrollHeight || 0) < minH) {
                    editor.style.minHeight = (minH + 8) + 'px';
                }
            } catch (eMin) {}
            try {
                if (typeof window.abeneSyncZoomLayout === 'function') window.abeneSyncZoomLayout();
            } catch (eZ) {}
            try {
                if (typeof window.abeneLayoutPhoneZoom === 'function') window.abeneLayoutPhoneZoom();
            } catch (eP) {}
        }
        function caretInView(el, area, inset) {
            if (!el || !area) return false;
            try {
                var a = area.getBoundingClientRect();
                var b = el.getBoundingClientRect();
                var topPad = inset + 8;
                var viewBottom = a.top + Math.max(80, area.clientHeight) - 8;
                return b.top >= a.top + topPad - 12 && b.top <= viewBottom;
            } catch (eIn) {
                return false;
            }
        }
        function scrollReveal(el) {
            if (!el || !el.isConnected) return false;
            var area = document.getElementById('editorArea');
            var editor = ed();
            if (!area) {
                try {
                    if (el.scrollIntoView) el.scrollIntoView({ block: 'start', inline: 'nearest' });
                } catch (errView0) {}
                return true;
            }
            try {
                var ph = pageH();
                var z = 1;
                try { z = ((window.abene && window.abene.currentZoom) || 100) / 100; } catch (eZ0) { z = 1; }
                if (!isFinite(z) || z <= 0) z = 1;

                var pageIndex = pageIndexFor(el, editor, ph);
                ensureSheetRoom(editor, pageIndex, ph);

                var er = editor ? editor.getBoundingClientRect() : null;
                var scaleY = (er && er.height && editor && editor.offsetHeight)
                    ? (er.height / editor.offsetHeight)
                    : z;
                if (!isFinite(scaleY) || scaleY <= 0) scaleY = z;

                var a = area.getBoundingClientRect();
                var viewH = area.clientHeight;
                try {
                    if (document.body.classList.contains('abene-phone') && window.visualViewport) {
                        var vv = window.visualViewport;
                        viewH = Math.max(80, Math.min(viewH, (vv.offsetTop + vv.height) - a.top - 8));
                    }
                } catch (eVvPhone) {}

                var inset = stickyTopInset(area);
                var alignTop = a.top + inset;
                var pageHView = Math.max(1, ph * scaleY);

                function applyAlign() {
                    a = area.getBoundingClientRect();
                    inset = stickyTopInset(area);
                    alignTop = a.top + inset;
                    er = editor ? editor.getBoundingClientRect() : er;
                    scaleY = (er && er.height && editor && editor.offsetHeight)
                        ? (er.height / editor.offsetHeight)
                        : scaleY;
                    if (!isFinite(scaleY) || scaleY <= 0) scaleY = z;
                    pageHView = Math.max(1, ph * scaleY);
                    pageIndex = pageIndexFor(el, editor, ph);
                    var topView = sheetTopView(el, editor, pageIndex, ph, scaleY);
                    var delta = topView - alignTop;
                    /* Visual delta maps 1:1 to scrollTop (phone sizer + zoom marginBottom). */
                    if (Math.abs(delta) > 2) {
                        area.scrollTop = Math.max(0, area.scrollTop + delta);
                    }
                    /* If the viewport can fit a full sheet, keep the whole page in view. */
                    a = area.getBoundingClientRect();
                    inset = stickyTopInset(area);
                    alignTop = a.top + inset;
                    topView = sheetTopView(el, editor, pageIndex, ph, scaleY);
                    var bottomView = topView + pageHView;
                    var viewBottom = a.top + Math.min(viewH, area.clientHeight) - 4;
                    if (viewH + 4 >= pageHView) {
                        if (bottomView > viewBottom + 2) {
                            area.scrollTop = Math.max(0, area.scrollTop + (bottomView - viewBottom));
                            /* Re-pin top after bottom correction when possible. */
                            topView = sheetTopView(el, editor, pageIndex, ph, scaleY);
                            if (topView < alignTop - 2) {
                                area.scrollTop = Math.max(0, area.scrollTop + (topView - alignTop));
                            }
                        } else if (Math.abs(topView - alignTop) > 2) {
                            area.scrollTop = Math.max(0, area.scrollTop + (topView - alignTop));
                        }
                    } else {
                        /* Short viewport: keep page top (and caret) near the visible top. */
                        var b = el.getBoundingClientRect();
                        var topPad = inset + 6;
                        if (b.top < a.top + topPad - 2 || b.top > a.top + Math.min(viewH * 0.35, 140)) {
                            var deltaCaret = b.top - (a.top + topPad);
                            if (Math.abs(deltaCaret) > 2) {
                                area.scrollTop = Math.max(0, area.scrollTop + deltaCaret);
                            }
                        }
                    }
                }

                applyAlign();
                applyAlign();

                /* Hard fallback if caret still off-screen (race before spacer landed). */
                inset = stickyTopInset(area);
                if (!caretInView(el, area, inset)) {
                    pageIndex = pageIndexFor(el, editor, ph);
                    var forceTop = pageIndex * ph;
                    try {
                        ensureSheetRoom(editor, pageIndex, ph);
                        a = area.getBoundingClientRect();
                        er = editor ? editor.getBoundingClientRect() : er;
                        scaleY = (er && er.height && editor && editor.offsetHeight)
                            ? (er.height / editor.offsetHeight)
                            : z;
                        if (!isFinite(scaleY) || scaleY <= 0) scaleY = z;
                        var tv = sheetTopView(el, editor, pageIndex, ph, scaleY);
                        area.scrollTop = Math.max(0, area.scrollTop + (tv - (a.top + inset)));
                    } catch (eForce) {
                        area.scrollTop = Math.max(0, forceTop);
                    }
                    applyAlign();
                }

                var cur = document.getElementById('pageNum');
                if (cur) {
                    var page = Math.max(1, pageIndex + 1);
                    try {
                        page = Math.max(1, Math.floor(area.scrollTop / Math.max(1, ph * z)) + 1);
                    } catch (ePg) {}
                    var totEl = document.getElementById('totalPages');
                    var pages = totEl ? (parseInt(totEl.textContent, 10) || page) : page;
                    cur.textContent = String(Math.min(pages, Math.max(page, pageIndex + 1)));
                }
                return caretInView(el, area, stickyTopInset(area));
            } catch (errScroll) {}
            try {
                if (el.scrollIntoView) el.scrollIntoView({ block: 'start', inline: 'nearest' });
            } catch (errView) {}
            return false;
        }
        function run() {
            if (stale()) return false;
            if (layoutBusy()) return false;
            var el = resolve();
            if (!el) return false;
            placeCaret(el);
            return scrollReveal(el);
        }
        function clearMark() {
            if (stale()) return;
            if (window._abeneLayingOut || window._abeneFlowNeedsRerun) return;
            var el = resolve();
            if (el) {
                try { el.removeAttribute('data-abene-break-caret'); } catch (eClear) {}
            }
            window._abeneBreakRevealHold = false;
        }
        var tries = 0;
        var maxTries = 48;
        function attempt() {
            if (stale()) return;
            tries += 1;
            if (layoutBusy() && tries < maxTries) {
                setTimeout(attempt, 50);
                return;
            }
            var editor = ed();
            try {
                if (editor && typeof window.abeneFitEditorSheets === 'function') {
                    window.abeneFitEditorSheets(editor);
                }
            } catch (eFit2) {}
            try {
                if (typeof window.abeneSyncZoomLayout === 'function') window.abeneSyncZoomLayout();
            } catch (eZ2) {}
            try {
                if (typeof window.abeneLayoutPhoneZoom === 'function') window.abeneLayoutPhoneZoom();
            } catch (eP2) {}
            var ok = run();
            if ((!ok || layoutBusy()) && tries < maxTries) {
                setTimeout(attempt, 50);
                return;
            }
            /* Post-paint retries so the full new sheet stays in view after chrome/sizer. */
            if (ok) {
                var delays = [50, 100, 160, 240];
                var di = 0;
                function retryPaint() {
                    if (stale()) return;
                    if (di >= delays.length) {
                        clearMark();
                        return;
                    }
                    var wait = delays[di++];
                    setTimeout(function () {
                        if (stale()) return;
                        if (layoutBusy() && tries < maxTries) {
                            attempt();
                            return;
                        }
                        var el2 = resolve();
                        if (el2) {
                            placeCaret(el2);
                            scrollReveal(el2);
                        }
                        retryPaint();
                    }, wait);
                }
                retryPaint();
                return;
            }
            clearMark();
        }
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                attempt();
            });
        });
    }
    window.abeneRevealPageBreakTarget = abeneRevealPageBreakTarget;

    function cancelPageBreakReveal() {
        window._abeneBreakRevealGen = (window._abeneBreakRevealGen || 0) + 1;
        window._abeneBreakRevealHold = false;
        var editor = ed();
        if (editor) editor.querySelectorAll('[data-abene-break-caret]').forEach(function (node) {
            node.removeAttribute('data-abene-break-caret');
        });
    }
    function revealEditingCaret() {
        var editor = ed(), area = document.getElementById('editorArea');
        var sel = window.getSelection();
        if (!editor || !area || !sel || !sel.rangeCount || !sel.isCollapsed ||
            !editor.contains(sel.focusNode) || document.body.classList.contains('abene-excel-mode') ||
            !(document.activeElement === editor || editor.contains(document.activeElement))) return;
        if (window._abeneLayingOut || window._abeneFlowNeedsRerun) return;
        var range = sel.getRangeAt(0).cloneRange();
        range.collapse(false);
        var rect = range.getBoundingClientRect();
        if (!rect || !rect.height) {
            var node = sel.focusNode;
            if (node.nodeType === 3 && node.length) {
                var offset = Math.min(sel.focusOffset, node.length);
                range.setStart(node, Math.max(0, offset - 1));
                range.setEnd(node, Math.min(node.length, Math.max(1, offset)));
                rect = range.getBoundingClientRect();
            } else {
                var host = node.nodeType === 1 ? node : node.parentElement;
                rect = host && host.getBoundingClientRect();
            }
        }
        if (!rect || !rect.height) return;
        var viewport = area.getBoundingClientRect();
        var top = viewport.top + 12, bottom = viewport.bottom - 12;
        if (window.visualViewport) {
            top = Math.max(top, window.visualViewport.offsetTop + 12);
            bottom = Math.min(bottom, window.visualViewport.offsetTop + window.visualViewport.height - 12);
        }
        if (bottom <= top) return;
        if (rect.bottom > bottom) area.scrollTop += rect.bottom - bottom;
        else if (rect.top < top) area.scrollTop = Math.max(0, area.scrollTop + rect.top - top);
    }
    var caretRevealFrame = null;
    function queueEditingCaretReveal() {
        if (caretRevealFrame !== null) return;
        caretRevealFrame = requestAnimationFrame(function () {
            caretRevealFrame = null;
            revealEditingCaret();
        });
    }
    document.addEventListener('beforeinput', function (event) {
        var editor = ed();
        if (editor && editor.contains(event.target)) cancelPageBreakReveal();
    }, true);
    document.addEventListener('pointerdown', function (event) {
        var editor = ed();
        if (editor && editor.contains(event.target)) cancelPageBreakReveal();
    }, true);
    document.addEventListener('input', function (event) {
        var editor = ed();
        if (!editor || !editor.contains(event.target)) return;
        cancelPageBreakReveal();
        window._abeneFollowCaretAfterLayout = true;
        queueEditingCaretReveal();
    });

    window.abeneInsertPageBreak = function () {
        if (window._abeneBreakLock) return;
        window._abeneBreakLock = true;
        window._abeneBreakRevealHold = true;
        setTimeout(function () { window._abeneBreakLock = false; }, 40);
        var editor = ed();
        if (!editor) return;
        try { editor.focus({ preventScroll: true }); } catch (eFIns) {
            try { editor.focus(); } catch (eFIns2) {}
        }
        var block = getBlock();
        var cls = 'abene-normal';
        var extra = '';
        if (block && block !== editor && !/^(TD|TH|LI|TR|TABLE)$/.test(block.tagName)) {
            if (block.className) cls = String(block.className).replace(/"/g, '');
            if (block.style) {
                if (block.style.textAlign) extra += 'text-align:' + block.style.textAlign + ';';
                if (block.style.marginLeft) extra += 'margin-left:' + block.style.marginLeft + ';';
                if (block.style.marginRight) extra += 'margin-right:' + block.style.marginRight + ';';
                if (block.style.textIndent) extra += 'text-indent:' + block.style.textIndent + ';';
            }
        }
        var marker = document.createElement('div');
        marker.className = 'page-break-marker';
        marker.contentEditable = 'false';
        marker.setAttribute('aria-hidden', 'true');
        var nextP = document.createElement('p');
        nextP.className = cls;
        if (extra) nextP.setAttribute('style', extra);
        nextP.innerHTML = '<br>';
        var host = block && editor.contains(block) ? block : editor.lastElementChild;
        while (host && host.parentNode && host.parentNode !== editor) host = host.parentNode;
        // Split ordinary paragraphs at the caret, preserving inline formatting.
        var caret = window.getSelection();
        if (host && /^(P|H[1-6])$/.test(host.tagName) && caret && caret.rangeCount &&
                host.contains(caret.anchorNode) && host.contains(caret.focusNode)) {
            var tail = caret.getRangeAt(0).cloneRange();
            tail.deleteContents();
            tail.setEnd(host, host.childNodes.length);
            nextP.innerHTML = '';
            nextP.appendChild(tail.extractContents());
            if (!nextP.hasChildNodes()) nextP.innerHTML = '<br>';
            if (!host.hasChildNodes()) host.innerHTML = '<br>';
        }
        if (host && host.parentNode === editor && host !== editor) {
            if (host.nextSibling) editor.insertBefore(marker, host.nextSibling);
            else editor.appendChild(marker);
            editor.insertBefore(nextP, marker.nextSibling);
        } else {
            editor.appendChild(marker);
            editor.appendChild(nextP);
        }
        try {
            var sel = window.getSelection();
            var r = document.createRange();
            r.selectNodeContents(nextP);
            r.collapse(true);
            sel.removeAllRanges();
            sel.addRange(r);
        } catch (err) {}
        try { nextP.setAttribute('data-abene-break-caret', '1'); } catch (eMark) {}
        if (typeof saveUndoState === 'function') saveUndoState();
        window.abeneSchedulePageFlow(true);
        if (typeof window.abeneFitEditorSheets === 'function') window.abeneFitEditorSheets(editor);
        if (typeof window.renderPageDecorations === 'function') window.renderPageDecorations();
        abeneRevealPageBreakTarget(nextP);
    };
    window.insertPageBreak = window.abeneInsertPageBreak;

    window.abeneLayoutPageFlow = function () {
        var editor = ed();
        if (!editor || window._abeneLayingOut) return;
        if (editor.classList.contains('editing-header-footer')) return;
        if (A().documentState && A().documentState.pagination === false) {
            window.abeneStripPageFlow(editor);
            return;
        }
        if ((window._abenePointerDown || window._abeneRulerDrag) && !window._abeneRulerLayoutOk) {
            window.abeneSchedulePageFlow();
            return;
        }
        window._abeneLayingOut = true;
        var saved = saveCaretBookmark(editor);
        window.abeneStripPageFlow(editor);
        var h = pageH();
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var writeH = Math.max(80, h - m.top - m.bottom);
        clampOverflowMedia(editor, writeH);
        var page = 0;
        var guard = 0;
        var stuck = null;
        function kids() {
            return Array.prototype.filter.call(editor.children, function (el) {
                if (!el.classList) return false;
                if (el.classList.contains('abene-page-flow')) return false;
                if (el.classList.contains('abene-footnotes') || el.getAttribute('data-abene-notes') === 'footnotes') return false;
                if (el.classList.contains('abene-img-anchor')) return false;
                if (el.classList.contains('abene-obj-free') || el.classList.contains('abene-obj-behind') || el.classList.contains('abene-obj-front')) return false;
                if (el.classList.contains('watermark') || el.classList.contains('abene-wm')) return false;
                return true;
            });
        }
        while (guard++ < 120) {
            var limit = writingLimit(page, h, m);
            var nextStart = nextWritingStart(page, h, m);
            var writeStart = writingStart(page, h, m);
            var list = kids();
            var lastOK = null;
            var nextEl = null;
            var i, el, top, bottom, remain;
            var didSplit = false;
            for (i = 0; i < list.length; i++) {
                el = list[i];
                top = yInEditor(el, editor);
                bottom = top + el.offsetHeight;
                if (bottom <= writeStart + 2) {
                    lastOK = el;
                    continue;
                }
                if (el.classList.contains('page-break-marker')) {
                    lastOK = el;
                    nextEl = list[i + 1] || null;
                    if (!nextEl) {
                        var blank = document.createElement('p');
                        blank.className = 'abene-normal';
                        blank.innerHTML = '<br>';
                        editor.appendChild(blank);
                        nextEl = blank;
                    }
                    break;
                }
                if (top >= limit - 4) {
                    nextEl = el;
                    break;
                }
                if (bottom <= limit) {
                    lastOK = el;
                    continue;
                }
                remain = limit - top;
                if (el.tagName === 'TABLE' && remain > 36 && trySplitTable(el, limit, editor)) {
                    didSplit = true;
                    break;
                }
                if ((el.tagName === 'UL' || el.tagName === 'OL') && remain > 28 && trySplitList(el, limit, editor)) {
                    didSplit = true;
                    break;
                }
                if (remain > 18 && trySplitBlock(el, limit, editor)) {
                    didSplit = true;
                    break;
                }
                if (el.offsetHeight > writeH + 4) {
                    var containerSplit = false;
                    try { containerSplit = trySplitContainerBlock(el, limit, editor); }
                    catch (errContainerSplit) {}
                    if (containerSplit) {
                        didSplit = true;
                        break;
                    }
                    var innerTbl = el.tagName !== 'TABLE' ? el.querySelector && el.querySelector('table') : null;
                    if (innerTbl && remain > 36 && trySplitTable(innerTbl, limit, editor)) {
                        didSplit = true;
                        break;
                    }
                    var innerList = (el.tagName !== 'UL' && el.tagName !== 'OL') ? el.querySelector && el.querySelector('ul, ol') : null;
                    if (innerList && remain > 28 && trySplitList(innerList, limit, editor)) {
                        didSplit = true;
                        break;
                    }
                    lastOK = el;
                    continue;
                }
                nextEl = el;
                break;
            }
            if (didSplit) {
                stuck = null;
                continue;
            }
            if (!nextEl) break;
            if (nextEl === stuck) {
                page++;
                stuck = null;
                continue;
            }
            stuck = nextEl;
            var fromY = lastOK ? (yInEditor(lastOK, editor) + lastOK.offsetHeight) : writeStart;
            var gap = Math.round(nextStart - fromY);
            if (gap < 4) {
                page++;
                stuck = null;
                continue;
            }
            if (gap > h + m.top + 8) gap = Math.round(h + m.top);
            var spacer = document.createElement('div');
            spacer.className = 'abene-page-flow';
            spacer.contentEditable = 'false';
            spacer.setAttribute('aria-hidden', 'true');
            spacer.style.setProperty('height', gap + 'px', 'important');
            spacer.style.setProperty('--flow-h', gap + 'px');
            if (nextEl && nextEl.parentNode === editor) editor.insertBefore(spacer, nextEl);
            else if (lastOK && lastOK.parentNode === editor) {
                if (lastOK.nextSibling) editor.insertBefore(spacer, lastOK.nextSibling);
                else editor.appendChild(spacer);
            } else editor.appendChild(spacer);
            page++;
            stuck = null;
        }
        abeneKeepBodyInWritingBands(editor, h, m);
        keepSignClustersOnPage(editor, h, m);
        if (window.ABENE && window.ABENE.Images && typeof window.ABENE.Images.syncAnchors === 'function') {
            try { window.ABENE.Images.syncAnchors(editor); } catch (errImg) {}
        }
        if (window.ABENE && window.ABENE.Notes && typeof window.ABENE.Notes.afterLayout === 'function') {
            try { window.ABENE.Notes.afterLayout(editor); } catch (errFn) {}
        }
        if (typeof window.abeneLayoutWatermarks === 'function') {
            try { window.abeneLayoutWatermarks(editor); } catch (errWm) {}
        }
        window._abeneChromeSig = '';
        /* Prefer an explicit page-break caret mark over a bookmark saved
           before Ctrl+Enter landed during an overlapping layout pass. */
        var breakCaret = null;
        try { breakCaret = editor.querySelector('[data-abene-break-caret="1"]'); } catch (eBc) { breakCaret = null; }
        if (breakCaret && breakCaret.isConnected) {
            try {
                editor.focus({ preventScroll: true });
            } catch (eF0) {
                try { editor.focus(); } catch (eF1) {}
            }
            try {
                var selBc = window.getSelection();
                var rBc = document.createRange();
                rBc.selectNodeContents(breakCaret);
                rBc.collapse(true);
                selBc.removeAllRanges();
                selBc.addRange(rBc);
            } catch (eCaretBc) {
                restoreCaretBookmark(editor, saved);
            }
        } else {
            restoreCaretBookmark(editor, saved);
        }
        window._abeneLayingOut = false;
        var pendingReveal = !!(breakCaret && breakCaret.isConnected);
        if (window._abeneFlowNeedsRerun) {
            var forceImm = !!window._abeneFlowNeedsImmediate || pendingReveal || !!window._abeneBreakRevealHold;
            window._abeneFlowNeedsRerun = false;
            window._abeneFlowNeedsImmediate = false;
            window.abeneSchedulePageFlow(forceImm);
            /* Keep mark; reveal waits for rerun via layoutBusy(). */
        } else if (pendingReveal && typeof abeneRevealPageBreakTarget === 'function') {
            /* Layout stable: scroll #editorArea onto the new sheet now. */
            abeneRevealPageBreakTarget(breakCaret);
        }
        if (window._abeneFollowCaretAfterLayout && !window._abeneFlowNeedsRerun) {
            window._abeneFollowCaretAfterLayout = false;
            queueEditingCaretReveal();
        }
    };

    function insertFlowSpacer(editor, beforeEl, heightPx) {
        heightPx = Math.round(heightPx);
        if (!editor || heightPx < 4) return null;
        var prev = beforeEl && beforeEl.previousElementSibling;
        if (prev && prev.classList.contains('abene-page-flow')) {
            var cur = parseFloat(prev.style.height) || prev.offsetHeight || 0;
            prev.style.setProperty('height', (cur + heightPx) + 'px', 'important');
            prev.style.setProperty('--flow-h', (cur + heightPx) + 'px');
            return prev;
        }
        var spacer = document.createElement('div');
        spacer.className = 'abene-page-flow';
        spacer.contentEditable = 'false';
        spacer.setAttribute('aria-hidden', 'true');
        spacer.style.setProperty('height', heightPx + 'px', 'important');
        spacer.style.setProperty('--flow-h', heightPx + 'px');
        if (beforeEl && beforeEl.parentNode) beforeEl.parentNode.insertBefore(spacer, beforeEl);
        else editor.appendChild(spacer);
        return spacer;
    }

    function clusterEnd(el) {
        if (!el) return el;
        if (el.classList && el.classList.contains('gr-sign-block')) return el;
        var n = el.nextElementSibling;
        var last = el;
        while (n) {
            if (n.classList.contains('abene-page-flow')) {
                n = n.nextElementSibling;
                continue;
            }
            if (n.classList.contains('gr-doc-foot') || n.classList.contains('gr-goldbar') || n.classList.contains('gr-iva-note')) {
                last = n;
                n = n.nextElementSibling;
                continue;
            }
            break;
        }
        return last;
    }

    function keepSignClustersOnPage(editor, h, m) {
        if (!editor || !h) return;
        m = m || { top: 96, bottom: 96 };
        var writeH = Math.max(80, h - (m.top || 0) - (m.bottom || 0));
        var guard = 0;
        while (guard++ < 16) {
            var moved = false;
            var nodes = editor.querySelectorAll('.gr-sign-block, table.gr-signs');
            var i, el, last, top, bottom, page, limit, dest, need, clusterH;
            for (i = 0; i < nodes.length; i++) {
                el = nodes[i];
                if (el.tagName === 'TABLE' && el.closest && el.closest('.gr-sign-block')) continue;
                last = clusterEnd(el);
                top = yInEditor(el, editor);
                bottom = yInEditor(last, editor) + last.offsetHeight;
                clusterH = Math.max(last.offsetHeight || 0, bottom - top);
                if (clusterH > writeH + 8) continue;
                page = Math.max(0, Math.floor(top / h));
                limit = writingLimit(page, h, m);
                dest = 0;
                if (top < limit && bottom > limit + 1) dest = nextWritingStart(page, h, m);
                else if (top >= limit - 1 && top < (page + 1) * h) dest = nextWritingStart(page, h, m);
                if (!dest) continue;
                need = dest - top;
                if (need < 4 || need > h) continue;
                insertFlowSpacer(editor, el, need);
                moved = true;
                break;
            }
            if (!moved) break;
        }
    }

    function abeneKeepBodyInWritingBands(editor, h, m) {
        if (!editor || !h) return;
        m = m || { top: 96, bottom: 96 };
        var writeH = Math.max(80, h - (m.top || 0) - (m.bottom || 0));
        var guard = 0;
        while (guard++ < 48) {
            var moved = false;
            var list = Array.prototype.slice.call(editor.children);
            var i, el, top, bottom, page, start, limit, dest, need;
            for (i = 0; i < list.length; i++) {
                el = list[i];
                if (!el || el.classList.contains('abene-page-flow')) continue;
                if (el.classList.contains('page-break-marker')) continue;
                if (el.classList.contains('abene-img-anchor')) continue;
                if (el.classList.contains('abene-obj-free') || el.classList.contains('abene-obj-behind') || el.classList.contains('abene-obj-front')) continue;
                if (el.classList.contains('abene-footnotes') || el.getAttribute('data-abene-notes') === 'footnotes') continue;
                top = yInEditor(el, editor);
                bottom = top + el.offsetHeight;
                page = Math.max(0, Math.floor(top / h));
                start = writingStart(page, h, m);
                limit = writingLimit(page, h, m);
                dest = 0;
                if (page === 0 && top < start && top <= 2) continue;
                if (top < start - 1 && top >= page * h - 1) dest = start;
                else if (top >= limit - 1 && top < (page + 1) * h) dest = nextWritingStart(page, h, m);
                else if (top >= start - 1 && top < limit && bottom > limit + 1 && el.offsetHeight <= writeH + 4) {
                    dest = nextWritingStart(page, h, m);
                }
                if (!dest) continue;
                need = dest - top;
                if (need < 3) continue;
                insertFlowSpacer(editor, el, need);
                moved = true;
                break;
            }
            if (!moved) break;
        }
    }

    function headerTplId() {
        return A().pageHeaderTemplate || ((A().pageHeaderText || '') ? 'text' : 'blank');
    }
    function isStructuredHeader(tpl) {
        tpl = tpl || headerTplId();
        return tpl === 'gr-report' || tpl === 'gr-letter' || tpl === 'triple';
    }
    function persistHeaderState() {
        try {
            localStorage.setItem('abeneHeader', A().pageHeaderText || '');
            localStorage.setItem('abeneHeaderTemplate', headerTplId());
            localStorage.setItem('abeneHeaderFields', JSON.stringify(A().pageHeaderFields || {}));
        } catch (err) {}
    }
    function defaultHeaderFields(tpl) {
        var y = new Date().getFullYear();
        var iso = new Date().toISOString().slice(0, 10);
        var doc = (A().documentState && A().documentState.name) || '';
        var title = tpl === 'gr-letter' ? tt('hfTplLetterTitle') : tt('hfTplReportTitle');
        if (tpl === 'centered' || tpl === 'triple') title = doc || tt('pHeaderDef') || 'Documento1';
        return {
            title: title || 'RELATÓRIO',
            ref: (tt('hfRefPrefix') || 'Nº ') + 'GR-RAP-' + y + '-001',
            date: (tt('hfDatePrefix') || 'Data : ') + iso
        };
    }
    function headerFieldsFor(tpl) {
        var cur = A().pageHeaderFields || {};
        var def = defaultHeaderFields(tpl);
        return {
            title: String(cur.title || def.title),
            ref: String(cur.ref || def.ref),
            date: String(cur.date || def.date)
        };
    }
    function readHfFields(root) {
        var out = { title: '', ref: '', date: '' };
        if (!root) return out;
        root.querySelectorAll('[data-hf-field]').forEach(function (el) {
            var k = el.getAttribute('data-hf-field');
            if (k) out[k] = String(el.innerText || '').replace(/\u200b/g, '').replace(/\n/g, ' ').trim();
        });
        return out;
    }
    function renderHeaderTemplateHtml(tpl) {
        var co = A().companyData || {};
        var name = escapeHf(co.name || 'Genius Raros');
        var icon = escapeHf(co.iconUrl || 'branding/icon_48.svg');
        var f = headerFieldsFor(tpl);
        if (tpl === 'gr-report') {
            return '<div class="hf-gr-report">' +
                '<div class="hf-gr-left"><img class="hf-gr-logo" src="' + icon + '" alt="" width="42" height="42" draggable="false" /><div class="hf-gr-name">' + name + '</div></div>' +
                '<div class="hf-gr-right">' +
                '<div class="hf-gr-title" data-hf-field="title">' + escapeHf(f.title) + '</div>' +
                '<div class="hf-gr-ref" data-hf-field="ref">' + escapeHf(f.ref) + '</div>' +
                '<div class="hf-gr-date" data-hf-field="date">' + escapeHf(f.date) + '</div>' +
                '</div></div>';
        }
        if (tpl === 'gr-letter') {
            return '<div class="hf-gr-letter">' +
                '<div class="hf-gr-letter-brand"><img src="' + icon + '" alt="" width="36" height="36" draggable="false" /><span>' + name + '</span></div>' +
                '<div class="hf-gr-letter-meta">' +
                '<div class="hf-gr-title" data-hf-field="title">' + escapeHf(f.title) + '</div>' +
                '<div class="hf-gr-date" data-hf-field="date">' + escapeHf(f.date) + '</div>' +
                '</div></div>';
        }
        if (tpl === 'triple') {
            return '<div class="hf-triple">' +
                '<div class="hf-t-l">' + name + '</div>' +
                '<div class="hf-t-c" data-hf-field="title">' + escapeHf(f.title) + '</div>' +
                '<div class="hf-t-r" data-hf-field="date">' + escapeHf(f.date) + '</div>' +
                '</div>';
        }
        return '';
    }
    function ensureHeaderRoom(minTop) {
        var m = A().pageMargins;
        if (!m || m.top >= minTop) return;
        m.top = minTop;
        A().pageMargins = m;
        var editor = ed();
        if (editor) {
            editor.style.padding = m.top + 'px ' + m.right + 'px ' + m.bottom + 'px ' + m.left + 'px';
            editor.style.setProperty('--pad-top', m.top + 'px');
            editor.style.setProperty('--pad-right', m.right + 'px');
            editor.style.setProperty('--pad-bottom', m.bottom + 'px');
            editor.style.setProperty('--pad-left', m.left + 'px');
            editor.style.setProperty('--write-h', Math.max(80, pageH() - m.top - m.bottom) + 'px');
        }
        try { localStorage.setItem('abeneMargins', JSON.stringify(m)); } catch (err) {}
        if (typeof initRuler === 'function') initRuler();
    }

    window.showHeaderGallery = function (ev) {
        var f = document.getElementById('ribbonFlyout');
        if (!f || !ev) return;
        var co = A().companyData || {};
        var nm = escapeHf(co.name || 'Genius Raros');
        var ic = escapeHf(co.iconUrl || 'branding/icon_48.svg');
        var cur = headerTplId();
        function card(id, label, preview, featured) {
            var on = cur === id || (id === 'text' && (cur === 'text' || cur === 'company')) ? ' on' : '';
            return '<button type="button" class="hf-gal-card' + on + (featured ? ' featured' : '') + '" onclick="applyHeaderTemplate(\'' + id + '\')">' +
                '<div class="hf-gal-preview">' + preview + '</div>' +
                '<div class="hf-gal-label">' + label + '</div></button>';
        }
        f.classList.add('hf-gallery-fly');
        f.innerHTML =
            '<div class="hf-gal-title">' + tt('hfGallery') + '</div>' +
            (typeof window.abeneHfSectionMenuHtml === 'function' ? window.abeneHfSectionMenuHtml() : '') +
            '<div class="hf-gal-grid">' +
            card('gr-report', tt('hfTplReport'),
                '<div class="hf-mini-report"><div class="l"><img src="' + ic + '" alt="" /><b>' + nm + '</b></div>' +
                '<div class="r"><b>' + escapeHf(tt('hfTplReportTitle')) + '</b><span>Nº GR-RAP-…</span><span>' + escapeHf(tt('hfDatePrefix')) + '…</span></div></div>', true) +
            card('blank', tt('hfTplBlank'), '<div class="hf-mini-blank"></div>') +
            card('text', tt('hfTplCompany'), '<div class="hf-mini-center">' + nm + '</div>') +
            card('centered', tt('hfTplCentered'), '<div class="hf-mini-center">' + escapeHf((A().documentState && A().documentState.name) || tt('pHeaderDef')) + '</div>') +
            card('gr-letter', tt('hfTplLetter'),
                '<div class="hf-mini-letter"><div class="l"><img src="' + ic + '" alt="" /><span>' + nm + '</span></div>' +
                '<div class="r"><b>' + escapeHf(tt('hfTplLetterTitle')) + '</b><div>' + escapeHf(tt('hfDatePrefix')) + '…</div></div></div>') +
            card('triple', tt('hfTplTriple'),
                '<div class="hf-mini-triple"><span>' + nm + '</span><span>' + escapeHf(tt('pHeaderDef')) + '</span><span>' + escapeHf(tt('hfDatePrefix')) + '…</span></div>') +
            '</div>';
        f.classList.add('visible');
        var r = (ev.currentTarget || ev.target).getBoundingClientRect();
        var left = r.left;
        if (left + 500 > window.innerWidth) left = Math.max(8, window.innerWidth - 510);
        f.style.left = left + 'px';
        f.style.top = r.bottom + 'px';
        ev.stopPropagation();
    };

    window.applyHeaderTemplate = function (id, opts) {
        opts = opts || {};
        hideFly();
        if (!opts.silent && window._abeneHf && typeof window.abeneCloseHeaderFooter === 'function') {
            window.abeneCloseHeaderFooter();
        }
        var co = A().companyData || {};
        var name = co.name || 'Genius Raros';
        var tpl = id || 'blank';
        if (tpl === 'company') tpl = 'text';
        A().pageHeaderTemplate = tpl;
        if (tpl === 'blank') {
            A().pageHeaderText = '';
        } else if (tpl === 'text') {
            A().pageHeaderText = name;
        } else if (tpl === 'centered') {
            A().pageHeaderText = (A().documentState && A().documentState.name) || tt('pHeaderDef') || name;
        } else {
            var fields = headerFieldsFor(tpl);
            var def = defaultHeaderFields(tpl);
            fields.title = def.title;
            A().pageHeaderFields = fields;
            A().pageHeaderText = fields.title;
            if (tpl === 'gr-report' || tpl === 'gr-letter') ensureHeaderRoom(118);
        }
        persistHeaderState();
        window._abeneChromeSig = '';
        var editor = ed();
        if (editor) editor.querySelectorAll('.document-header').forEach(function (el) { el.remove(); });
        if (typeof refreshPagination === 'function') refreshPagination();
        else if (typeof window.renderPageDecorations === 'function') window.renderPageDecorations();
        if (typeof saveUndoState === 'function') saveUndoState();
        if (!opts.silent && tpl !== 'blank' && window.abeneActivateHeaderFooter) window.abeneActivateHeaderFooter('header');
    };

    function pageBorderKind() {
        var k = '';
        var editor = ed();
        if (editor) k = editor.getAttribute('data-abene-page-border') || '';
        if (!k && A().pageBorder) k = A().pageBorder;
        if (!k) {
            try { k = localStorage.getItem('abenePageBorder') || ''; } catch (ePb) { k = ''; }
        }
        k = String(k || '').trim();
        if (!k || k === 'none') return '';
        if (!/^(thin|med|thick|dash|double)$/.test(k)) return '';
        return k;
    }
    function pageBorderCss(kind) {
        var map = {
            thin: '1px solid #2b579a',
            med: '3px solid #2b579a',
            thick: '6px solid #2b579a',
            dash: '2px dashed #2b579a',
            double: '4px double #2b579a'
        };
        return map[kind] || '';
    }

    window.renderPageDecorations = function () {
        var editor = ed();
        if (!editor) return;
        if (window._abeneRulerDrag) {
            liveSyncChromeMargins(A().pageMargins || {});
            return;
        }
        editor.querySelectorAll('.page-decoration, .page-header-zone, .page-footer-zone, .page-gap-band').forEach(function (el) { el.remove(); });
        if (editor.classList.contains('editing-header-footer')) return;
        editor.style.outline = '';
        editor.style.outlineOffset = '';
        var pageHeight = pageH();
        var pageWidth = pageW();
        var pages = window.abeneFitEditorSheets ? window.abeneFitEditorSheets(editor) : Math.max(1, Math.ceil(editor.scrollHeight / pageHeight));
        if (typeof window.abeneLayoutWatermarks === 'function') {
            try { window.abeneLayoutWatermarks(editor, pages); } catch (errWmDeco) {}
        }
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        editor.style.setProperty('--page-w', pageWidth + 'px');
        editor.style.setProperty('--page-h', pageHeight + 'px');
        editor.style.setProperty('--pad-top', m.top + 'px');
        editor.style.setProperty('--pad-right', m.right + 'px');
        editor.style.setProperty('--pad-bottom', m.bottom + 'px');
        editor.style.setProperty('--pad-left', m.left + 'px');
        editor.style.setProperty('--write-h', Math.max(80, pageHeight - m.top - m.bottom) + 'px');
        var header = A().pageHeaderText || '';
        var footer = A().pageFooterText;
        if (footer === undefined || footer === null) footer = tt('defaultFooter') || 'Página {PAGE} / {NUMPAGES}';
        var co = A().companyData || {};
        var brandName = co.name || 'Genius Raros';
        var brandIcon = co.iconUrl || 'branding/icon_48.svg';
        var tpl = headerTplId();
        var fieldsSig = '';
        try { fieldsSig = JSON.stringify(A().pageHeaderFields || {}); } catch (err) { fieldsSig = ''; }
        var chrome = document.getElementById('pageChrome');
        if (!chrome) {
            chrome = document.createElement('div');
            chrome.id = 'pageChrome';
            chrome.className = 'page-chrome';
            editor.parentNode.appendChild(chrome);
        }
        if (A().documentState && A().documentState.pagination === false) {
            chrome.innerHTML = '';
            window._abeneChromeSig = '';
            return;
        }
        var secHf = window.ABENE && window.ABENE.Sections && typeof window.ABENE.Sections.hfForPage === 'function';
        var secSig = (secHf && window.ABENE.Sections.chromeSig) ? window.ABENE.Sections.chromeSig(pages) : '';
        var borderKind = pageBorderKind();
        var sig = [pages, pageHeight, pageWidth, m.top, m.bottom, m.left, m.right, header, footer, brandName, brandIcon, tpl, fieldsSig, A().pageHeaderDifferentFirst ? '1' : '0', 'seam' + PAGE_SEAM, secSig, 'pb' + (borderKind || '0')].join('|');
        if (window._abeneChromeSig === sig && chrome.childNodes.length) {
            drawVerticalRuler(pages);
            if (window.ABENE && window.ABENE.Notes && typeof window.ABENE.Notes.paintChrome === 'function') {
                try { window.ABENE.Notes.paintChrome(); } catch (errFnEarly) {}
            }
            return;
        }
        window._abeneChromeSig = sig;
        var PAGE_GAP = PAGE_SEAM;
        var cssVars = '--ml:' + ((m.left || 0) + (Number(A().pageGutter) || 0)) + 'px;--mr:' + m.right + 'px';
        chrome.style.width = pageWidth + 'px';
        chrome.style.height = (pages * pageHeight) + 'px';
        var html = '';
        for (var page = 0; page < pages; page++) {
            var pageTop = page * pageHeight;
            var n = page + 1;
            var pageHf = secHf ? window.ABENE.Sections.hfForPage(page, pages) : null;
            var pageHeader = pageHf ? pageHf.header : header;
            var pageFooter = pageHf ? pageHf.footer : footer;
            if (!pageHf && (pageFooter === undefined || pageFooter === null)) pageFooter = footer;
            var hideFirst = pageHf ? !!pageHf.hideFirst : (!!A().pageHeaderDifferentFirst && page === 0);
            var info = (secHf && window.ABENE.Sections.pageNumberInfo) ? window.ABENE.Sections.pageNumberInfo(page, pages) : (pageHf && pageHf.pageInfo) || null;
            var hideNumbers = !!(info && info.hideNumbers) || (pageHf && pageHf.hideNumbers);
            var numLabel = hideNumbers ? '' : ((info && (info.label || info.display)) || n);
            var numTotal = hideNumbers ? '' : ((info && info.sectionTotal) || pages);
            var pageTpl = (pageHf && pageHf.template) || tpl;
            var structured = isStructuredHeader(pageTpl);
            var savedFields = A().pageHeaderFields;
            if (pageHf && pageHf.fields) A().pageHeaderFields = pageHf.fields;
            var hHtml = hideFirst ? '' : hfInner('header', pageHeader, numLabel || n, numTotal || pages, pageTpl, hideNumbers);
            var fHtml = hideFirst ? { main: '', right: '' } : hfInner('footer', pageFooter, numLabel || n, numTotal || pages, null, hideNumbers);
            if (pageHf && pageHf.fields) A().pageHeaderFields = savedFields;
            var brand = (!structured && !hideFirst && page > 0)
                ? '<span class="hf-brand"><img src="' + escapeHf(brandIcon) + '" alt="" width="18" height="18" /><span>' + escapeHf(brandName) + '</span></span>'
                : '';
            var rowInner = structured
                ? '<div class="header-content">' + hHtml + '</div>'
                : '<div class="hf-left">' + brand + '</div><div class="hf-center"><div class="header-content">' + hHtml + '</div></div><div class="hf-right"></div>';
            var headH = (pageHf && pageHf.headerDistance != null) ? pageHf.headerDistance : m.top;
            var footH = (pageHf && pageHf.footerDistance != null) ? pageHf.footerDistance : m.bottom;
            var secIdx = pageHf && pageHf.sectionIndex != null ? pageHf.sectionIndex : 0;
            var roleName = (pageHf && pageHf.role && window.ABENE.Sections.roleLabel) ? window.ABENE.Sections.roleLabel(pageHf.role) : '';
            var hSrc = pageHf && pageHf.headerSource != null ? pageHf.headerSource : secIdx;
            var fSrc = pageHf && pageHf.footerSource != null ? pageHf.footerSource : secIdx;
            var hLink = pageHf && pageHf.linkedHeader ? '1' : '0';
            var fLink = pageHf && pageHf.linkedFooter ? '1' : '0';
            var hTab = tt('headerBadge') + (roleName ? ' · ' + roleName : '') + (hLink === '1' ? ' · ' + tt('hfSamePrev') : '');
            var fTab = tt('footerBadge') + (roleName ? ' · ' + roleName : '') + (fLink === '1' ? ' · ' + tt('hfSamePrev') : '');
            var secAttrs = ' data-abene-sec="' + secIdx + '" data-abene-role="' + escapeHf(pageHf && pageHf.role || '') + '"';
            html += '<div class="page-header-zone' + (hideFirst ? ' hf-first-blank' : '') + '" data-page="' + n + '" data-hf-source="' + hSrc + '" data-hf-linked="' + hLink + '"' + secAttrs + ' style="top:' + pageTop + 'px;height:' + headH + 'px;' + cssVars + '">' +
                '<div class="hf-row' + (structured ? ' hf-wide' : '') + '">' + rowInner + '</div>' +
                '<div class="hf-rule"></div><span class="hf-tab">' + escapeHf(hTab) + '</span></div>';
            var seamPad = page < pages - 1 ? PAGE_GAP : 0;
            html += '<div class="page-footer-zone' + (hideFirst ? ' hf-first-blank' : '') + '" data-page="' + n + '" data-hf-source="' + fSrc + '" data-hf-linked="' + fLink + '"' + secAttrs + ' style="top:' + (pageTop + pageHeight - footH) + 'px;height:' + footH + 'px;--hf-seam:' + seamPad + 'px;' + cssVars + '">' +
                '<div class="hf-rule"></div><span class="hf-tab">' + escapeHf(fTab) + '</span>' +
                '<div class="hf-row"><div class="hf-left"></div><div class="hf-center"><div class="footer-content">' + fHtml.main + '</div></div><div class="hf-right">' + fHtml.right + '</div></div></div>';
            if (page < pages - 1) {
                html += '<div class="page-gap-band" style="top:' + (pageTop + pageHeight - 10) + 'px;height:10px"></div>';
            }
            if (borderKind) {
                var inset = 10;
                var frameH = pageHeight - inset * 2;
                if (page < pages - 1) frameH = Math.max(40, pageHeight - PAGE_GAP - inset * 2);
                html += '<div class="abene-page-border" data-page="' + n + '" aria-hidden="true" style="top:' + (pageTop + inset) + 'px;width:' + Math.max(40, pageWidth - inset * 2) + 'px;height:' + frameH + 'px;border:' + pageBorderCss(borderKind) + '"></div>';
            }
        }
        chrome.innerHTML = html;
        bindHeaderFooterZones(chrome);
        drawVerticalRuler(pages);
        bindPrintLayoutOnce();
        if (window.ABENE && window.ABENE.Notes && typeof window.ABENE.Notes.paintChrome === 'function') {
            try { window.ABENE.Notes.paintChrome(); } catch (errFnPaint) {}
        }
    };

    function escapeHf(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    function substPageFields(text, page, total) {
        return escapeHf(text)
            .replace(/\n/g, '<br>')
            .replace(/\{PAGE\}/gi, String(page))
            .replace(/\{NUMPAGES\}/gi, String(total));
    }
    function hfInner(kind, text, page, total, tplOverride, hideNumbers) {
        var raw = String(text || '').trim();
        if (hideNumbers) {
            raw = raw.replace(/\{PAGE\}(\s*\/\s*\{NUMPAGES\})?/gi, '').replace(/\{NUMPAGES\}/gi, '')
                .replace(/\s*[·•|]\s*$/g, '').replace(/^\s*[·•|]\s*/g, '').trim();
        }
        if (kind === 'header') {
            var tpl = tplOverride || headerTplId();
            if (isStructuredHeader(tpl)) return hideNumbers && !raw ? '' : renderHeaderTemplateHtml(tpl);
            if (tpl === 'blank' || !raw) return hideNumbers ? '' : '<span class="hf-placeholder">' + tt('headerHint') + '</span>';
            return substPageFields(raw, page, total);
        }
        var hasField = /\{PAGE\}/i.test(String(text || ''));
        if (hideNumbers) {
            if (!raw) return { main: '', right: '' };
            return { main: substPageFields(raw, page, total), right: '' };
        }
        if (!raw) {
            return { main: '<span class="hf-placeholder">' + tt('footerHint') + '</span>', right: page + ' / ' + total };
        }
        return {
            main: substPageFields(raw, page, total),
            right: hasField ? '' : (page + ' / ' + total)
        };
    }

    function caretFromPoint(x, y) {
        if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
        var pos = document.caretPositionFromPoint && document.caretPositionFromPoint(x, y);
        if (!pos) return null;
        var r = document.createRange();
        r.setStart(pos.offsetNode, pos.offset);
        r.collapse(true);
        return r;
    }

    function chromeKindAt(x, y) {
        var el = document.elementFromPoint(x, y);
        if (el) {
            if (el.closest('.hf-close')) return 'close';
            if (el.closest('.page-header-zone')) return 'header';
            if (el.closest('.page-footer-zone')) return 'footer';
            if (el.closest('.page-gap-band')) return 'gap';
            if (el.closest('.hf-tab')) return 'tab';
        }
        return chromeKindFromGeometry(x, y);
    }

    function chromeKindFromGeometry(clientX, clientY) {
        var editor = ed();
        if (!editor) return 'body';
        var er = editor.getBoundingClientRect();
        if (!er.width || !er.height) return 'body';
        var yCss = (clientY - er.top) * (editor.offsetHeight / er.height);
        var xCss = (clientX - er.left) * (editor.offsetWidth / er.width);
        var w = pageW();
        if (xCss < -2 || xCss > w + 2 || yCss < -2) return 'body';
        var h = pageH();
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var pageIndex = Math.floor(Math.max(0, yCss) / h);
        var pages = Math.max(1, Math.ceil(editor.scrollHeight / h));
        var yInPage = yCss - pageIndex * h;
        if (pageIndex < pages - 1 && yInPage > h - PAGE_SEAM) return 'gap';
        if (yInPage < m.top) return 'header';
        if (yInPage > h - m.bottom) return 'footer';
        return 'body';
    }

    function isTypingField(el) {
        if (!el || !el.tagName) return false;
        var tag = el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (el.isContentEditable && el.closest && !el.closest('#editor, .header-content, .footer-content, [data-hf-field]')) return true;
        return false;
    }

    function placeCaretIn(el, ev) {
        el.focus();
        var sel = window.getSelection();
        var range = null;
        if (ev) range = caretFromPoint(ev.clientX, ev.clientY);
        if (range && el.contains(range.startContainer)) {
            sel.removeAllRanges();
            sel.addRange(range);
            return;
        }
        range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(!el.textContent);
        sel.removeAllRanges();
        sel.addRange(range);
    }

    function commitHeaderFooter() {
        var st = window._abeneHf;
        if (!st || !st.content) return;
        var hint = tt(st.type === 'footer' ? 'footerHint' : 'headerHint');
        var sec = window.ABENE && window.ABENE.Sections && typeof window.ABENE.Sections.commitFromZone === 'function'
            ? window.ABENE.Sections
            : null;
        if (st.type === 'header' && st.structured) {
            var fields = readHfFields(st.content);
            if (sec && sec.commitFromZone(st.type, { val: fields.title || '', fields: fields, structured: true, template: headerTplId() }, st.zone)) {
                return;
            }
            A().pageHeaderFields = fields;
            A().pageHeaderText = fields.title || A().pageHeaderText || '';
            persistHeaderState();
            if (sec && typeof sec.syncRootFromGlobal === 'function') sec.syncRootFromGlobal();
            return;
        }
        var val = String(st.content.innerText || '').replace(/\u200b/g, '');
        if (val.trim() === hint) val = '';
        if (sec && sec.commitFromZone(st.type, { val: val }, st.zone)) return;
        if (st.type === 'footer') {
            A().pageFooterText = val;
            try { localStorage.setItem('abeneFooter', val); } catch (err) {}
        } else {
            A().pageHeaderText = val;
            persistHeaderState();
        }
        if (sec && typeof sec.syncRootFromGlobal === 'function') sec.syncRootFromGlobal();
    }

    function unlinkHfIfNeeded(zone, type) {
        if (!zone || zone.getAttribute('data-hf-linked') !== '1') return;
        var S = window.ABENE && window.ABENE.Sections;
        if (S && typeof S.ensureOwnFromZone === 'function') S.ensureOwnFromZone(zone, type);
        var sec = zone.getAttribute('data-abene-sec') || '0';
        var chrome = document.getElementById('pageChrome');
        var sel = (type === 'footer' ? '.page-footer-zone' : '.page-header-zone') + '[data-abene-sec="' + sec + '"]';
        (chrome ? chrome.querySelectorAll(sel) : [zone]).forEach(function (z) {
            z.setAttribute('data-hf-linked', '0');
            z.setAttribute('data-hf-source', sec);
        });
        if (typeof showToast === 'function') showToast(tt('hfUnlinkedToast'));
    }

    function decorateHfTab(zone, type) {
        var tab = zone.querySelector('.hf-tab');
        if (!tab || tab.querySelector('.hf-close')) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hf-close';
        btn.title = tt('hfCloseHint');
        btn.setAttribute('aria-label', tt('hfCloseHint'));
        btn.textContent = '✕';
        btn.addEventListener('mousedown', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
        });
        btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            window.abeneCloseHeaderFooter();
        });
        tab.appendChild(btn);
        tab.title = tt('hfCloseHint');
    }

    window.enterHeaderFooter = function (type, zone, ev) {
        var editor = ed();
        if (!editor || !zone) return;
        var content = zone.querySelector(type === 'footer' ? '.footer-content' : '.header-content');
        if (!content) return;
        var st = window._abeneHf;
        if (st && st.content === content && editor.classList.contains('editing-header-footer')) {
            var already = ev && ev.target && ev.target.closest && ev.target.closest('[data-hf-field]');
            placeCaretIn(already || content.querySelector('[data-hf-field]') || content, ev);
            return;
        }
        if (st && st.type && st.content !== content) commitHeaderFooter();
        editor.contentEditable = 'false';
        editor.classList.add('editing-header-footer');
        var chrome = document.getElementById('pageChrome');
        var page0 = Math.max(0, (parseInt(zone.getAttribute('data-page'), 10) || 1) - 1);
        window._abeneHfLastPage = page0;
        var srcKey = zone.getAttribute('data-hf-source') || zone.getAttribute('data-abene-sec') || '0';
        var pageHf = (window.ABENE && window.ABENE.Sections && window.ABENE.Sections.hfForPage)
            ? window.ABENE.Sections.hfForPage(page0, window.abeneCountUsedPages ? window.abeneCountUsedPages(editor) : page0 + 1)
            : null;
        if (chrome) {
            chrome.classList.add('hf-guides-on');
            chrome.querySelectorAll('.page-header-zone, .page-footer-zone').forEach(function (z) {
                z.classList.remove('active');
                z.querySelectorAll('[contenteditable="true"]').forEach(function (old) {
                    if (old !== content && !content.contains(old)) old.contentEditable = 'false';
                });
            });
            chrome.querySelectorAll(type === 'footer' ? '.page-footer-zone' : '.page-header-zone').forEach(function (z) {
                var same = (z.getAttribute('data-hf-source') || z.getAttribute('data-abene-sec') || '0') === srcKey;
                if (same) {
                    z.classList.add('active');
                    decorateHfTab(z, type);
                }
            });
        }
        var structured = type === 'header' && isStructuredHeader((pageHf && pageHf.template) || headerTplId());
        window._abeneHf = { type: type, zone: zone, content: content, structured: structured, source: srcKey };
        if (structured) {
            content.contentEditable = 'false';
            var fields = content.querySelectorAll('[data-hf-field]');
            fields.forEach(function (f) {
                f.contentEditable = 'true';
                f.spellcheck = true;
            });
            content.oninput = function () {
                unlinkHfIfNeeded(zone, type);
                var live = readHfFields(content);
                if (chrome) {
                    var src = zone.getAttribute('data-hf-source') || zone.getAttribute('data-abene-sec') || '0';
                    chrome.querySelectorAll('.page-header-zone[data-hf-source="' + src + '"] .header-content').forEach(function (c) {
                        if (c === content) return;
                        c.querySelectorAll('[data-hf-field]').forEach(function (el) {
                            var k = el.getAttribute('data-hf-field');
                            if (k && live[k] !== undefined) el.textContent = live[k];
                        });
                    });
                }
            };
            content.onkeydown = function (event) {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    window.abeneCloseHeaderFooter();
                    return;
                }
                if (event.key === 'Enter') {
                    event.preventDefault();
                    return;
                }
                if (event.key === 'Tab') {
                    event.preventDefault();
                    var list = Array.prototype.slice.call(content.querySelectorAll('[data-hf-field]'));
                    var i = list.indexOf(event.target.closest('[data-hf-field]'));
                    if (i < 0) return;
                    var next = event.shiftKey ? list[(i - 1 + list.length) % list.length] : list[(i + 1) % list.length];
                    if (next) placeCaretIn(next, null);
                }
            };
            content.onblur = null;
            var target = (ev && ev.target && ev.target.closest && ev.target.closest('[data-hf-field]')) || fields[0];
            if (target) placeCaretIn(target, ev);
            return;
        }
        var raw = type === 'footer'
            ? ((pageHf && pageHf.footer != null) ? pageHf.footer : (A().pageFooterText || ''))
            : ((pageHf && pageHf.header != null) ? pageHf.header : (A().pageHeaderText || ''));
        content.textContent = raw;
        content.contentEditable = 'true';
        content.spellcheck = true;
        content.oninput = function () {
            unlinkHfIfNeeded(zone, type);
            var live = content.innerText;
            var selClass = type === 'footer' ? '.footer-content' : '.header-content';
            var src = zone.getAttribute('data-hf-source') || zone.getAttribute('data-abene-sec') || '0';
            if (chrome) {
                chrome.querySelectorAll((type === 'footer' ? '.page-footer-zone' : '.page-header-zone') + '[data-hf-source="' + src + '"] ' + selClass).forEach(function (c) {
                    if (c !== content) c.textContent = live;
                });
            }
        };
        content.onkeydown = function (event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                window.abeneCloseHeaderFooter();
                return;
            }
            if (event.key === 'Tab') {
                event.preventDefault();
                runInsertText('\t');
            }
        };
        content.onblur = null;
        placeCaretIn(content, ev);
    };

    window.abeneCloseHeaderFooter = function () {
        var editor = ed();
        if (!editor) return;
        if (!editor.classList.contains('editing-header-footer') && !window._abeneHf) return;
        commitHeaderFooter();
        var st = window._abeneHf;
        if (st && st.content) {
            st.content.contentEditable = 'false';
            st.content.onkeydown = null;
            st.content.oninput = null;
            st.content.querySelectorAll('[data-hf-field]').forEach(function (f) {
                f.contentEditable = 'false';
            });
        }
        window._abeneHf = null;
        editor.contentEditable = 'true';
        editor.classList.remove('editing-header-footer');
        var chrome = document.getElementById('pageChrome');
        if (chrome) {
            chrome.classList.remove('hf-guides-on');
            chrome.querySelectorAll('.active').forEach(function (z) { z.classList.remove('active'); });
        }
        window._abeneChromeSig = '';
        if (typeof saveUndoState === 'function') saveUndoState();
        if (typeof window.renderPageDecorations === 'function') window.renderPageDecorations();
        editor.focus();
    };

    function bindHeaderFooterZones(chrome) {
        function bindZone(zone, type) {
            zone.title = tt(type === 'footer' ? 'footerHint' : 'headerHint');
            zone.addEventListener('mousedown', function (ev) {
                if (ev.target.closest('.hf-close')) return;
                var editor = ed();
                if (zone.classList.contains('active') && editor.classList.contains('editing-header-footer')) return;
                ev.preventDefault();
                ev.stopPropagation();
                if (editor.classList.contains('editing-header-footer')) {
                    window.enterHeaderFooter(type, zone, ev);
                }
            });
            zone.addEventListener('dblclick', function (ev) {
                if (ev.target.closest('.hf-close')) return;
                ev.preventDefault();
                ev.stopPropagation();
                window.enterHeaderFooter(type, zone, ev);
            });
            var tab = zone.querySelector('.hf-tab');
            if (tab) {
                tab.addEventListener('click', function (ev) {
                    if (ev.target.closest('.hf-close')) return;
                    ev.preventDefault();
                    ev.stopPropagation();
                    window.enterHeaderFooter(type, zone, ev);
                });
            }
        }
        chrome.querySelectorAll('.page-header-zone').forEach(function (zone) { bindZone(zone, 'header'); });
        chrome.querySelectorAll('.page-footer-zone').forEach(function (zone) { bindZone(zone, 'footer'); });
        chrome.querySelectorAll('.page-gap-band').forEach(function (gap) {
            gap.addEventListener('dblclick', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
            });
        });
    }

    function placeCaretAtCss(editor, xCss, yCss) {
        var er = editor.getBoundingClientRect();
        if (!er.width || !er.height) return false;
        var x = er.left + xCss * (er.width / editor.offsetWidth);
        var y = er.top + yCss * (er.height / editor.offsetHeight);
        var caret = caretFromPoint(x, y);
        if (!caret || !editor.contains(caret.startContainer)) return false;
        window._abeneSnapping = true;
        window._abeneSnapLock = true;
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(caret);
        window._abeneSnapping = false;
        var node = caret.startContainer;
        if (node && node.nodeType !== 1) node = node.parentElement;
        if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
        requestAnimationFrame(function () { window._abeneSnapLock = false; });
        return true;
    }

    function pageIndexFromCaret() {
        var editor = ed();
        var sel = window.getSelection();
        if (!sel.rangeCount || !editor.contains(sel.anchorNode)) return 0;
        var r = sel.getRangeAt(0).getBoundingClientRect();
        var er = editor.getBoundingClientRect();
        if (!er.height) return 0;
        var yCss = (r.top - er.top) * (editor.offsetHeight / er.height);
        return Math.max(0, Math.floor(yCss / pageH()));
    }

    function jumpCaretToPageBody(pageIndex, atEnd) {
        var editor = ed();
        if (!editor) return;
        var h = pageH();
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var pages = Math.max(1, Math.ceil(Math.max(h, editor.scrollHeight) / h));
        pageIndex = Math.max(0, Math.min(pages - 1, pageIndex));
        var yCss = atEnd
            ? (pageIndex + 1) * h - m.bottom - 10
            : pageIndex * h + m.top + 8;
        var maxY = Math.max(m.top + 8, editor.scrollHeight - 8);
        if (yCss > maxY) yCss = maxY;
        placeCaretAtCss(editor, m.left + 10, yCss);
    }

    function snapCaretToWritingZone() {
        if (window._abeneSnapping || window._abeneLayingOut || window._abenePointerDown) return;
        var editor = ed();
        if (!editor || editor.classList.contains('editing-header-footer')) return;
        if (editor.getAttribute('contenteditable') === 'false') return;
        var sel = window.getSelection();
        if (!sel.rangeCount || !sel.isCollapsed) return;
        if (!editor.contains(sel.anchorNode)) return;
        var r = sel.getRangeAt(0).getBoundingClientRect();
        if (!r || (r.top === 0 && r.bottom === 0)) return;
        var x = r.left + Math.min(4, Math.max(0, r.width / 2));
        var y = r.top + Math.min(6, Math.max(1, r.height / 2));
        var kind = chromeKindAt(x, y);
        if (kind !== 'header' && kind !== 'footer' && kind !== 'gap') return;
        if (window._abeneSnapLock) return;
        var er = editor.getBoundingClientRect();
        var yCss = (r.top - er.top) * (editor.offsetHeight / Math.max(1, er.height));
        var pageIndex = Math.max(0, Math.floor(yCss / pageH()));
        var dir = window._abeneNavDir || 0;
        if (dir > 0 && (kind === 'footer' || kind === 'gap')) {
            jumpCaretToPageBody(pageIndex + 1, false);
            return;
        }
        if (dir < 0 && (kind === 'header' || kind === 'gap')) {
            if (pageIndex <= 0) {
                jumpCaretToPageBody(0, false);
                return;
            }
            jumpCaretToPageBody(pageIndex - 1, true);
            return;
        }
        var chrome = document.getElementById('pageChrome');
        if (!chrome) return;
        var el = document.elementFromPoint(x, y);
        var band = el && (el.closest('.page-header-zone') || el.closest('.page-footer-zone') || el.closest('.page-gap-band'));
        if (!band) return;
        var br = band.getBoundingClientRect();
        var m = A().pageMargins || { left: 96, right: 96 };
        var targetY = kind === 'header' || (kind === 'gap' && br.bottom > y)
            ? br.bottom + 8
            : br.top - 8;
        var targetX = editor.getBoundingClientRect().left + m.left + 8;
        var caret = caretFromPoint(targetX, targetY);
        if (!caret || !editor.contains(caret.startContainer)) return;
        window._abeneSnapping = true;
        window._abeneSnapLock = true;
        sel.removeAllRanges();
        sel.addRange(caret);
        window._abeneSnapping = false;
        requestAnimationFrame(function () { window._abeneSnapLock = false; });
    }

    function isCaretAtEdge(el, atEnd) {
        var sel = window.getSelection();
        if (!sel.rangeCount || !sel.isCollapsed) return false;
        var r = sel.getRangeAt(0);
        if (!el.contains(r.startContainer)) return false;
        var edge = document.createRange();
        edge.selectNodeContents(el);
        edge.collapse(!atEnd);
        return r.compareBoundaryPoints(Range.START_TO_START, edge) === 0;
    }

    function visibleLen(s) {
        return String(s || '').replace(/[\u200b\u00a0]/g, ' ').replace(/\s+/g, ' ').trim().length;
    }

    function editorTopChild(el, editor) {
        var n = el;
        while (n && n.parentElement && n.parentElement !== editor) n = n.parentElement;
        return n && n.parentElement === editor ? n : null;
    }

    function skipFlowSibling(el, dir) {
        var sib = el;
        while (sib && sib.classList && sib.classList.contains('abene-page-flow')) {
            sib = dir < 0 ? sib.previousElementSibling : sib.nextElementSibling;
        }
        return sib;
    }

    function isAtomicEl(el) {
        if (!el || el.nodeType !== 1) return false;
        if (el.id === 'editor') return false;
        if (el.classList.contains('abene-page-flow')) return false;
        if (el.classList.contains('abene-footnotes') || el.getAttribute('data-abene-notes') === 'footnotes') return false;
        if (el.classList.contains('abene-img-anchor')) return false;
        if (el.classList.contains('abene-obj-free') || el.classList.contains('abene-obj-behind') || el.classList.contains('abene-obj-front')) return false;
        if (el.classList.contains('page-break-marker')) return true;
        if (el.classList.contains('abene-section-break')) return true;
        if (el.classList.contains('watermark') || el.classList.contains('abene-wm')) return true;
        if (el.tagName === 'IMG') return true;
        if (el.classList.contains('abene-drop-cap') || el.classList.contains('drop-cap')) return true;
        var blk = el.getAttribute('data-abene-block');
        if (blk === 'cover' || blk === 'titlepage' || blk === 'toc' || blk === 'annex' ||
            blk === 'body-logo' || blk === 'confidential' || blk === 'signs' ||
            blk === 'devis' || blk === 'receipt') return true;
        if (el.classList.contains('abene-paper-locked')) return true;
        if (el.getAttribute('data-abene-status') === 'final' && el.hasAttribute('data-abene-block')) return true;
        if (el.getAttribute('contenteditable') === 'false' && !el.closest('table')) return true;
        return false;
    }

    function removeAtomic(el) {
        if (!el) return;
        var next = el.nextElementSibling;
        var prev = el.previousElementSibling;
        var isModel = el.getAttribute && (el.getAttribute('data-abene-break') === 'model' ||
            /^(cover|titlepage|toc|annex)$/.test(el.getAttribute('data-abene-block') || ''));
        el.remove();
        if (isModel) {
            var side = next;
            while (side && side.classList && side.classList.contains('abene-page-flow')) {
                var n = side.nextElementSibling;
                side.remove();
                side = n;
            }
            if (side && side.classList && side.classList.contains('page-break-marker') &&
                side.getAttribute('data-abene-break') === 'model') {
                side.remove();
            }
            side = prev;
            while (side && side.classList && side.classList.contains('abene-page-flow')) {
                var p = side.previousElementSibling;
                if (side.parentNode) side.remove();
                side = p;
            }
        }
    }

    function rangeFullyContains(range, el) {
        try {
            var r = document.createRange();
            r.selectNode(el);
            return range.compareBoundaryPoints(Range.START_TO_START, r) <= 0 &&
                range.compareBoundaryPoints(Range.END_TO_END, r) >= 0;
        } catch (err) {
            return false;
        }
    }

    function isEditableModelBlock(el) {
        if (!el || !el.getAttribute) return false;
        var blk = el.getAttribute('data-abene-block');
        return blk === 'cover' || blk === 'titlepage' || blk === 'toc' || blk === 'annex' ||
            blk === 'signs' || blk === 'confidential' || blk === 'body-logo';
    }

    function rangeHitsBlocker(range, editor) {
        var list = editor.querySelectorAll('.abene-page-flow, .page-break-marker, .watermark, .abene-wm, img, [contenteditable="false"], [data-abene-block]');
        var i;
        for (i = 0; i < list.length; i++) {
            var el = list[i];
            if (el === editor) continue;
            if (el.closest && el.closest('.page-header-zone, .page-footer-zone, .page-chrome')) continue;
            try {
                if (!range.intersectsNode(el)) continue;
            } catch (err) { continue; }
            if (el.classList.contains('abene-page-flow') || el.classList.contains('page-break-marker')) return el;
            if (isEditableModelBlock(el)) {
                if (rangeFullyContains(range, el)) return el;
                continue;
            }
            if (isAtomicEl(el)) return el;
        }
        return null;
    }

    function caretAtContentEdge(block, atStart) {
        var sel = window.getSelection();
        if (!sel.rangeCount || !sel.isCollapsed || !block) return false;
        var r = sel.getRangeAt(0);
        if (!block.contains(r.startContainer) && r.startContainer !== block) return false;
        try {
            var slice = document.createRange();
            slice.selectNodeContents(block);
            if (atStart) slice.setEnd(r.startContainer, r.startOffset);
            else slice.setStart(r.startContainer, r.startOffset);
            return !visibleLen(slice.toString());
        } catch (err) {
            return false;
        }
    }

    function mergeEditorBlocks(prev, block) {
        var marker = document.createTextNode('\u200b');
        prev.appendChild(marker);
        while (block.firstChild) prev.appendChild(block.firstChild);
        block.remove();
        var sel = window.getSelection();
        var r = document.createRange();
        r.setStart(marker, 0);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
        if (marker.parentNode) marker.parentNode.removeChild(marker);
    }

    function pruneEmptyModelBlocks(editor) {
        editor.querySelectorAll('[data-abene-block="cover"], [data-abene-block="titlepage"], [data-abene-block="toc"], [data-abene-block="annex"], [data-abene-block="confidential"], [data-abene-block="signs"]').forEach(function (el) {
            if (visibleLen(el.innerText) > 1) return;
            var brk = el.nextElementSibling;
            el.remove();
            while (brk && brk.classList && brk.classList.contains('abene-page-flow')) {
                var n = brk.nextElementSibling;
                brk.remove();
                brk = n;
            }
            if (brk && brk.classList && brk.classList.contains('page-break-marker') &&
                brk.getAttribute('data-abene-break') === 'model') brk.remove();
        });
    }

    function afterEditorDelete(editor) {
        pruneEmptyModelBlocks(editor);
        if (!editor.innerHTML.replace(/\s|&nbsp;|<br\s*\/?>/gi, '').trim()) editor.innerHTML = '<p class="abene-normal"><br></p>';
        if (typeof saveUndoState === 'function') saveUndoState();
        if (typeof onEditorInput === 'function') onEditorInput();
        else if (window.abeneSchedulePageFlow) window.abeneSchedulePageFlow();
        else if (typeof refreshPagination === 'function') refreshPagination();
    }

    function imageBesideCaret(forward) {
        var sel = window.getSelection();
        if (!sel.rangeCount || !sel.isCollapsed) return null;
        var r = sel.getRangeAt(0);
        var n = r.startContainer;
        function skipEmpty(node, dir) {
            while (node && ((node.nodeType === 3 && !visibleLen(node.textContent)) || (node.nodeType === 1 && node.tagName === 'BR'))) {
                node = dir < 0 ? node.previousSibling : node.nextSibling;
            }
            return node;
        }
        if (n.nodeType === 3) {
            if (!forward && r.startOffset === 0) {
                var p = skipEmpty(n.previousSibling, -1);
                if (p && p.tagName === 'IMG') return p;
            }
            if (forward && r.startOffset === n.textContent.length) {
                var nx = skipEmpty(n.nextSibling, 1);
                if (nx && nx.tagName === 'IMG') return nx;
            }
            return null;
        }
        if (n.nodeType === 1) {
            var child = n.childNodes[r.startOffset];
            if (forward) {
                child = skipEmpty(child, 1);
                if (child && child.tagName === 'IMG') return child;
            } else {
                var prev = skipEmpty(n.childNodes[r.startOffset - 1], -1);
                if (prev && prev.tagName === 'IMG') return prev;
            }
        }
        return null;
    }

    function handleEditorDelete(e) {
        if (e.key !== 'Backspace' && e.key !== 'Delete') return false;
        if (e.altKey || e.ctrlKey || e.metaKey) return false;
        if (document.body.classList.contains('abene-excel-mode')) return false;
        if (isTypingField(e.target)) return false;
        var editor = ed();
        if (!editor || editor.classList.contains('editing-header-footer')) return false;
        if (editor.getAttribute('contenteditable') === 'false') return false;
        if (A().documentState && A().documentState.protected) return false;
        var sel = window.getSelection();
        if (!sel.rangeCount) return false;
        if (!editor.contains(sel.anchorNode) && sel.anchorNode !== editor) return false;
        var forward = e.key === 'Delete';
        var selectedImg = editor.querySelector('img.selected');
        if (selectedImg) {
            e.preventDefault();
            selectedImg.remove();
            afterEditorDelete(editor);
            return true;
        }
        var edgeImg = imageBesideCaret(forward);
        if (edgeImg && editor.contains(edgeImg)) {
            e.preventDefault();
            edgeImg.remove();
            afterEditorDelete(editor);
            return true;
        }

        if (!sel.isCollapsed) {
            var range = sel.getRangeAt(0);
            if (!rangeHitsBlocker(range, editor)) return false;
            e.preventDefault();
            editor.querySelectorAll('.abene-page-flow, .page-break-marker, .watermark, .abene-wm, img, [contenteditable="false"], [data-abene-block]').forEach(function (el) {
                if (el === editor) return;
                try {
                    if (!range.intersectsNode(el)) return;
                } catch (err) { return; }
                if (isEditableModelBlock(el) && !rangeFullyContains(range, el)) return;
                if (el.classList.contains('abene-page-flow')) el.remove();
                else if (isAtomicEl(el)) removeAtomic(el);
            });
            try {
                var now = window.getSelection();
                if (now.rangeCount && !now.isCollapsed) now.getRangeAt(0).deleteContents();
            } catch (err2) {}
            afterEditorDelete(editor);
            return true;
        }

        var node = sel.anchorNode;
        if (node && node.nodeType !== 1) node = node.parentElement;
        if (!node) return false;
        var locked = node.closest && node.closest('.abene-paper-locked, [data-abene-status="final"]');
        if (locked && locked !== editor && editor.contains(locked) && locked.getAttribute('contenteditable') === 'false') {
            e.preventDefault();
            removeAtomic(locked);
            afterEditorDelete(editor);
            return true;
        }
        var ceFalse = node.closest && node.closest('[contenteditable="false"]');
        if (ceFalse && ceFalse !== editor && editor.contains(ceFalse) && !ceFalse.closest('table')) {
            e.preventDefault();
            removeAtomic(ceFalse.closest('[data-abene-block]') || ceFalse);
            afterEditorDelete(editor);
            return true;
        }

        var top = editorTopChild(node, editor);
        if (!top) return false;
        var atStart = caretAtContentEdge(top, true);
        var atEnd = caretAtContentEdge(top, false);

        if (!forward && atStart) {
            var prev = skipFlowSibling(top.previousElementSibling, -1);
            if (prev && isAtomicEl(prev)) {
                e.preventDefault();
                removeAtomic(prev);
                afterEditorDelete(editor);
                return true;
            }
            if (prev && prev !== top && !isAtomicEl(prev) && prev.tagName !== 'TABLE') {
                var between = top.previousElementSibling;
                var hadFlow = between && between.classList.contains('abene-page-flow');
                if (hadFlow) {
                    e.preventDefault();
                    while (top.previousElementSibling && top.previousElementSibling.classList.contains('abene-page-flow')) {
                        top.previousElementSibling.remove();
                    }
                    mergeEditorBlocks(prev, top);
                    afterEditorDelete(editor);
                    return true;
                }
            }
        }
        if (forward && atEnd) {
            var next = skipFlowSibling(top.nextElementSibling, 1);
            if (next && isAtomicEl(next)) {
                e.preventDefault();
                removeAtomic(next);
                afterEditorDelete(editor);
                return true;
            }
            if (next && next !== top && !isAtomicEl(next) && next.tagName !== 'TABLE') {
                var nextBetween = top.nextElementSibling;
                if (nextBetween && nextBetween.classList.contains('abene-page-flow')) {
                    e.preventDefault();
                    while (top.nextElementSibling && top.nextElementSibling.classList.contains('abene-page-flow')) {
                        top.nextElementSibling.remove();
                    }
                    mergeEditorBlocks(top, next);
                    afterEditorDelete(editor);
                    return true;
                }
            }
        }
        return false;
    }

    window.abeneOnEditorNav = function (e) {
        if (document.body.classList.contains('abene-excel-mode')) return;
        if (isTypingField(e.target)) return;
        var editor = ed();
        if (!editor) return;
        var nav = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1, PageDown: 1, PageUp: -1 };
        if (editor.classList.contains('editing-header-footer')) {
            if (e.key === 'ArrowDown' && window._abeneHf && window._abeneHf.type === 'header' && isCaretAtEdge(window._abeneHf.content, true)) {
                var chrome = document.getElementById('pageChrome');
                var zone = chrome && chrome.querySelector('.page-footer-zone');
                if (zone) { e.preventDefault(); window.enterHeaderFooter('footer', zone); }
            }
            if (e.key === 'ArrowUp' && window._abeneHf && window._abeneHf.type === 'footer' && isCaretAtEdge(window._abeneHf.content, false)) {
                var chromeUp = document.getElementById('pageChrome');
                var hzone = chromeUp && chromeUp.querySelector('.page-header-zone');
                if (hzone) { e.preventDefault(); window.enterHeaderFooter('header', hzone); }
            }
            return;
        }
        if (!nav[e.key]) return;
        if ((e.ctrlKey || e.metaKey) && (e.key === 'PageDown' || e.key === 'PageUp')) {
            e.preventDefault();
            var cur = pageIndexFromCaret();
            jumpCaretToPageBody(e.key === 'PageDown' ? cur + 1 : cur - 1, e.key === 'PageUp');
            return;
        }
        window._abeneNavDir = nav[e.key];
        requestAnimationFrame(function () {
            snapCaretToWritingZone();
            setTimeout(function () { window._abeneNavDir = 0; }, 80);
        });
    };

    var SHORTCUTS = {
        'en-US': { b: 'bold', i: 'italic', u: 'underline', s: 'save', n: 'new', o: 'open', p: 'print', f: 'find', h: 'replace', g: 'goto', a: 'selectAll', k: 'link', l: 'left', e: 'center', r: 'right', j: 'justify', d: 'font', z: 'undo', y: 'redo', x: 'cut', c: 'copy', v: 'paste' },
        'fr-FR': { g: 'bold', i: 'italic', u: 'underline', s: 'save', n: 'new', o: 'open', a: 'selectAll', f: 'find', h: 'replace', p: 'print', b: 'goto', z: 'undo', y: 'redo', x: 'cut', c: 'copy', v: 'paste', e: 'center', j: 'justify', d: 'font', k: 'link' },
        'pt-PT': { n: 'bold', i: 'italic', s: 'underline', b: 'save', o: 'new', a: 'open', t: 'selectAll', l: 'find', f: 'find', h: 'replace', p: 'print', z: 'undo', y: 'redo', x: 'cut', c: 'copy', v: 'paste', e: 'center', j: 'justify', q: 'left', r: 'right', d: 'font', k: 'link' },
        'es-ES': { n: 'bold', k: 'italic', i: 'italic', s: 'underline', g: 'save', u: 'new', a: 'open', t: 'selectAll', b: 'find', f: 'find', h: 'replace', p: 'print', z: 'undo', y: 'redo', x: 'cut', c: 'copy', v: 'paste', e: 'center', j: 'justify', q: 'left', d: 'font' }
    };

    function runShortcutAction(name) {
        if (name === 'bold') runExec('bold');
        else if (name === 'italic') runExec('italic');
        else if (name === 'underline') runExec('underline');
        else if (name === 'cut') runExec('cut');
        else if (name === 'copy') runExec('copy');
        else if (name === 'paste' && typeof pasteContent === 'function') pasteContent();
        else if (name === 'selectAll' && typeof selectAll === 'function') selectAll();
        else if (name === 'undo' && typeof undo === 'function') undo();
        else if (name === 'redo' && typeof redo === 'function') redo();
        else if (name === 'save' && typeof openSaveChooser === 'function') openSaveChooser(); // Guardar only — never export/download
        else if (name === 'save' && typeof saveDocument === 'function') saveDocument();
        else if (name === 'new' && typeof newDocument === 'function') newDocument();
        else if (name === 'open' && typeof openFile === 'function') openFile();
        else if (name === 'print' && typeof printDocument === 'function') printDocument();
        else if (name === 'find' && typeof openFindReplace === 'function') openFindReplace('find');
        else if (name === 'replace' && typeof openFindReplace === 'function') openFindReplace('replace');
        else if (name === 'goto' && typeof openFindReplace === 'function') openFindReplace('goto');
        else if (name === 'link' && typeof insertLink === 'function') insertLink();
        else if (name === 'left') runExec('justifyLeft');
        else if (name === 'center') runExec('justifyCenter');
        else if (name === 'right') runExec('justifyRight');
        else if (name === 'justify') runExec('justifyFull');
        else if (name === 'font' && typeof openFontDialog === 'function') openFontDialog();
        else if (name === 'pageBreak' && typeof insertPageBreak === 'function') insertPageBreak();
        else return false;
        return true;
    }

    window.abeneDispatchShortcut = function (e) {
        if (document.body.classList.contains('abene-excel-mode')) return false;
        if (isTypingField(e.target)) return false;
        if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
        var lang = localStorage.getItem('abeneLanguage') || 'pt-PT';
        var map = SHORTCUTS[lang] || SHORTCUTS['pt-PT'];
        var k = e.key.toLowerCase();
        if (e.key === 'Enter') {
            // Ctrl+Enter / Cmd+Enter only — never hijack plain Enter.
            var edEl = ed();
            if (edEl && edEl.classList.contains('editing-header-footer')) return false;
            e.preventDefault();
            e.stopPropagation();
            return runShortcutAction('pageBreak');
        }
        if (e.shiftKey && lang === 'fr-FR') {
            if (k === 'g') { e.preventDefault(); runExec('justifyLeft'); return true; }
            if (k === 'd') { e.preventDefault(); runExec('justifyRight'); return true; }
        }
        if (e.shiftKey) return false;
        // Clipboard: never steal the keydown — browser native copy/cut/paste (+ our
        // copy/paste event listeners) must run. execCommand after preventDefault fails.
        if (k === 'c' || k === 'x' || k === 'v') return false;
        // Ctrl/Cmd+A = Selecionar tudo (OS/Word standard), even when locale maps A to Abrir.
        if (k === 'a') {
            e.preventDefault();
            e.stopPropagation();
            return runShortcutAction('selectAll');
        }
        var action = map[k];
        if (!action) return false;
        // Locale may still map T→selectAll (pt/es); skip redundant clipboard actions.
        if (action === 'copy' || action === 'cut' || action === 'paste') return false;
        e.preventDefault();
        e.stopPropagation();
        return runShortcutAction(action);
    };

    function tryClickAndType(e) {
        var editor = ed();
        if (!editor || editor.classList.contains('editing-header-footer')) return false;
        if (e.target.closest && e.target.closest('img, table, a, button, .page-header-zone, .page-footer-zone, .page-gap-band')) return false;
        var hit = e.target;
        if (hit && hit !== editor) {
            var block = hit.closest && hit.closest('p, h1, h2, h3, h4, h5, h6, li, td, th, blockquote, pre');
            if (block && visibleLen(block.innerText || block.textContent)) return false;
        }
        var sel = window.getSelection();
        if (sel.rangeCount && !sel.isCollapsed && editor.contains(sel.anchorNode)) {
            var picked = sel.toString().replace(/\s/g, '');
            if (picked.length) return false;
        }
        var last = editor.lastElementChild;
        while (last && last.classList.contains('abene-page-flow')) last = last.previousElementSibling;
        if (!last) return false;
        var er = editor.getBoundingClientRect();
        if (!er.width || !er.height) return false;
        var yCss = (e.clientY - er.top) * (editor.offsetHeight / er.height);
        var xCss = (e.clientX - er.left) * (editor.offsetWidth / er.width);
        var lastBottom = last.offsetTop + last.offsetHeight;
        if (yCss < lastBottom + 8) return false;
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var h = pageH();
        var yInPage = yCss - Math.floor(Math.max(0, yCss) / h) * h;
        if (yInPage < m.top || yInPage > h - m.bottom) return false;
        var writingW = Math.max(40, pageW() - m.left - m.right);
        var xIn = xCss - m.left;
        var align = 'left';
        if (xIn > writingW * 2 / 3) align = 'right';
        else if (xIn > writingW / 3) align = 'center';
        e.preventDefault();
        var pageIndex = Math.floor(yCss / h);
        var maxY = (pageIndex * h) + h - m.bottom - 16;
        var targetY = Math.min(yCss, maxY);
        var guard = 0;
        while (last.offsetTop + last.offsetHeight < targetY && guard < 80) {
            var p = document.createElement('p');
            p.className = 'abene-normal';
            p.innerHTML = '<br>';
            p.style.textAlign = align;
            editor.appendChild(p);
            last = p;
            guard++;
        }
        last.style.textAlign = align;
        var range = document.createRange();
        range.selectNodeContents(last);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        editor.focus();
        if (typeof saveUndoState === 'function') saveUndoState();
        if (window.abeneSchedulePageFlow) window.abeneSchedulePageFlow();
        return true;
    }

    function bindPrintLayoutOnce() {
        if (window._abenePLBound) return;
        window._abenePLBound = true;
        var editor = ed();
        if (!editor) return;
        editor.addEventListener('dblclick', function (e) {
            if (editor.classList.contains('editing-header-footer')) {
                e.preventDefault();
                window.abeneCloseHeaderFooter();
                return;
            }
            var kind = chromeKindAt(e.clientX, e.clientY);
            if (kind === 'header' || kind === 'footer') {
                e.preventDefault();
                var chrome = document.getElementById('pageChrome');
                var zone = chrome && chrome.querySelector(kind === 'footer' ? '.page-footer-zone' : '.page-header-zone');
                if (zone && window.enterHeaderFooter) window.enterHeaderFooter(kind, zone, e);
                return;
            }
            if (tryClickAndType(e)) return;
        });
        editor.addEventListener('mousedown', function (e) {
            if (editor.classList.contains('editing-header-footer')) {
                e.preventDefault();
            }
        });
        editor.addEventListener('input', function (e) {
            if (!e.inputType || e.inputType.indexOf('delete') < 0) return;
            pruneEmptyModelBlocks(editor);
        });
    }

    window.abeneActivateHeaderFooter = function (type) {
        var chrome = document.getElementById('pageChrome');
        if (!chrome) return;
        var page = window._abeneHfLastPage != null ? window._abeneHfLastPage : pageIndexFromCaret();
        var sel = type === 'footer' ? '.page-footer-zone' : '.page-header-zone';
        var zones = chrome.querySelectorAll(sel);
        var zone = null;
        var i;
        for (i = 0; i < zones.length; i++) {
            if (parseInt(zones[i].getAttribute('data-page'), 10) === page + 1) {
                zone = zones[i];
                break;
            }
        }
        if (!zone) zone = zones[page] || zones[0];
        if (!zone) return;
        window.enterHeaderFooter(type, zone);
    };

    document.addEventListener('click', function (e) {
        if (!e.target.closest('.ribbon-flyout') && !e.target.closest('.ribbon-btn-sm') && !e.target.closest('.ribbon-btn')) hideFly();
    });
    document.addEventListener('selectionchange', function () {
        if (window._abeneNavDir) snapCaretToWritingZone();
        window.updateRulerFromSelection && window.updateRulerFromSelection();
        var sel = window.getSelection();
        var mini = document.getElementById('miniToolbar');
        if (!mini) return;
        var editor = ed();
        if (editor && editor.classList.contains('editing-header-footer')) {
            mini.classList.remove('visible');
            return;
        }
        if (sel.rangeCount && !sel.isCollapsed && ed().contains(sel.anchorNode)) {
            var r = sel.getRangeAt(0).getBoundingClientRect();
            mini.style.left = r.left + 'px';
            mini.style.top = Math.max(8, r.top - 40) + 'px';
            mini.classList.add('visible');
        } else mini.classList.remove('visible');
        var size = document.getElementById('fontSize');
        if (size && sel.anchorNode && ed().contains(sel.anchorNode)) {
            var p = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
            if (p) {
                var pt = Math.round(parseFloat(getComputedStyle(p).fontSize) * 72 / 96);
                if (pt) size.value = String(pt);
            }
        }
    });
    document.addEventListener('mouseup', function (e) {
        if (!window.isFormatPainterActive || !window.savedFormat) return;
        if (e.target && e.target.closest && e.target.closest('#btnFormatPainter, .ribbon-btn, .ribbon-btn-sm, .mini-toolbar, .title-bar')) return;
        var sel = window.getSelection();
        if (sel.rangeCount && !sel.isCollapsed) {
            var range = sel.getRangeAt(0);
            var span = document.createElement('span');
            var f = window.savedFormat;
            span.style.fontFamily = f.fontFamily;
            span.style.fontSize = f.fontSize;
            span.style.fontWeight = f.fontWeight;
            span.style.fontStyle = f.fontStyle;
            span.style.color = f.color;
            if (f.textDecoration) span.style.textDecoration = f.textDecoration;
            if (f.backgroundColor && f.backgroundColor !== 'rgba(0, 0, 0, 0)' && f.backgroundColor !== 'transparent') {
                span.style.backgroundColor = f.backgroundColor;
            }
            span.appendChild(range.extractContents());
            range.insertNode(span);
            var block = getBlock();
            if (block) {
                if (f.textAlign) block.style.textAlign = f.textAlign;
                if (f.lineHeight) block.style.lineHeight = f.lineHeight;
                if (f.marginLeft) block.style.marginLeft = f.marginLeft;
                if (f.textIndent) block.style.textIndent = f.textIndent;
            }
        }
        if (!formatPainterLocked) {
            window.isFormatPainterActive = false;
            document.body.style.cursor = 'default';
            var btn = document.getElementById('btnFormatPainter');
            if (btn) btn.classList.remove('active');
        }
        if (typeof saveUndoState === 'function') saveUndoState();
    });
    document.addEventListener('mousedown', function () { window._abenePointerDown = true; }, true);
    document.addEventListener('mouseup', function () {
        requestAnimationFrame(function () { window._abenePointerDown = false; });
    });
    document.addEventListener('keydown', function (e) {
        var editor = ed();
        var inEditor = editor && (document.activeElement === editor || editor.contains(document.activeElement) || (document.activeElement && document.activeElement.closest && document.activeElement.closest('.header-content, .footer-content')));
        if (e.key === 'Escape') {
            formatPainterLocked = false;
            window.isFormatPainterActive = false;
            document.body.style.cursor = 'default';
            hideFly();
            if (typeof closeAllDropdowns === 'function') closeAllDropdowns();
            if (window.abeneCloseHeaderFooter) window.abeneCloseHeaderFooter();
            var findPanel = document.getElementById('findReplacePanel');
            if (findPanel && findPanel.classList.contains('visible') && typeof window.closeFindReplace === 'function') window.closeFindReplace();
            return;
        }
        if (e.key === 'F5' && inEditor) {
            e.preventDefault();
            if (typeof openFindReplace === 'function') openFindReplace('goto');
            return;
        }
        if (inEditor && !document.body.classList.contains('abene-excel-mode')) window.abeneOnEditorNav(e);
        if (!inEditor) return;
        if (document.body.classList.contains('abene-excel-mode')) return;
        // A new user action supersedes pending Ctrl+Enter positioning retries.
        cancelPageBreakReveal();
        if (handleEditorDelete(e)) return;
        if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            requestAnimationFrame(function () {
                if (window.abeneSchedulePageFlow) window.abeneSchedulePageFlow();
            });
        }
        if (e.key === 'Tab' && !e.ctrlKey) {
            var liTab = document.activeElement && document.activeElement.closest && document.activeElement.closest('li');
            if (!liTab) {
                var selTab = window.getSelection();
                var nTab = selTab && selTab.anchorNode;
                if (nTab && nTab.nodeType !== 1) nTab = nTab.parentElement;
                liTab = nTab && nTab.closest && nTab.closest('#editor li');
            }
            if (liTab && editor.contains(liTab)) {
                e.preventDefault();
                runExec(e.shiftKey ? 'outdent' : 'indent');
                if (typeof saveUndoState === 'function') saveUndoState();
                return;
            }
            if (currentTabStops.length) {
            e.preventDefault();
            var span = document.createElement('span');
            span.className = 'abene-tab';
            var next = currentTabStops[0];
            span.style.width = Math.max(12, next.pos - (A().pageMargins || { left: 96 }).left) + 'px';
            span.innerHTML = '\u00a0';
            runInsertHTML(span.outerHTML);
            return;
            }
        }
        var mod = e.ctrlKey || e.metaKey;
        if (!mod) return;
        if (window.abeneDispatchShortcut(e)) return;
    }, true);

    window.abenePxToMm = function (px) {
        if (window.PageGeometry && typeof window.PageGeometry.pxToMm === 'function') return window.PageGeometry.pxToMm(px);
        return (Number(px) || 0) * 25.4 / ((window.PageGeometry && window.PageGeometry.dpi) || 96);
    };
    window.abeneGetCleanHtml = function (root) {
        var src = root || ed();
        if (!src) return '<p></p>';
        var clone = src.cloneNode(true);
        window.abeneStripPageFlow(clone);
        clone.querySelectorAll('.page-decoration, .page-header-zone, .page-footer-zone, .page-gap-band, .document-header, .document-footer').forEach(function (n) { n.remove(); });
        var wms = clone.querySelectorAll(':scope > .watermark');
        if (wms.length) {
            var keep = wms[0];
            var wi;
            for (wi = 1; wi < wms.length; wi++) wms[wi].remove();
            keep.style.top = '50%';
            keep.style.left = '50%';
        }
        return clone.innerHTML.trim() || '<p></p>';
    };
    window.abenePrepareForExport = function () {
        var editor = ed();
        if (editor && editor.classList.contains('editing-header-footer') && typeof window.abeneCloseHeaderFooter === 'function') {
            window.abeneCloseHeaderFooter();
        }
        if (typeof refreshPagination === 'function') refreshPagination();
        else {
            if (window.abeneLayoutPageFlow) window.abeneLayoutPageFlow();
            if (typeof window.renderPageDecorations === 'function') window.renderPageDecorations();
        }
    };
    window.abeneRemoveExportRoot = function () {
        var old = document.getElementById('abeneExportRoot');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var st = document.getElementById('abenePrintPageSize');
        if (st && st.parentNode) st.parentNode.removeChild(st);
        document.body.classList.remove('abene-printing');
    };
    window.abeneBuildPagedExport = function () {
        window.abenePrepareForExport();
        var editor = ed();
        if (!editor) return null;
        var w = pageW();
        var h = pageH();
        var m = A().pageMargins || { top: 96, bottom: 96, left: 96, right: 96 };
        var chrome = document.getElementById('pageChrome');
        var used = typeof window.abeneCountUsedPages === 'function' ? window.abeneCountUsedPages(editor) : 1;
        var pages = Math.max(1, used);
        var totalH = pages * h;
        var root = document.createElement('div');
        root.id = 'abeneExportRoot';
        root.className = 'abene-export-root';
        root.setAttribute('data-abene-export', '1');
        root.style.setProperty('--export-page-w', w + 'px');
        root.style.setProperty('--export-page-h', h + 'px');
        root.style.setProperty('--export-page-h-total', totalH + 'px');
        root.style.setProperty('--pad-top', m.top + 'px');
        root.style.setProperty('--pad-right', m.right + 'px');
        root.style.setProperty('--pad-bottom', m.bottom + 'px');
        root.style.setProperty('--pad-left', m.left + 'px');
        root.style.setProperty('--write-h', Math.max(80, h - m.top - m.bottom) + 'px');
        var pad = editor.style.padding || (m.top + 'px ' + m.right + 'px ' + m.bottom + 'px ' + m.left + 'px');
        var bg = editor.style.backgroundColor || '#fff';
        var sourceChildren = Array.prototype.slice.call(editor.children || []);
        function isOverlayObj(el) {
            if (!el || !el.classList) return false;
            if (el.classList.contains('abene-obj-free') || el.classList.contains('abene-obj-front') || el.classList.contains('abene-obj-behind')) return true;
            return /^(free|behind|front)$/.test(el.getAttribute('data-wrap') || '');
        }
        function overlayDocTop(node) {
            var t = parseFloat(node && node.style && node.style.top);
            if (isFinite(t)) return t;
            return Number(node && node.offsetTop) || 0;
        }
        function overlayDocLeft(node) {
            var l = parseFloat(node && node.style && node.style.left);
            if (isFinite(l)) return l;
            return Number(node && node.offsetLeft) || 0;
        }
        function sourcePageIndex(node) {
            if (!node || (node.classList && (node.classList.contains('abene-page-flow') || node.classList.contains('page-gap-band') || node.classList.contains('watermark')))) return -1;
            var top = isOverlayObj(node) ? overlayDocTop(node) : Number(node.offsetTop);
            if (!isFinite(top)) top = 0;
            return Math.max(0, Math.min(pages - 1, Math.floor((top + 1) / h)));
        }
        var i;
        for (i = 0; i < pages; i++) {
            var sheet = document.createElement('div');
            sheet.className = 'abene-export-sheet';
            sheet.style.cssText = 'width:' + w + 'px;height:' + h + 'px;position:relative;overflow:hidden;background:#fff;margin:0;padding:0;border:0;box-sizing:border-box;page-break-inside:avoid;break-inside:avoid;';
            var inner = document.createElement('div');
            inner.className = 'abene-export-clip';
            inner.style.cssText = 'position:absolute;left:0;top:0;width:' + w + 'px;height:' + h + 'px;overflow:hidden;';
            var edClone = editor.cloneNode(true);
            edClone.removeAttribute('id');
            edClone.removeAttribute('contenteditable');
            edClone.contentEditable = 'false';
            edClone.classList.remove('editing-header-footer');
            edClone.style.transform = 'none';
            edClone.style.margin = '0';
            edClone.style.boxShadow = 'none';
            edClone.style.outline = '';
            edClone.style.outlineOffset = '';
            edClone.style.position = 'relative';
            edClone.style.width = w + 'px';
            edClone.style.setProperty('height', h + 'px', 'important');
            edClone.style.setProperty('min-height', h + 'px', 'important');
            edClone.style.setProperty('max-height', h + 'px', 'important');
            edClone.style.overflow = 'hidden';
            edClone.style.backgroundColor = bg;
            edClone.style.padding = pad;
            edClone.style.setProperty('--page-w', w + 'px');
            edClone.style.setProperty('--page-h', h + 'px');
            edClone.style.setProperty('--pad-top', m.top + 'px');
            edClone.style.setProperty('--pad-right', m.right + 'px');
            edClone.style.setProperty('--pad-bottom', m.bottom + 'px');
            edClone.style.setProperty('--pad-left', m.left + 'px');
            edClone.style.setProperty('--write-h', Math.max(80, h - m.top - m.bottom) + 'px');
            Array.prototype.slice.call(edClone.children || []).forEach(function (child, childIndex) {
                var source = sourceChildren[childIndex];
                if (isOverlayObj(child) || isOverlayObj(source)) {
                    child.remove();
                    return;
                }
                if (!source || sourcePageIndex(source) !== i) child.remove();
            });
            /* Images libres / atrás / frente : recopier depuis le document
               (coordonnées page) au lieu de se fier à offsetTop + zoom. */
            sourceChildren.forEach(function (source) {
                if (!isOverlayObj(source)) return;
                if (sourcePageIndex(source) !== i) return;
                var obj = source.cloneNode(true);
                obj.querySelectorAll('.abene-obj-resize, .image-handle, .abene-tbox-bar').forEach(function (n) { n.remove(); });
                var top = overlayDocTop(source);
                var left = overlayDocLeft(source);
                var wrap = obj.getAttribute('data-wrap') || '';
                obj.style.setProperty('position', 'absolute', 'important');
                obj.style.setProperty('top', Math.max(0, top - i * h) + 'px', 'important');
                obj.style.setProperty('left', Math.max(0, left) + 'px', 'important');
                obj.style.setProperty('margin', '0', 'important');
                obj.style.setProperty('float', 'none', 'important');
                obj.style.setProperty('display', 'block', 'important');
                if (obj.classList.contains('abene-obj-behind') || wrap === 'behind') {
                    obj.style.setProperty('z-index', '0', 'important');
                    edClone.insertBefore(obj, edClone.firstChild);
                } else if (obj.classList.contains('abene-obj-front') || wrap === 'front') {
                    obj.style.setProperty('z-index', '8', 'important');
                    edClone.appendChild(obj);
                } else {
                    obj.style.setProperty('z-index', '6', 'important');
                    edClone.appendChild(obj);
                }
            });
            /* Un filigrane appartient à la page, pas seulement au premier écran. */
            var liveWatermark = editor.querySelector(':scope > .watermark');
            if (liveWatermark) {
                edClone.querySelectorAll(':scope > .watermark').forEach(function (wm) { wm.remove(); });
                var wmClone = liveWatermark.cloneNode(true);
                wmClone.style.setProperty('position', 'absolute', 'important');
                wmClone.style.setProperty('top', '50%', 'important');
                wmClone.style.setProperty('left', '50%', 'important');
                wmClone.style.setProperty('z-index', '0', 'important');
                edClone.insertBefore(wmClone, edClone.firstChild);
            }
            edClone.querySelectorAll('.abene-page-flow').forEach(function (sp) {
                var hh = sp.style.getPropertyValue('--flow-h') || sp.style.height || (sp.offsetHeight + 'px');
                if (hh) sp.style.setProperty('height', hh, 'important');
                sp.style.setProperty('background', '#fff', 'important');
                sp.style.setProperty('box-shadow', 'none', 'important');
            });
            inner.appendChild(edClone);
            if (chrome && chrome.childNodes.length) {
                var chClone = chrome.cloneNode(true);
                chClone.removeAttribute('id');
                chClone.classList.remove('hf-guides-on');
                chClone.querySelectorAll('.hf-tab, .hf-rule, .page-gap-band, .hf-close').forEach(function (n) { n.remove(); });
                chClone.querySelectorAll('[contenteditable]').forEach(function (el) { el.contentEditable = 'false'; });
                chClone.querySelectorAll('.page-header-zone').forEach(function (zone) {
                    if (Number(zone.getAttribute('data-page') || '1') !== i + 1) {
                        zone.remove();
                        return;
                    }
                    zone.style.top = '0px';
                    zone.style.background = '#fff';
                    zone.style.zIndex = '12';
                });
                chClone.querySelectorAll('.page-footer-zone').forEach(function (zone) {
                    if (Number(zone.getAttribute('data-page') || '1') !== i + 1) {
                        zone.remove();
                        return;
                    }
                    zone.style.height = m.bottom + 'px';
                    zone.style.top = (h - m.bottom) + 'px';
                    zone.style.setProperty('--hf-seam', '0px');
                    zone.style.background = '#fff';
                    zone.style.zIndex = '12';
                });
                chClone.querySelectorAll('.abene-page-border').forEach(function (zone) {
                    if (Number(zone.getAttribute('data-page') || '1') !== i + 1) {
                        zone.remove();
                        return;
                    }
                    zone.style.top = '10px';
                    zone.style.left = '10px';
                    zone.style.width = Math.max(40, w - 20) + 'px';
                    zone.style.height = Math.max(40, h - 20) + 'px';
                    zone.style.zIndex = '13';
                });
                chClone.querySelectorAll('.page-fn-zone').forEach(function (zone) {
                    if (Number(zone.getAttribute('data-page') || '1') !== i + 1) {
                        zone.remove();
                        return;
                    }
                    var zh = parseFloat(zone.style.height) || 48;
                    zone.style.top = Math.max(m.top || 0, h - (m.bottom || 0) - zh) + 'px';
                    zone.style.left = '0px';
                    zone.style.right = '0px';
                    zone.style.zIndex = '14';
                    zone.contentEditable = 'false';
                });
                chClone.style.position = 'absolute';
                chClone.style.top = '0';
                chClone.style.left = '0';
                chClone.style.width = w + 'px';
                chClone.style.height = h + 'px';
                chClone.style.pointerEvents = 'none';
                inner.appendChild(chClone);
            }
            sheet.appendChild(inner);
            root.appendChild(sheet);
        }
        return root;
    };
    window.abeneInjectPrintPageSize = function () {
        var w = pageW();
        var h = pageH();
        var wmm = window.abenePxToMm(w).toFixed(2);
        var hmm = window.abenePxToMm(h).toFixed(2);
        var st = document.getElementById('abenePrintPageSize');
        if (!st) {
            st = document.createElement('style');
            st.id = 'abenePrintPageSize';
            document.head.appendChild(st);
        }
        st.textContent = '@page { size: ' + wmm + 'mm ' + hmm + 'mm; margin: 0; }';
        return { w: w, h: h, wmm: Number(wmm), hmm: Number(hmm) };
    };

        window.abeneInitRuler = window.initRuler;
        window.abeneUpdateRulerHandles = window.updateRulerHandles;
        window.abeneApplyParagraphIndent = window.applyParagraphIndent;
        window.abeneRenderPageDecorations = window.renderPageDecorations;
        window.abeneChangeMargins = window.changeMargins;
        window.abeneChangeFontSize = window.changeFontSize;
        window.abeneStepFontSize = window.stepFontSize;
        window.abeneApplyStyle = window.applyStyle;
        window.abeneChangeLineSpacing = window.changeLineSpacing;
        window.abenePasteContent = window.pasteContent;
        window.abeneFormatPainter = window.formatPainter;
        window.abeneOpenFindReplace = window.openFindReplace;
        window.abeneAddBorders = window.addBorders;
        window.abeneManageStyles = window.manageStyles;
        window.abeneClearFormatting = window.clearFormatting;
        window.abeneWrapInline = wrapInline;
        var prevI18n = window.abeneAfterI18n;
        window.abeneAfterI18n = function (lang) {
            if (typeof prevI18n === 'function') prevI18n(lang);
            window._abeneChromeSig = '';
            if (typeof window.renderPageDecorations === 'function') window.renderPageDecorations();
        };
        bindPrintLayoutOnce();

        if (!window.toggleRuler || !window.toggleRuler._abeneRulerBoth) {
            var prevToggleRuler = window.toggleRuler;
            function abeneSyncRulerPair() {
                var area = document.getElementById('rulerArea');
                var vert = document.getElementById('verticalRuler');
                var hidden = !area || area.style.display === 'none';
                var skipVert = document.body.classList.contains('abene-web-layout') ||
                    document.body.classList.contains('abene-excel-mode');
                if (vert && !skipVert) vert.style.display = hidden ? 'none' : '';
                try { localStorage.setItem('abeneRulers', hidden ? '0' : '1'); } catch (eR) {}
                return hidden;
            }
            window.toggleRuler = function () {
                if (typeof prevToggleRuler === 'function') prevToggleRuler.apply(this, arguments);
                var hidden = abeneSyncRulerPair();
                if (typeof showToast === 'function') {
                    var off = (typeof t === 'function' && t('rulerOff') !== 'rulerOff') ? t('rulerOff') : 'Réguas ocultas.';
                    var on = (typeof t === 'function' && t('rulerOn') !== 'rulerOn') ? t('rulerOn') : 'Réguas visíveis.';
                    showToast(hidden ? off : on);
                }
            };
            window.toggleRuler._abeneRulerBoth = true;
            try {
                if (localStorage.getItem('abeneRulers') === '0') {
                    var area0 = document.getElementById('rulerArea');
                    if (area0 && area0.style.display !== 'none' && typeof prevToggleRuler === 'function') prevToggleRuler();
                    abeneSyncRulerPair();
                }
            } catch (eInitR) {}
        }

        if (!window.updateNavigation || !window.updateNavigation._abeneNavPt) {
            function navT(key, fb) {
                if (typeof t === 'function') {
                    var v = t(key);
                    if (v && v !== key) return v;
                }
                return fb;
            }
            function fillNavPages() {
                var box = document.getElementById('navPages');
                if (!box) return;
                var totalEl = document.getElementById('totalPages');
                var total = Math.max(1, parseInt(totalEl && totalEl.textContent, 10) || 1);
                if (total > 80) total = 80;
                box.innerHTML = '';
                var i;
                for (i = 1; i <= total; i++) {
                    var row = document.createElement('div');
                    row.className = 'nav-heading-item nav-page-item';
                    row.textContent = navT('statusPage', 'Página') + ' ' + i;
                    row.setAttribute('data-nav-page', String(i));
                    row.onclick = (function (n) {
                        return function () {
                            var inp = document.getElementById('gotoPageInput');
                            if (inp) inp.value = String(n);
                            if (typeof window.gotoPage === 'function') window.gotoPage(n);
                        };
                    })(i);
                    box.appendChild(row);
                }
            }
            var prevUpdateNav = window.updateNavigation;
            window.updateNavigation = function () {
                if (typeof prevUpdateNav === 'function') prevUpdateNav.apply(this, arguments);
                var container = document.getElementById('navHeadings');
                if (container) {
                    var empty = container.querySelector('p');
                    if (empty && /Aucun titre/i.test(empty.textContent || '')) {
                        empty.textContent = navT('navEmpty', 'Nenhum título encontrado. Utilize os estilos Título para criar a navegação.');
                    }
                    Array.prototype.forEach.call(container.querySelectorAll('.nav-heading-item'), function (div) {
                        if (div._abeneNavBound) return;
                        div._abeneNavBound = true;
                        var oldClick = div.onclick;
                        div.addEventListener('click', function () {
                            Array.prototype.forEach.call(container.querySelectorAll('.nav-heading-item'), function (x) {
                                x.classList.remove('nav-current');
                            });
                            div.classList.add('nav-current');
                        });
                        if (typeof oldClick === 'function') {
                            /* clique original (scroll) já está em onclick */
                        }
                    });
                }
                fillNavPages();
            };
            window.updateNavigation._abeneNavPt = true;
            var prevToggleNav = window.toggleNavPanel;
            window.toggleNavPanel = function () {
                if (typeof prevToggleNav === 'function') prevToggleNav.apply(this, arguments);
                var panel = document.getElementById('navPanel');
                var open = !!(panel && panel.classList.contains('visible'));
                var btn = document.querySelector('#tab-view [onclick="toggleNavPanel()"]');
                if (btn) btn.classList.toggle('active', open);
                if (open) {
                    fillNavPages();
                    if (typeof showToast === 'function') showToast(navT('navigation', 'Navegação'));
                }
            };
            var prevSearchNav = window.searchInDocument;
            window.searchInDocument = function (query) {
                if (typeof prevSearchNav === 'function') prevSearchNav.apply(this, arguments);
                var results = document.getElementById('navSearchResults');
                if (!results) return;
                var empty = results.querySelector('p');
                if (empty && /Aucun résultat/i.test(empty.textContent || '')) {
                    empty.textContent = navT('navNoHits', 'Nenhum resultado.');
                }
                var q = String(query || '').trim();
                Array.prototype.forEach.call(results.querySelectorAll('.nav-heading-item'), function (div) {
                    div.onclick = function () {
                        var editor = ed();
                        if (!editor || !q) return;
                        var walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null);
                        var node;
                        var low = q.toLowerCase();
                        while ((node = walker.nextNode())) {
                            if ((node.nodeValue || '').toLowerCase().indexOf(low) >= 0) {
                                var parent = node.parentElement;
                                if (parent && parent.scrollIntoView) parent.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                break;
                            }
                        }
                    };
                });
            };
            var prevGotoNav = window.gotoPage;
            window.gotoPage = function (nArg) {
                var n = Number(nArg);
                if (isFinite(n) && n >= 1) {
                    var inp = document.getElementById('gotoPageInput');
                    if (inp) inp.value = String(Math.floor(n));
                }
                if (typeof prevGotoNav === 'function') return prevGotoNav.apply(this, arguments);
            };
            var prevSwitchNav = window.switchNavTab;
            window.switchNavTab = function (btn, tab) {
                if (typeof prevSwitchNav === 'function') prevSwitchNav.apply(this, arguments);
                if (tab === 'pages') fillNavPages();
                if (tab === 'headings' && typeof window.updateNavigation === 'function') window.updateNavigation();
            };
        }

        window.abeneSyncZoomLayout = function () {
            var box = document.getElementById('pageContainer');
            var editor = ed();
            var chrome = document.getElementById('pageChrome');
            if (editor && chrome) {
                chrome.style.width = (editor.offsetWidth || pageW()) + 'px';
                chrome.style.height = Math.max(editor.offsetHeight || 0, pageH()) + 'px';
            }
            if (!box) return;
            var z = 1;
            try { z = ((window.abene && window.abene.currentZoom) || 100) / 100; } catch (errZ) { z = 1; }
            if (!isFinite(z) || z <= 0) z = 1;
            box.style.transformOrigin = 'top center';
            if (Math.abs(z - 1) < 0.005) {
                box.style.marginBottom = '';
                return;
            }
            var layoutH = box.offsetHeight || 0;
            box.style.marginBottom = Math.round(layoutH * (z - 1)) + 'px';
        };
        if (!window.setZoom || !window.setZoom._abeneLayoutZoom) {
            var prevSetZoomLayout = window.setZoom;
            window.setZoom = function (val) {
                if (typeof prevSetZoomLayout === 'function') prevSetZoomLayout.apply(this, arguments);
                if (typeof window.abeneSyncZoomLayout === 'function') window.abeneSyncZoomLayout();
            };
            window.setZoom._abeneLayoutZoom = true;
        }
        if (window.renderPageDecorations && !window.renderPageDecorations._abeneLayoutZoom) {
            var prevRenderDecoLayout = window.renderPageDecorations;
            window.renderPageDecorations = function () {
                var out = prevRenderDecoLayout.apply(this, arguments);
                if (typeof window.abeneSyncZoomLayout === 'function') window.abeneSyncZoomLayout();
                return out;
            };
            window.renderPageDecorations._abeneLayoutZoom = true;
            window.abeneRenderPageDecorations = window.renderPageDecorations;
        }
        if (typeof window.applyPageGeometry === 'function' && !window.applyPageGeometry._abeneLayoutZoom) {
            var prevApplyGeoLayout = window.applyPageGeometry;
            window.applyPageGeometry = function () {
                var out = prevApplyGeoLayout.apply(this, arguments);
                if (typeof window.abeneSyncZoomLayout === 'function') window.abeneSyncZoomLayout();
                return out;
            };
            window.applyPageGeometry._abeneLayoutZoom = true;
        }
})();
