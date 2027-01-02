// Grudge 24/7: our Kick channel when it is on air. Otherwise one hour of our own videos,
// then one hour of People Are Awesome, swapping on the clock. Buttons override the schedule.
(() => {
    const STATUS = 'https://stream.grudge-studio.com/api/public';
    const SLUG = 'molochdadev';
    // Our gaming videos from youtube.com/@jonbemmons
    const YT = ['qAMxahU_ncQ', '_yCWVhzBT-0', '8S4IJ9v3MEs', '7QHZM0nRCFc', 'R8MvVNonTPA', 'G_JSTMrMpW4', 'I8yNWvZzRhU', 'I8lRpuiu9Dg'];
    // Long highlights from twitch.tv/gamewithall
    const TWITCH = ['2122888291', '2111295299', '2110949426'];
    const AWESOME = 'UUIJ0lLcABPdYGp7pRMGccAQ'; // People Are Awesome uploads

    const css = `
    #live247{position:relative;display:grid;grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);border-radius:18px;overflow:hidden;
      border:1px solid rgba(255,214,102,.45);box-shadow:0 12px 48px #000a;
      background:linear-gradient(#100d0eb0,#100d0ed9),url('https://games.grudge-studio.com/grudge-warlords-t.jpg') center/cover}
    #live247 .screen{position:relative;aspect-ratio:16/9;background:#000;margin:10px;border-radius:12px;overflow:hidden}
    #live247 iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
    #live247 .side{display:flex;flex-direction:column;gap:12px;padding:22px 20px;color:#fff;justify-content:center;min-width:0}
    #live247 .badge{align-self:flex-start;font:700 .7rem var(--font-mono);letter-spacing:.12em;padding:5px 12px;border-radius:99px;background:rgba(0,0,0,.45)}
    #live247 .badge.on{background:#e11d48;box-shadow:0 0 18px #e11d48}
    #live247 h2{font:700 1.6rem var(--font-brand);margin:0;overflow-wrap:anywhere;text-shadow:0 2px 14px rgba(0,0,0,.5)}
    #live247 p{margin:0;opacity:.9;font-size:.9rem}
    #live247 .viewers{font:700 1.1rem var(--font-mono);color:#7dffb3}
    #live247 .row{display:flex;flex-wrap:wrap;gap:8px}
    @media (max-width:900px){#live247{grid-template-columns:1fr}}`;

    const html = `
    <div class="screen" data-el="screen"></div>
    <div class="side">
      <span class="badge" data-el="badge">TUNING…</span>
      <h2 data-el="title">Grudge 24/7</h2>
      <p data-el="sub"></p>
      <div class="viewers" data-el="viewers" hidden></div>
      <div class="row">
        <button type="button" class="btn btn-outline" data-pick="auto">Auto</button>
        <button type="button" class="btn btn-outline" data-pick="mine">My videos</button>
        <button type="button" class="btn btn-outline" data-pick="awesome">People Are Awesome</button>
        <button type="button" class="btn btn-outline" data-pick="kick">Kick</button>
        <a class="btn btn-outline" href="/creators">Creators</a>
        <button type="button" class="btn btn-outline" onclick="window.GrudgeFriends && GrudgeFriends.open('chat')">Chat</button>
      </div>
    </div>`;

    let el = {}, playing = null, pick = 'auto';

    function stop() {
        el.screen.innerHTML = '';
        playing = null;
    }

    function show(key, src) {
        if (playing === key) return;
        stop();
        playing = key;
        const frame = document.createElement('iframe');
        frame.src = src;
        frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.title = 'Grudge 24/7';
        el.screen.appendChild(frame);
    }

    function label(title, sub) {
        el.title.textContent = title;
        el.sub.textContent = sub;
    }

    function play(what) {
        const hour = Math.floor(Date.now() / 3600000);
        if (what === 'awesome') {
            label('People Are Awesome', 'One hour, then back to our videos.');
            show('awesome', `https://www.youtube.com/embed/videoseries?list=${AWESOME}&autoplay=1&mute=1&loop=1`);
            return;
        }
        label('Grudge videos', 'Our own replays, then People Are Awesome.');
        if (Math.floor(hour / 2) % 2) {
            const id = TWITCH[Math.floor(hour / 4) % TWITCH.length];
            show('tw' + id, `https://player.twitch.tv/?video=${id}&parent=${location.hostname}&muted=true&autoplay=true`);
        } else {
            const i = Math.floor(hour / 4) % YT.length;
            const list = YT.slice(i).concat(YT.slice(0, i));
            show('yt' + list[0], `https://www.youtube.com/embed/${list[0]}?autoplay=1&mute=1&loop=1&playlist=${list.slice(1).concat(list[0]).join(',')}`);
        }
    }

    const visible = () => document.body.classList.contains('mode-flix') && !document.hidden &&
        !document.getElementById('watch-modal').classList.contains('open');

    async function refresh() {
        if (!visible()) { if (playing) stop(); return; }
        let s = null;
        try { s = await (await fetch(STATUS)).json(); } catch {}
        if (!visible()) return;
        const live = !!(s && s.live);
        el.viewers.hidden = !live;
        if (live) el.viewers.textContent = `${Number(s.viewers || 0).toLocaleString()} watching`;
        const what = pick !== 'auto' ? pick : live ? 'kick' : Math.floor(Date.now() / 3600000) % 2 ? 'awesome' : 'mine';
        el.badge.textContent = live && what === 'kick' ? '● LIVE' : pick === 'auto' ? '24/7 AUTO' : 'YOUR PICK';
        el.badge.classList.toggle('on', live && what === 'kick');
        if (what === 'kick') {
            label((live && s.title) || 'Grudge on Kick', live ? s.category || 'Streaming now' : 'Our Kick channel is off air.');
            show('kick', `https://player.kick.com/${SLUG}?muted=true&autoplay=true`);
        } else {
            play(what);
        }
    }

    window.addEventListener('DOMContentLoaded', () => {
        const host = document.getElementById('premium-hero');
        if (!host) return;
        document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
        const section = Object.assign(document.createElement('section'), { id: 'live247', innerHTML: html });
        section.setAttribute('aria-label', 'Grudge 24/7');
        host.before(section);
        section.querySelectorAll('[data-el]').forEach(n => (el[n.dataset.el] = n));
        section.querySelectorAll('[data-pick]').forEach(b => (b.onclick = () => { pick = b.dataset.pick; refresh(); }));

        const watch = new MutationObserver(() => {
            if (!visible()) { if (playing) stop(); }
            else if (!playing) refresh();
        });
        watch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        watch.observe(document.getElementById('watch-modal'), { attributes: true, attributeFilter: ['class'] });
        document.addEventListener('visibilitychange', refresh);
        setTimeout(refresh, 300); // after the page has chosen Flix or Live TV
        setInterval(refresh, 30000);
    });
})();
