const $ = (s) => document.querySelector(s), out = (x) => { $('#o').textContent = typeof x === 'string' ? x : JSON.stringify(x, null, 2); };
const call = async (m, u, b) => { const r = await fetch(u, { method: m, headers: { 'x-api-key': $('#k').value, 'content-type': 'application/json' }, body: b }); let j; try { j = await r.json(); } catch { j = {}; } out({ status: r.status, ...j }); };
const base = () => '/admin/v1/cities/' + encodeURIComponent($('#c').value);
$('#lv').onclick = () => call('GET', base() + '/versions'); $('#df').onclick = () => call('GET', base() + '/diff?version=' + +$('#v').value);
$('#rb').onclick = () => { if (confirm('بازگشت به نسخه ' + $('#v').value + '؟')) call('POST', base() + '/rollback?version=' + +$('#v').value); };
$('#f').onchange = async (e) => { $('#t').value = await e.target.files[0].text(); };
$('#pu').onclick = () => { try { JSON.parse($('#t').value); } catch { return out('JSON نامعتبر است'); } call('PUT', base(), $('#t').value); };
