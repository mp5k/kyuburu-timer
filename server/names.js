// 名前の決まり。使えない言葉の表は公開せず、D1 の words に置く
export const MAX = 12;
const OK = /^[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}a-zA-Z0-9ー々〆・ ._\-!?♪☆★]+$/u;
export const tidy = s => String(s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
// 書き方のちがいをそろえる: 全角と半角・大文字・カタカナ・間にはさんだ記号・同じ字のくり返し。leet は数字を似た英字に読みかえたもの
export function plain(s, leet = false) {
  let t = tidy(s).toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  if (leet) t = t.replace(/[013457!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '!': 'i' }[c]));
  return t.replace(/[^\p{L}\p{N}]|ー/gu, '').replace(/(.)\1+/gu, '$1');
}
// 使えるなら整えた名前、だめなら null。理由は返さない
export function check(raw, words) {
  const name = tidy(raw);
  if (!name || [...name].length > MAX || !OK.test(name) || !/[\p{L}\p{N}]/u.test(name)) return null;
  if (/https?|www|\.(com|net|org|jp|io|me|co|gg|tv|xyz|app|dev|link|info)\b/i.test(name) || (name.match(/\d/g) || []).length >= 7) return null;
  const forms = [plain(name), plain(name, true)], parts = [false, true].flatMap(l => name.split(/[ ._\-・]+/).map(p => plain(p, l)));
  for (const w of words) {
    const exact = w[0] === '=', k = plain(exact ? w.slice(1) : w); if (!k) continue;
    if (exact ? forms.includes(k) || parts.includes(k) : forms.some(f => f.includes(k))) return null;
  }
  return name;
}
const A = { ja: ['はやい', 'ねむい', 'まるい', 'つよい', 'しずかな', 'げんきな', 'のんびり', 'きらきら', 'ふわふわ', 'あおい', 'きいろい', 'わらう', 'おどる', 'とぶ', 'まわる', 'ひかる'], en: ['Swift', 'Sleepy', 'Round', 'Brave', 'Quiet', 'Happy', 'Lazy', 'Shiny', 'Fluffy', 'Blue', 'Golden', 'Lucky', 'Dancing', 'Flying', 'Spinny', 'Bright'] };
const B = { ja: ['うさぎ', 'くま', 'ねこ', 'いぬ', 'きつね', 'たぬき', 'りす', 'かめ', 'ふくろう', 'ぺんぎん', 'くじら', 'ひつじ', 'こあら', 'ぱんだ', 'かわうそ', 'はりねずみ'], en: ['Bunny', 'Bear', 'Cat', 'Dog', 'Fox', 'Otter', 'Mole', 'Owl', 'Whale', 'Sheep', 'Koala', 'Panda', 'Duck', 'Deer', 'Seal', 'Yak'] };
export function autoName(lang) { const l = lang === 'en' ? 'en' : 'ja', n = crypto.getRandomValues(new Uint8Array(3)); return `${A[l][n[0] % 16]}${l === 'en' ? ' ' : ''}${B[l][n[1] % 16]}${l === 'en' ? ' ' : ''}${n[2] % 90 + 10}`.slice(0, 16); }
