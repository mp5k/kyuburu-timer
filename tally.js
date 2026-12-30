// 使われ方の集計: どの種目を何本計ったかなどの数だけを、名前も端末の番号も付けずに送る。タイムやスクランブルは入れない。
// 1 本ごとに端末に書いておき、画面を離れるとき (1 回だけ計ってすぐ閉じたときも) にまとめて送る。送れなかった分は、次に開いたときに送る。
// 鍵: t:種目 = 計測した本数、p:種目 = 練習した回数、smart = スマートキューブで計った本数、u と u:種目 = その日に使った人 (端末ごとに 1 日 1 回だけ足す)
(() => {
  'use strict';
  const KEY = 'kyuburu-tally-v1', KEEP = 14; let S = null;
  const today = () => Math.floor((Date.now() + 9 * 3600000) / 86400000), on = () => !!S && !S.noTally && !(navigator.webdriver && !window.__tally);
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.q && o.seen) return o; } catch (e) {} return { q: {}, seen: {} }; };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  function hit(...keys) {
    if (!on()) return; const o = read(), d = today(), c = o.q[d] || (o.q[d] = {}), add = k => { c[k] = (c[k] || 0) + 1; };
    if (o.seen.day !== d) o.seen = { day: d, k: [] };
    const first = k => { if (!o.seen.k.includes(k)) { o.seen.k.push(k); add(k); } };
    first('u'); for (const k of keys) { add(k); if (k.startsWith('t:')) first('u:' + k.slice(2)); }
    for (const k of Object.keys(o.q)) if (+k <= d - KEEP) delete o.q[k];
    write(o);
  }
  // 1 日分ずつ送る。渡せた分だけ端末から消す
  function send() {
    if (!on() || !navigator.sendBeacon || navigator.onLine === false) return; const o = read(), days = Object.keys(o.q); if (!days.length) return;
    for (const d of days) if (navigator.sendBeacon('api/tally', JSON.stringify({ day: +d, c: o.q[d] }))) delete o.q[d];
    write(o);
  }
  window.Tally = {
    init(s) { S = s; send(); document.addEventListener('visibilitychange', () => { if (document.hidden) send(); }); addEventListener('pagehide', send); },
    hit, off() { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();
