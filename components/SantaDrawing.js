"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The reveal page. Anyone can open it on any phone; each person picks their own name and
// enters their secret PIN, so passing a phone around never shows someone else's match.
const MINE = "ss2026-mine";
const deviceToken = (id) => {
  try {
    const list = JSON.parse(localStorage.getItem(MINE));
    const arr = Array.isArray(list) ? list : list ? [list] : [];
    return arr.find((m) => m.id === id)?.token;
  } catch { return undefined; }
};

export default function SantaDrawing() {
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [who, setWho] = useState("");
  const [pin, setPin] = useState("");
  const [resetting, setResetting] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [newPin2, setNewPin2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { name, match }
  const pinRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/ss", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setInfo(await res.json());
      setLoadError("");
    } catch {
      setLoadError("Couldn't load Dirty Santa. Check your connection and refresh.");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  async function show(e, pinOverride) {
    e?.preventDefault();
    if (!who || busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/ss", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "reveal", id: who, pin: pinOverride ?? pin, token: deviceToken(who) }),
      });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) { setError(data.error || "Something went wrong. Try again."); setPin(""); pinRef.current?.focus(); return; }
      setResult(data);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  // Set a new PIN from the phone this person signed up on, then show their match right away.
  async function saveNewPin(e) {
    e.preventDefault();
    if (busy) return;
    if (newPin !== newPin2) { setError("Those two PINs don't match. Try again."); return; }
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/ss", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "resetPin", id: who, token: deviceToken(who), pin: newPin }),
      });
      const data = await res.json().catch(() => ({ error: "Something went wrong. Try again." }));
      if (!res.ok) { setError(data.error || "Something went wrong. Try again."); return; }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again."); return;
    } finally {
      setBusy(false);
    }
    const fresh = newPin;
    setResetting(false); setNewPin(""); setNewPin2(""); setPin(fresh);
    await show(null, fresh);
  }

  const pickName = (id) => { setWho(id); setPin(""); setError(""); setResetting(false); setNewPin(""); setNewPin2(""); };

  function done() {
    setResult(null); setWho(""); setPin(""); setError(""); setResetting(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const drawn = info?.drawn;
  const names = [...(info?.people || [])].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="theme-xmas santa">
      <header className="hero">
        <Snow />
        <div className="hero-inner">
          <p className="eyebrow">Our family gag gift exchange</p>
          <h1>Dirty Santa <span>Drawing</span></h1>
          <p className="when">
            {!info ? "" : drawn ? "Names have been drawn! Tap your name and enter your PIN." : "Names haven't been drawn yet. Check back after Thanksgiving dinner."}
          </p>
          <p className="gag-banner">🤡 Gag gifts only!</p>
          {info?.budget && <p className="where">Gift budget: <strong>{info.budget}</strong></p>}
        </div>
      </header>

      {loadError && <p className="banner error">{loadError}</p>}

      <section className="santa-main">
        {!info && !loadError ? (
          <p className="muted">Loading…</p>
        ) : result ? (
          <div className="card reveal">
            <p className="eyebrow">{result.name}, you're Dirty Santa for</p>
            <h2 className="reveal-name">{result.match.name}</h2>
            {info?.budget && <p className="muted">Budget: {info.budget}</p>}
            <Detail label="Gag gift hints" text={result.match.wishlist} empty="No hints. Get creative (and ask around quietly)!" />
            {result.match.sizes && <Detail label="Sizes" text={result.match.sizes} />}
            {result.match.avoid && <Detail label="Off limits" text={result.match.avoid} />}
            <p className="small muted">🤡 Remember: gag gifts only! Keep it secret, and screenshot this if you want to remember the hints.</p>
            <button type="button" className="btn wide" onClick={done}>Done, hide this</button>
          </div>
        ) : (
          <div className="card">
            <h2>{drawn ? "Tap your name" : "Who's in"}</h2>
            <p className="muted small">
              {drawn
                ? "Then enter your secret PIN to see who you got. Passing the phone around? Tap \"Done\" before handing it on."
                : "Names haven't been drawn yet. After Thanksgiving dinner, tap your name here and enter your PIN to see who you got."}
            </p>
            {drawn && <p className="pin-help">🔑 Forgot your PIN? Tap your name. On the phone you signed up with, you can set a new one. Otherwise ask Mel to reset it.</p>}
            {names.length === 0 ? (
              <p className="muted">Nobody has signed up yet.</p>
            ) : (
              <ul className="draw-names">
                {names.map((p) => (
                  <li key={p.id}>
                    {who === p.id && drawn ? (
                      resetting ? (
                        <form className="pin-panel" onSubmit={saveNewPin} noValidate>
                          <div className="pin-head">
                            <strong>{p.name}: new PIN</strong>
                            <button type="button" className="link" onClick={() => { setResetting(false); setError(""); }}>Back</button>
                          </div>
                          <label htmlFor="newpin">New 4-number PIN</label>
                          <input id="newpin" type="password" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" className="pin-input" placeholder="••••"
                            value={newPin} onChange={(e) => { setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }} />
                          <label htmlFor="newpin2">Type it again</label>
                          <input id="newpin2" type="password" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" className="pin-input" placeholder="••••"
                            value={newPin2} onChange={(e) => { setNewPin2(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }} />
                          {error && <p className="banner error" role="alert">{error}</p>}
                          <button className="btn" type="submit" disabled={busy || newPin.length !== 4 || newPin2.length !== 4}>{busy ? "Saving…" : "Save PIN & show my match"}</button>
                        </form>
                      ) : (
                      <form className="pin-panel" onSubmit={show} noValidate>
                        <div className="pin-head">
                          <strong>{p.name}</strong>
                          <button type="button" className="link" onClick={() => pickName("")}>Not me</button>
                        </div>
                        <label htmlFor="pin">Enter your secret PIN</label>
                        <div className="row">
                          <input id="pin" ref={pinRef} type="password" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off"
                            className="pin-input" placeholder="••••" value={pin}
                            onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }} />
                          <button className="btn" type="submit" disabled={busy || pin.length !== 4}>{busy ? "Checking…" : "Show my match"}</button>
                        </div>
                        {error && <p className="banner error" role="alert">{error}</p>}
                        {deviceToken(p.id) ? (
                          <button type="button" className="link" onClick={() => { setResetting(true); setError(""); setTimeout(() => document.getElementById("newpin")?.focus(), 50); }}>Forgot your PIN? Set a new one</button>
                        ) : (
                          <p className="small muted">Forgot your PIN? You can set a new one on the phone you signed up with, or ask Mel to reset it.</p>
                        )}
                      </form>
                      )
                    ) : (
                      <button type="button" className="name-btn" disabled={!drawn}
                        onClick={() => { pickName(p.id); setTimeout(() => pinRef.current?.focus(), 50); }}>
                        <span>{p.name}</span>
                        {drawn && <span className="name-go" aria-hidden="true">›</span>}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!drawn && info?.open && <a className="btn" href="/xmas-ss">Not signed up? Join Dirty Santa</a>}
          </div>
        )}
      </section>

      <footer className="foot">
        Ho ho ho · Merry Christmas
        <a className="host-link" href="/host-xmas">Host login</a>
      </footer>
    </main>
  );
}

function Detail({ label, text, empty }) {
  return (
    <div className="detail">
      <span className="detail-label">{label}</span>
      <p className={text ? "detail-text" : "detail-text muted"}>{text || empty}</p>
    </div>
  );
}

function Snow() {
  const flakes = [[6, 20, 30], [15, 70, 18], [27, 35, 14], [40, 85, 20], [60, 15, 16], [72, 60, 26], [84, 28, 22], [93, 75, 16], [52, 50, 12], [33, 10, 10]];
  return (
    <svg className="leaves" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {flakes.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x * 12} ${y * 4.2}) scale(${s / 20})`} stroke="#F6EFE4" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" fill="none">
          {[0, 60, 120].map((r) => (
            <g key={r} transform={`rotate(${r})`}>
              <path d="M0,-20 L0,20" />
              <path d="M0,-13 L-5,-18 M0,-13 L5,-18 M0,13 L-5,18 M0,13 L5,18" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
