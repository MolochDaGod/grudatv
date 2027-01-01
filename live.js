// Grudge 24/7: our Kick channel when it is on air, otherwise an auto-picked live TV channel (muted).
(() => {
    const STATUS = 'https://stream.grudge-studio.com/api/public';
    const SLUG = 'molochdadev';
    const FALLBACK_LIST = 'https://iptv-org.github.io/iptv/categories/entertainment.m3u';
    const LAST = 'grudatv_autotv';

    const css = `
    #live247{position:relative;display:grid;grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);border-radius:18px;overflow:hidden;
      border:1px solid rgba(255,214,102,.45);background:linear-gradient(120deg,#3b0a6b,#0b2a6f 35%,#0a6f6a 65%,#8a2a0a);
      background-size:300% 300%;animation:g247 14s ease infinite;box-shadow:0 12px 48px rgba(124,58,237,.35)}
    @keyframes g247{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
    @media (prefers-reduced-motion:reduce){#live247{animation:none}}
    #live247 .screen{position:relative;aspect-ratio:16/9;background:#000;margin:10px;border-radius:12px;overflow:hidden}
    #live247 video,#live247 iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
    #live247 .side{display:flex;flex-direction:column;gap:12px;padding:22px 20px;color:#fff;justify-content:center;min-width:0}
    #live247 .badge{align-self:flex-start;font:700 .7rem var(--font-mono);letter-spacing:.12em;padding:5px 12px;border-radius:99px;background:rgba(0,0,0,.45)}
    #live247 .badge.on{background:#e11d48;box-shadow:0 0 18px #e11d48}
    #live247 h2{font:700 1.6rem var(--font-brand);margin:0;overflow-wrap:anywhere;text-shadow:0 2px 14px rgba(0,0,0,.5)}
    #live247 p{margin:0;opacity:.9;font-size:.9rem}
    #live247 .viewers{font:700 1.1rem var(--font-mono);color:#7dffb3}
    #live247 ul{margin:0;padding-left:18px;font-size:.85rem;opacity:.9}
    #live247 .row{display:flex;flex-wrap:wrap;gap:8px}
    @media (max-width:900px){#live247{grid-template-columns:1fr}}`;

    const html = `
    <div class="screen" data-el="screen"></div>
    <div class="side">
      <span class="badge" data-el="badge">TUNING…</span>
      <h2 data-el="title">Grudge 24/7</h2>
      <p data-el="sub"></p>
      <div class="viewers" data-el="viewers" hidden></div>
      <ul data-el="next" hidden></ul>
      <div class="row">
        <button type="button" class="btn btn-gold" data-el="sound">Sound on</button>
        <button type="button" class="btn btn-outline" data-el="skip">Next channel</button>
        <a class="btn btn-outline" href="https://kick.com/${SLUG}" target="_blank" rel="noopener">Our Kick</a>
      </div>
    </div>`;

    let el = {}, mode = null, hlsTv = null, video = null, queue = null, current = null, attempt = 0, timer = null;

    function stop() {
        clearTimeout(timer);
        attempt++;
        if (hlsTv) { hlsTv.destroy(); hlsTv = null; }
        if (video) { video.pause(); video.removeAttribute('src'); video = null; }
        el.screen.innerHTML = '';
        mode = null;
    }

    async function channels() {
        const text = await (await fetch(FALLBACK_LIST)).text();
        const lines = text.split(/\r?\n/), list = [];
        for (let i = 0; i < lines.length; i++) {
            if (!lines[i].startsWith('#EXTINF')) continue;
            const name = lines[i].slice(lines[i].lastIndexOf(',') + 1).trim();
            let j = i + 1;
            while (lines[j] && lines[j].startsWith('#')) j++;
            const url = (lines[j] || '').trim();
            if (/^https:.*\.m3u8/i.test(url) && !/geo-blocked|not 24\/7/i.test(name)) list.push({ name, url });
        }
        for (let i = list.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [list[i], list[k]] = [list[k], list[i]];
        }
        let last = null;
        try { last = JSON.parse(localStorage.getItem(LAST)); } catch {}
        if (last && last.url) list.unshift(last);
        return list;
    }

    async function tune(tries = 0) {
        stop();
        mode = 'tv';
        const mine = attempt;
        el.skip.hidden = el.sound.hidden = false;
        el.sound.textContent = 'Sound on';
        el.badge.textContent = 'AUTO TV';
        el.badge.classList.remove('on');
        el.sub.textContent = 'Our channel is not on air. Finding a live channel…';
        try { if (!queue || !queue.length) queue = await channels(); } catch { queue = []; }
        if (mine !== attempt) return;
        current = queue.shift();
        if (!current || tries >= 15) {
            el.title.textContent = 'No channel answered';
            el.sub.textContent = 'Press Next channel, or open the Live TV tab.';
            return;
        }
        el.title.textContent = current.name;
        video = document.createElement('video');
        video.muted = true; video.autoplay = true; video.playsInline = true; video.controls = true;
        el.screen.appendChild(video);
        const fail = () => { if (mine === attempt) tune(tries + 1); };
        timer = setTimeout(fail, 8000);
        video.onplaying = () => {
            if (mine !== attempt) return;
            clearTimeout(timer);
            el.sub.textContent = 'Live TV, picked automatically while our channel is off air.';
            try { localStorage.setItem(LAST, JSON.stringify(current)); } catch {}
        };
        if (window.Hls && Hls.isSupported()) {
            hlsTv = new Hls({ enableWorker: true });
            hlsTv.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); });
            hlsTv.on(Hls.Events.MANIFEST_PARSED, () => video && video.play().catch(() => {}));
            hlsTv.loadSource(current.url);
            hlsTv.attachMedia(video);
        } else {
            video.onerror = fail;
            video.src = current.url;
        }
    }

    function kick(slug) {
        if (mode === 'kick') return;
        stop();
        mode = 'kick';
        el.skip.hidden = el.sound.hidden = true; // the Kick player has its own controls
        const frame = document.createElement('iframe');
        frame.src = `https://player.kick.com/${encodeURIComponent(slug)}?muted=true&autoplay=true`;
        frame.allow = 'autoplay; fullscreen; picture-in-picture';
        frame.allowFullscreen = true;
        frame.title = 'Grudge 24/7 on Kick';
        el.screen.appendChild(frame);
    }

    const visible = () => document.body.classList.contains('mode-flix') && !document.hidden &&
        !document.getElementById('watch-modal').classList.contains('open');

    async function refresh() {
        if (!visible()) { if (mode) stop(); return; }
        let s = null;
        try { s = await (await fetch(STATUS)).json(); } catch {}
        if (!visible()) return;
        const next = (s && s.next) || [];
        el.next.hidden = !next.length;
        el.next.replaceChildren(...next.slice(0, 4).map(n => Object.assign(document.createElement('li'), { textContent: n })));
        el.viewers.hidden = !(s && s.live);
        if (s && s.live) {
            el.badge.textContent = '● LIVE';
            el.badge.classList.add('on');
            el.title.textContent = s.title || 'Grudge 24/7';
            el.sub.textContent = s.category || 'Streaming now';
            el.viewers.textContent = `${Number(s.viewers || 0).toLocaleString()} watching`;
            kick(s.channel || SLUG);
        } else if (mode !== 'tv') {
            tune();
        }
    }

    window.addEventListener('DOMContentLoaded', () => {
        const host = document.getElementById('premium-hero');
        if (!host) return;
        document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
        const section = Object.assign(document.createElement('section'), { id: 'live247', innerHTML: html });
        section.setAttribute('aria-label', 'Grudge 24/7 live');
        host.before(section);
        section.querySelectorAll('[data-el]').forEach(n => (el[n.dataset.el] = n));
        el.sound.onclick = () => { if (video) { video.muted = !video.muted; el.sound.textContent = video.muted ? 'Sound on' : 'Mute'; video.play().catch(() => {}); } };
        el.skip.onclick = () => tune();

        const watch = new MutationObserver(() => {
            if (!visible()) { if (mode) stop(); }
            else if (!mode) refresh();
        });
        watch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        watch.observe(document.getElementById('watch-modal'), { attributes: true, attributeFilter: ['class'] });
        document.addEventListener('visibilitychange', refresh);
        setTimeout(refresh, 300); // after the page has chosen Flix or Live TV
        setInterval(refresh, 30000);
    });
})();
