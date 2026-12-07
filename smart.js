/* Masr Diari smart search: runs a small multilingual embedding model in the visitor's browser (Transformers.js). Free, no server. Opt-in. */
(function () {
  const S = { state: 'off', pipe: null, emb: new Map(), last: { q: '', ids: [] }, THRESH: 0.80 };
  S.ready = () => S.state === 'ready';
  S.load = async function (onp) {
    if (S.state === 'ready') return true;
    if (S.state === 'loading') return false;
    S.state = 'loading';
    try {
      const T = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm');
      T.env.allowLocalModels = false;
      S.pipe = await T.pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8', progress_callback: onp || null });
      S.state = 'ready';
      return true;
    } catch (e) { S.state = 'error'; S.err = e; return false; }
  };
  const txt = a => [a.title, a.detail, a.city, a.to_city].filter(Boolean).join('. ').slice(0, 600);
  async function embed(list, prefix) {
    const out = await S.pipe(list.map(t => prefix + t), { pooling: 'mean', normalize: true });
    return out.tolist();
  }
  S.search = async function (q, ads) {
    if (!S.ready() || !q) return [];
    const need = ads.filter(a => !S.emb.has(a.id));
    if (need.length) { const v = await embed(need.map(txt), 'passage: '); need.forEach((a, i) => S.emb.set(a.id, v[i])); }
    const qv = (await embed([q], 'query: '))[0];
    const scored = ads.map(a => { const v = S.emb.get(a.id); let s = 0; for (let i = 0; i < qv.length; i++) s += qv[i] * v[i]; return { id: a.id, s }; }).sort((x, y) => y.s - x.s);
    S.scores = scored;
    const top = scored[0].s, mean = scored.reduce((t, x) => t + x.s, 0) / scored.length, sd = Math.sqrt(scored.reduce((t, x) => t + (x.s - mean) ** 2, 0) / scored.length) || 1;
    S.last = { q, ids: scored.filter(x => x.s >= top - 0.04 && (x.s - mean) / sd >= 0.9).slice(0, 10).map(x => x.id) };
    return S.last.ids;
  };
  window.SMART = S;
})();
