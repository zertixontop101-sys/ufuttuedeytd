"use strict";
const { useState, useRef, useEffect, useCallback, useMemo } = React;
// ── DATA ──────────────────────────────────────────────────────────────────────
const FLEET = []
const MY_RENTALS = []
const REVIEWS = [
    { id: 1, carId: 1, author: "D. Kim", stars: 5, date: "2026-05-01", text: "Absolutely insane car. Turned heads everywhere. Pickup was smooth, porter was professional." },
    { id: 2, carId: 1, author: "M. Hassan", stars: 5, date: "2026-04-18", text: "Best rental experience I've ever had. The Urus is a beast. Will definitely book again." },
    { id: 3, carId: 5, author: "L. Fontaine", stars: 5, date: "2026-05-10", text: "Nothing else compares. The Cullinan is on another level entirely. Pure magic." },
    { id: 4, carId: 5, author: "T. Williams", stars: 5, date: "2026-05-05", text: "Worth every penny. The starlight headliner alone made it worth it." },
    { id: 5, carId: 2, author: "R. Santos", stars: 5, date: "2026-04-22", text: "X6M is a monster. Fast delivery, perfect condition, no issues at all." },
    { id: 6, carId: 3, author: "A. Chen", stars: 5, date: "2026-04-28", text: "The S580 is pure elegance. Smooth, quiet, and impossibly comfortable." },
];
// ── PERSISTENCE LAYER ─────────────────────────────────────────────────────────
const STORE = {
    get: (k, d) => { try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : d;
    }
    catch (e) {
        return d;
    } },
    set: (k, v) => { try {
        localStorage.setItem(k, JSON.stringify(v));
    }
    catch (e) { } },
};
function usePersisted(key, init) {
    const [s, setS] = useState(() => STORE.get(key, typeof init === 'function' ? init() : init));
    const set = useCallback(fn => setS(prev => {
        const next = typeof fn === 'function' ? fn(prev) : fn;
        STORE.set(key, next);
        try {
            const bc = new BroadcastChannel('fc_sync');
            bc.postMessage({ key, next });
            bc.close();
        }
        catch (ex) { }
        return next;
    }), [key]);
    useEffect(() => {
        try {
            const bc = new BroadcastChannel('fc_sync');
            bc.onmessage = e => { if (e.data && e.data.key === key)
                setS(e.data.next); };
            return () => bc.close();
        }
        catch (ex) { }
    }, [key]);
    return [s, set];
}
const FC = {
    patchCar: (id, patch) => { const cars = STORE.get('fc_cars', []); const next = cars.map(c => c.id === id ? Object.assign(Object.assign({}, c), patch) : c); STORE.set('fc_cars', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_cars', next });
        bc.close();
    }
    catch (ex) { } },
    pushHistory: (entry) => { const h = STORE.get('fc_history', []); const next = [entry, ...h.slice(0, 199)]; STORE.set('fc_history', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_history', next });
        bc.close();
    }
    catch (ex) { } },
    updateHistory: (id, patch) => { const h = STORE.get('fc_history', []); const next = h.map(r => r.id === id ? Object.assign(Object.assign({}, r), patch) : r); STORE.set('fc_history', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_history', next });
        bc.close();
    }
    catch (ex) { } },
    pushJob: (job) => { const j = STORE.get('fc_jobs', []); const next = [...j, job]; STORE.set('fc_jobs', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_jobs', next });
        bc.close();
    }
    catch (ex) { } },
    patchJob: (id, patch) => { const j = STORE.get('fc_jobs', []); const next = j.map(x => x.id === id ? Object.assign(Object.assign({}, x), patch) : x); STORE.set('fc_jobs', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_jobs', next });
        bc.close();
    }
    catch (ex) { } },
};
const CSS = `*{box-sizing:border-box}body{margin:0}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#e0e0e0;border-radius:3px}.card-w{background:#fff;border:1px solid #efefef;border-radius:16px;overflow:hidden}.ch{transition:transform .2s,box-shadow .2s}.ch:hover{transform:translateY(-3px);box-shadow:0 12px 40px rgba(0,0,0,.1)}`;
const TODAY = "2026-05-20";
function money(n) { return "$" + (+n).toLocaleString(); }
function dl(dt) { if (!dt)
    return null; return Math.round((new Date(dt.split("T")[0]) - new Date(TODAY)) / 86400000); }
function uc(d) { if (d === null)
    return "#888"; if (d < 0)
    return "#e05c5c"; if (d === 0)
    return "#f5a623"; if (d <= 2)
    return "#ffd166"; return "#22c55e"; }
function Stars({ n, size }) { return React.createElement("span", { style: { color: "#f5a623", fontSize: size || 13 } }, Array.from({ length: 5 }).map((_, i) => React.createElement("span", { key: i }, i < n ? "★" : "☆"))); }
function CarSVG({ color, size }) { const s = size || 72; return (React.createElement("svg", { viewBox: "0 0 80 40", width: s, height: s * .5 },
    React.createElement("rect", { x: "8", y: "18", width: "64", height: "16", rx: "4", fill: color }),
    React.createElement("path", { d: "M18 18L26 8L54 8L62 18", fill: color }),
    React.createElement("rect", { x: "28", y: "10", width: "10", height: "8", rx: "2", fill: "rgba(180,220,255,.5)" }),
    React.createElement("rect", { x: "42", y: "10", width: "10", height: "8", rx: "2", fill: "rgba(180,220,255,.5)" }),
    React.createElement("circle", { cx: "22", cy: "34", r: "5", fill: "#1a1a1a" }),
    React.createElement("circle", { cx: "22", cy: "34", r: "2.5", fill: "#444" }),
    React.createElement("circle", { cx: "58", cy: "34", r: "5", fill: "#1a1a1a" }),
    React.createElement("circle", { cx: "58", cy: "34", r: "2.5", fill: "#444" }),
    React.createElement("rect", { x: "8", y: "22", width: "6", height: "4", rx: "1", fill: "rgba(255,240,100,.8)" }),
    React.createElement("rect", { x: "66", y: "22", width: "6", height: "4", rx: "1", fill: "rgba(255,80,80,.6)" }))); }
// ── LISTING PAGE ──────────────────────────────────────────────────────────────
function ListingPage({ car, myRentals, onBack, onBook }) {
    const [start, setStart] = useState("");
    const [end, setEnd] = useState("");
    const [tab, setTab] = useState("overview");
    const [photoIdx, setPhotoIdx] = useState(0);
    const photos = (car.photos && car.photos.length > 0) ? car.photos : [];
    const currentPhoto = photos[photoIdx] || null;
    // Reset to first photo when car changes
    useEffect(function() { setPhotoIdx(0); }, [car.id]);
    const days = (start && end) ? Math.max(0, Math.round((new Date(end) - new Date(start)) / 86400000)) : 0;
    const fee = Math.round(car.pubRate * days * .12);
    const ph = car.photos && car.photos[0];
    const carReviews = REVIEWS.filter(r => r.carId === car.id);
    const activeRental = myRentals.find(r => r.carId === car.id && r.status === "active");
    const d = dl(car.returnDT);
    const isAvail = car.status === "available";
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#fff", color: "#111", fontFamily: "inherit" } },
        React.createElement("div", { style: { height: 52, borderBottom: "1px solid #efefef", display: "flex", alignItems: "center", padding: "0 20px", position: "sticky", top: 0, background: "rgba(255,255,255,.95)", backdropFilter: "blur(8px)", zIndex: 50, gap: 12 } },
            React.createElement("button", { onClick: onBack, style: { background: "none", border: "1px solid #e0e0e0", borderRadius: 8, color: "#333", fontSize: 12, fontWeight: 600, padding: "6px 14px", cursor: "pointer" } }, "\u2190 Back"),
            React.createElement("span", { style: { fontWeight: 700, fontSize: 14, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, car.name),
            React.createElement("span", { style: { background: isAvail ? "#f0fff4" : "#fff8f0", color: isAvail ? "#16a34a" : "#d97706", border: "1px solid " + (isAvail ? "#86efac" : "#fcd34d"), borderRadius: 20, padding: "3px 11px", fontSize: 11, fontWeight: 700 } }, isAvail ? "Available" : d === 0 ? "Returns Today" : d > 0 ? d + "d away" : "Unavailable")),
        React.createElement("div", { style: { height: 300, background: currentPhoto ? "#111" : car.color + "18", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" } },
            currentPhoto
                ? React.createElement("img", { src: currentPhoto, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" })
                : React.createElement("div", { style: { transform: "scale(3)", marginTop: 20 } }, React.createElement(CarSVG, { color: car.color, size: 80 })),
            /* Prev arrow */
            photos.length > 1 && photoIdx > 0 && React.createElement("button", {
                onClick: function(e) { e.stopPropagation(); setPhotoIdx(function(i){ return i-1; }); },
                style: { position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", background:"rgba(0,0,0,.5)", border:"none", borderRadius:"50%", width:36, height:36, color:"#fff", fontSize:18, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(4px)", zIndex:5 }
            }, "‹"),
            /* Next arrow */
            photos.length > 1 && photoIdx < photos.length-1 && React.createElement("button", {
                onClick: function(e) { e.stopPropagation(); setPhotoIdx(function(i){ return i+1; }); },
                style: { position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"rgba(0,0,0,.5)", border:"none", borderRadius:"50%", width:36, height:36, color:"#fff", fontSize:18, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(4px)", zIndex:5 }
            }, "›"),
            /* Dot indicators */
            photos.length > 1 && React.createElement("div", { style: { position:"absolute", bottom:12, left:0, right:0, display:"flex", justifyContent:"center", gap:5, zIndex:5 } },
                photos.map(function(_, i) {
                    return React.createElement("div", { key:i, onClick: function() { setPhotoIdx(i); },
                        style: { width: i===photoIdx?20:6, height:6, borderRadius:3,
                                 background: i===photoIdx?"#fff":"rgba(255,255,255,.5)",
                                 transition:"all .25s", cursor:"pointer" } });
                })),
            /* Photo count badge */
            photos.length > 1 && React.createElement("div", { style: { position:"absolute", top:12, right:12, background:"rgba(0,0,0,.55)", borderRadius:20, padding:"3px 10px", color:"#fff", fontSize:11, fontWeight:600, backdropFilter:"blur(4px)" } },
                (photoIdx+1) + "/" + photos.length),
            React.createElement("div", { style: { position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent,rgba(0,0,0,.5))", padding: "40px 20px 16px" } },
                React.createElement("div", { style: { color: "rgba(255,255,255,.7)", fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 } }, car.category),
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 26, fontWeight: 700, lineHeight: 1.2 } }, car.name))),
        /* Thumbnail strip */
        photos.length > 1 ? React.createElement("div", { style: { display:"flex", gap:6, padding:"8px 16px", background:"#fff", overflowX:"auto", borderBottom:"1px solid #efefef" } },
            photos.map(function(p, i) {
                return React.createElement("div", { key:i, onClick: function() { setPhotoIdx(i); },
                    style: { flexShrink:0, width:56, height:40, borderRadius:7, overflow:"hidden", cursor:"pointer",
                             border: i===photoIdx ? "2px solid #111" : "2px solid rgba(0,0,0,.1)",
                             opacity: i===photoIdx ? 1 : 0.6, transition:"all .2s" } },
                    React.createElement("img", { src:p, style:{ width:"100%", height:"100%", objectFit:"cover" } }));
            })) : null,
        React.createElement("div", { style: { maxWidth: 860, margin: "0 auto", padding: "0 20px" } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderBottom: "1px solid #efefef", flexWrap: "wrap" } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 5 } },
                    React.createElement(Stars, { n: 5 }),
                    React.createElement("span", { style: { fontWeight: 700, fontSize: 13 } }, car.rating),
                    React.createElement("span", { style: { color: "#888", fontSize: 12 } },
                        "(",
                        car.trips,
                        " trips)")),
                React.createElement("span", { style: { color: "#888", fontSize: 13 } }, "\uD83D\uDCCD Miami, FL"),
                React.createElement("span", { style: { color: "#888", fontSize: 13 } },
                    "\uD83D\uDCC5 ",
                    car.year),
                React.createElement("span", { style: { color: "#888", fontSize: 13 } },
                    car.seats,
                    " seats \u00B7 ",
                    car.trans)),
            React.createElement("div", { style: { display: "flex", gap: 28, alignItems: "flex-start", flexWrap: "wrap", paddingTop: 20 } },
                React.createElement("div", { style: { flex: 1, minWidth: 260 } },
                    React.createElement("div", { style: { display: "flex", gap: 0, marginBottom: 20, borderBottom: "1px solid #efefef" } }, [["overview", "Overview"], ["features", "Features"], ["reviews", "Reviews (" + carReviews.length + ")"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "none", border: "none", borderBottom: "2px solid " + (tab === k ? "#111" : "transparent"), color: tab === k ? "#111" : "#888", fontWeight: tab === k ? 700 : 400, fontSize: 13, padding: "10px 14px", cursor: "pointer" } }, l)))),
                    tab === "overview" && React.createElement("div", null,
                        React.createElement("p", { style: { color: "#444", fontSize: 14, lineHeight: 1.8, marginBottom: 20 } }, car.desc),
                        React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "16px 18px", marginBottom: 20 } },
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 12 } }, "Vehicle Specs"),
                            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, [["🏎️", "Engine", car.engine], ["💺", "Seats", car.seats + " passengers"], ["🚪", "Doors", car.doors + " doors"], ["⚡", "Transmission", car.trans], ["⛽", "Fuel Type", car.fuel], ["📅", "Model Year", car.year]].map(([ic, l, v]) => (React.createElement("div", { key: l, style: { display: "flex", gap: 9, alignItems: "flex-start" } },
                                React.createElement("span", { style: { fontSize: 16, flexShrink: 0 } }, ic),
                                React.createElement("div", null,
                                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: .8 } }, l),
                                    React.createElement("div", { style: { fontWeight: 600, fontSize: 12, marginTop: 1 } }, v))))))),
                        activeRental && React.createElement("div", { style: { background: "#fff8e1", border: "1px solid #fde68a", borderRadius: 12, padding: "14px 16px", marginBottom: 20 } },
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, color: "#92400e", marginBottom: 6 } }, "\u23F0 Your Active Rental"),
                            React.createElement("div", { style: { color: "#78350f", fontSize: 12 } },
                                "Currently rented through ",
                                React.createElement("strong", null, activeRental.end)),
                            React.createElement("button", { onClick: function() { if(typeof onSwitchTab==="function") onSwitchTab("trips"); }, style: { marginTop: 10, background: "#fff", border: "1px solid #fde68a", borderRadius: 8, color: "#92400e", fontWeight: 700, fontSize: 12, padding: "7px 14px", cursor: "pointer" } }, "View Current Rental →")),
                        React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px" } },
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 10 } }, "What's included"),
                            [["🧼", "Fresh detail before every rental"], ["🛡️", "Basic insurance included"], ["📍", "Delivery available (+$30)"], ["📞", "24/7 support line"], ["🔑", "Contactless key handoff"]].map(([ic, t]) => (React.createElement("div", { key: t, style: { display: "flex", gap: 9, alignItems: "center", marginBottom: 7 } },
                                React.createElement("span", { style: { fontSize: 15 } }, ic),
                                React.createElement("span", { style: { color: "#444", fontSize: 13 } }, t)))))),
                    tab === "features" && React.createElement("div", null,
                        React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 } }, car.features.map(f => React.createElement("div", { key: f, style: { background: "#f5f5f5", color: "#333", borderRadius: 20, padding: "8px 14px", fontSize: 13, border: "1px solid #e8e8e8", display: "flex", alignItems: "center", gap: 6 } },
                            React.createElement("span", { style: { color: "#22c55e" } }, "\u2713"),
                            f)))),
                    tab === "reviews" && React.createElement("div", null,
                        carReviews.length === 0 && React.createElement("div", { style: { color: "#888", fontSize: 13, padding: "20px 0" } }, "No reviews yet \u2014 be the first!"),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 12 } }, carReviews.map(r => (React.createElement("div", { key: r.id, style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px" } },
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 5 } },
                                React.createElement("div", { style: { fontWeight: 700, fontSize: 13 } }, r.author),
                                React.createElement("div", { style: { color: "#888", fontSize: 11 } }, r.date)),
                            React.createElement(Stars, { n: r.stars, size: 12 }),
                            React.createElement("p", { style: { color: "#444", fontSize: 13, lineHeight: 1.6, margin: "6px 0 0" } }, r.text))))))),
                React.createElement("div", { style: { width: 290, flexShrink: 0, position: "sticky", top: 60 } },
                    React.createElement("div", { style: { background: "#fff", border: "1px solid #e0e0e0", borderRadius: 16, padding: "20px", boxShadow: "0 8px 32px rgba(0,0,0,.1)" } },
                        React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 6, marginBottom: 4 } },
                            React.createElement("span", { style: { fontFamily: "serif", fontSize: 26, fontWeight: 800 } }, money(car.pubRate)),
                            React.createElement("span", { style: { color: "#888", fontSize: 13 } }, "/day")),
                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 16 } },
                            React.createElement(Stars, { n: 5, size: 11 }),
                            React.createElement("span", { style: { fontWeight: 700, fontSize: 12 } }, car.rating),
                            React.createElement("span", { style: { color: "#888", fontSize: 11 } },
                                "\u00B7 ",
                                car.trips,
                                " trips")),
                        isAvail ? React.createElement(React.Fragment, null,
                            React.createElement("div", { style: { border: "1px solid #e0e0e0", borderRadius: 10, overflow: "hidden", marginBottom: 10 } },
                                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr" } },
                                    React.createElement("div", { style: { padding: "10px 12px", borderRight: "1px solid #e0e0e0" } },
                                        React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 3 } }, "Pick-up"),
                                        React.createElement("input", { type: "date", value: start, onChange: e => setStart(e.target.value), style: { border: "none", outline: "none", fontSize: 12, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                                    React.createElement("div", { style: { padding: "10px 12px" } },
                                        React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 3 } }, "Return"),
                                        React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 12, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })))),
                            days > 0 && React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 9, padding: "10px", marginBottom: 10, fontSize: 12, color: "#555" } },
                                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 3 } },
                                    React.createElement("span", null,
                                        money(car.pubRate),
                                        " \u00D7 ",
                                        days,
                                        " day",
                                        days > 1 ? "s" : ""),
                                    React.createElement("span", null, money(car.pubRate * days))),
                                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 6 } },
                                    React.createElement("span", null, "Service fee"),
                                    React.createElement("span", null, money(fee))),
                                React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 8, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 14, color: "#111" } },
                                    React.createElement("span", null, "Total"),
                                    React.createElement("span", null, money(car.pubRate * days + fee)))),
                            React.createElement("button", { onClick: () => onBook(car, { start, end, days, total: car.pubRate * days + fee }), style: { width: "100%", background: days > 0 ? "#111" : "rgba(0,0,0,.85)", border: "none", borderRadius: 10, color: "#fff", fontSize: 14, fontWeight: 700, padding: "13px", cursor: "pointer" } }, days > 0 ? "Reserve — " + money(car.pubRate * days + fee) : "Check Availability"),
                            React.createElement("p", { style: { color: "#aaa", fontSize: 11, textAlign: "center", margin: "8px 0 0" } }, "You won't be charged yet")) : React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 10, padding: "14px", textAlign: "center" } },
                            React.createElement("div", { style: { fontSize: 22, marginBottom: 6 } }, "\uD83D\uDCC5"),
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 3 } }, "Currently Rented"),
                            React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 10 } },
                                "Returns ",
                                car.returnDT ? new Date(car.returnDT).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""),
                            React.createElement("button", { onClick: () => onBook(car, "notify"), style: { width: "100%", background: "#111", border: "none", borderRadius: 9, color: "#fff", fontSize: 13, fontWeight: 700, padding: "11px", cursor: "pointer" } }, "\uD83D\uDD14 Notify When Available"))),
                    React.createElement("div", { style: { marginTop: 14, background: "#f9f9f9", borderRadius: 12, padding: "12px 14px" } },
                        React.createElement("div", { style: { fontWeight: 700, fontSize: 12, marginBottom: 8 } }, "Need delivery?"),
                        React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 8 } }, "We can deliver the car directly to you for an additional $30 porter fee."),
                        React.createElement("button", { onClick: () => onBook(car, "delivery"), style: { width: "100%", background: "#fff", border: "1px solid #e0e0e0", borderRadius: 9, color: "#333", fontSize: 12, fontWeight: 600, padding: "9px", cursor: "pointer" } }, "\uD83D\uDCCD Add Delivery (+$30)")))))));
}
// ── BOOKING MODAL ─────────────────────────────────────────────────────────────
function BookingModal({ car, prefill, onConfirm, onClose }) {
    const isExtend = prefill === "extend";
    const isNotify = prefill === "notify";
    const isDelivery = prefill === "delivery";
    const [step, setStep] = useState(0);
    const [start, setStart] = useState(prefill && prefill.start ? prefill.start : "");
    const [end, setEnd] = useState(prefill && prefill.end ? prefill.end : "");
    const [delivery, setDelivery] = useState(isDelivery);
    const [address, setAddress] = useState("");
    var _u = window.FC_USER || {};
    const [name, setName] = useState(_u.name || "");
    const [phone, setPhone] = useState(_u.phone || "");
    const [email, setEmail] = useState(_u.email || "");
    const [notes, setNotes] = useState("");
    const [sig, setSig] = useState("");
    const [signed, setSigned] = useState(false);
    const [notifyEmail, setNotifyEmail] = useState("marcus.w@gmail.com");
    const [notifyDone, setNotifyDone] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const days = (start && end) ? Math.max(0, Math.round((new Date(end) - new Date(start)) / 86400000)) : 0;
    const subtotal = car.pubRate * days;
    const fee = Math.round(subtotal * .12);
    const porterFee = delivery ? 30 : 0;
    const total = subtotal + fee + porterFee;
    const STEPS = ["Dates", "Details", "Review & Sign", "Confirmed"];
    if (isNotify)
        return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 400, backdropFilter: "blur(8px)", padding: 16 } },
            React.createElement("div", { style: { background: "#fff", borderRadius: 18, width: 360, maxWidth: "95vw", padding: "28px 24px" } },
                React.createElement("div", { style: { textAlign: "center", marginBottom: 20 } },
                    React.createElement("div", { style: { fontSize: 40, marginBottom: 8 } }, "\uD83D\uDD14"),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 20, fontWeight: 700, marginBottom: 4 } }, "Get Notified"),
                    React.createElement("div", { style: { color: "#888", fontSize: 13 } },
                        "We'll email you the moment the ",
                        car.short,
                        " is available.")),
                React.createElement("input", { value: notifyEmail, onChange: e => setNotifyEmail(e.target.value), style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 10, padding: "11px 14px", fontSize: 13, outline: "none", boxSizing: "border-box", marginBottom: 12 } }),
                notifyDone ? React.createElement("div", { style: { background: "#f0fff4", border: "1px solid #86efac", borderRadius: 10, padding: "13px", textAlign: "center" } },
                    React.createElement("div", { style: { color: "#16a34a", fontWeight: 700, fontSize: 13 } }, "\u2705 You're on the list!"))
                    : React.createElement("button", { onClick: () => setNotifyDone(true), style: { width: "100%", background: "#111", border: "none", borderRadius: 10, color: "#fff", fontSize: 14, fontWeight: 700, padding: "13px", cursor: "pointer" } }, "Notify Me"),
                React.createElement("button", { onClick: onClose, style: { width: "100%", background: "none", border: "none", color: "#888", fontSize: 13, padding: "10px", cursor: "pointer", marginTop: 4 } }, "Cancel"))));
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 400, backdropFilter: "blur(6px)" } },
        React.createElement("div", { style: { background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 560, maxHeight: "92vh", overflowY: "auto" } },
            React.createElement("div", { style: { padding: "12px 0 0", display: "flex", justifyContent: "center" } },
                React.createElement("div", { style: { width: 40, height: 4, borderRadius: 2, background: "#e0e0e0" } })),
            React.createElement("div", { style: { padding: "14px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#888", fontSize: 11, marginBottom: 2 } }, isExtend ? "Extend Rental" : "Reserve Vehicle"),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 18, fontWeight: 700 } }, car.name)),
                React.createElement("button", { onClick: onClose, style: { background: "#f5f5f5", border: "none", borderRadius: "50%", width: 32, height: 32, fontSize: 16, cursor: "pointer", color: "#666" } }, "\u2715")),
            !confirmed && React.createElement("div", { style: { padding: "12px 20px 0", display: "flex", gap: 4 } }, STEPS.slice(0, 3).map((s, i) => (React.createElement("div", { key: s, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 } },
                React.createElement("div", { style: { height: 3, width: "100%", borderRadius: 2, background: i <= step ? "#111" : "#e0e0e0" } }),
                React.createElement("span", { style: { fontSize: 9, color: i === step ? "#111" : "#aaa", fontWeight: i === step ? 700 : 400 } }, s))))),
            React.createElement("div", { style: { padding: "16px 20px 32px" } },
                !confirmed && step === 0 && React.createElement("div", null,
                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 14 } }, isExtend ? "New Return Date" : "Pick your dates"),
                    React.createElement("div", { style: { border: "1px solid #e0e0e0", borderRadius: 12, overflow: "hidden", marginBottom: 14 } },
                        !isExtend && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid #e0e0e0" } },
                            React.createElement("div", { style: { padding: "12px 14px", borderRight: "1px solid #e0e0e0" } },
                                React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 4 } }, "Pick-up"),
                                React.createElement("input", { type: "date", value: start, onChange: e => setStart(e.target.value), style: { border: "none", outline: "none", fontSize: 13, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                            React.createElement("div", { style: { padding: "12px 14px" } },
                                React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 4 } }, "Return"),
                                React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 13, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } }))),
                        isExtend && React.createElement("div", { style: { padding: "12px 14px" } },
                            React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 4 } }, "New Return Date"),
                            React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 13, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                        React.createElement("div", { style: { padding: "12px 14px" } },
                            React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 6 } }, isExtend ? "Return Method" : "Delivery"),
                            isExtend
                                ? React.createElement("div", null,
                                    React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8 } },
                                        [{ v: false, l: "🚗 I'll return it myself" }, { v: true, l: "🔑 Porter pickup (+$30)" }].map(opt =>
                                            React.createElement("button", { key: opt.l, onClick: () => setDelivery(opt.v), style: { flex: 1, padding: "10px 8px", borderRadius: 9, border: "1.5px solid " + (delivery === opt.v ? "#111" : "#e0e0e0"), background: delivery === opt.v ? "#f9f9f9" : "#fff", color: delivery === opt.v ? "#111" : "#888", fontSize: 11, fontWeight: delivery === opt.v ? 700 : 400, cursor: "pointer", lineHeight: 1.4 } }, opt.l))),
                                    delivery && React.createElement("input", { value: address, onChange: e => setAddress(e.target.value), placeholder: "Your address for porter pickup…", style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "9px 12px", fontSize: 12, outline: "none", boxSizing: "border-box", marginTop: 4 } }))
                                : React.createElement("div", { style: { display: "flex", gap: 8 } }, [{ v: false, l: "🏢 Self pickup — Free" }, { v: true, l: "📍 Deliver to me — +$30" }].map(opt => (React.createElement("button", { key: opt.l, onClick: () => setDelivery(opt.v), style: { flex: 1, padding: "9px 8px", borderRadius: 9, border: "1.5px solid " + (delivery === opt.v ? "#111" : "#e0e0e0"), background: delivery === opt.v ? "#f9f9f9" : "#fff", color: delivery === opt.v ? "#111" : "#888", fontSize: 11, fontWeight: delivery === opt.v ? 700 : 400, cursor: "pointer" } }, opt.l)))),
                            delivery && React.createElement("input", { value: address, onChange: e => setAddress(e.target.value), placeholder: "Enter delivery address\u2026", style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "9px 12px", fontSize: 12, outline: "none", boxSizing: "border-box", marginTop: 8 } }))),
                    days > 0 && React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 10, padding: "12px 14px", marginBottom: 14 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13, color: "#555" } },
                            React.createElement("span", null,
                                money(car.pubRate),
                                " \u00D7 ",
                                days,
                                " day",
                                days > 1 ? "s" : ""),
                            React.createElement("span", null, money(subtotal))),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13, color: "#555" } },
                            React.createElement("span", null, "Service fee (12%)"),
                            React.createElement("span", null, money(fee))),
                        delivery && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13, color: "#555" } },
                            React.createElement("span", null, "\uD83D\uDD11 Porter delivery"),
                            React.createElement("span", null, money(30))),
                        React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 9, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 15 } },
                            React.createElement("span", null, "Total"),
                            React.createElement("span", null, money(total)))),
                    React.createElement("button", { onClick: () => (isExtend ? end : days > 0) && setStep(1), style: { width: "100%", background: (isExtend ? end : days > 0) ? "#111" : "#e0e0e0", border: "none", borderRadius: 12, color: (isExtend ? end : days > 0) ? "#fff" : "#aaa", fontSize: 14, fontWeight: 700, padding: "14px", cursor: (isExtend ? end : days > 0) ? "pointer" : "default" } }, "Continue \u2192")),
                !confirmed && step === 1 && React.createElement("div", null,
                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 14 } }, "Your info"),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } }, [["Full Name", "text", name, setName], ["Phone", "tel", phone, setPhone]].map(([l, t, v, sv]) => (React.createElement("div", { key: l },
                        React.createElement("div", { style: { fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: .8, color: "#888", marginBottom: 4 } }, l),
                        React.createElement("input", { type: t, value: v, onChange: e => sv(e.target.value), style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box" } }))))),
                    React.createElement("div", { style: { marginBottom: 10 } },
                        React.createElement("div", { style: { fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: .8, color: "#888", marginBottom: 4 } }, "Email"),
                        React.createElement("input", { type: "email", value: email, onChange: e => setEmail(e.target.value), style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box" } })),
                    React.createElement("div", { style: { marginBottom: 16 } },
                        React.createElement("div", { style: { fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: .8, color: "#888", marginBottom: 4 } }, "Notes (optional)"),
                        React.createElement("textarea", { value: notes, onChange: e => setNotes(e.target.value), placeholder: "Any special requests\u2026", rows: 2, style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box", resize: "vertical", lineHeight: 1.5 } })),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 10, padding: "12px 14px", marginBottom: 14, fontSize: 12, color: "#555", lineHeight: 1.6 } },
                        React.createElement("strong", { style: { color: "#111" } }, "What happens next:"),
                        " After reserving, a porter or team member will confirm your booking within 1 hour and arrange delivery or pickup location."),
                    React.createElement("div", { style: { display: "flex", gap: 9 } },
                        React.createElement("button", { onClick: () => setStep(0), style: { flex: 1, background: "#f5f5f5", border: "none", borderRadius: 12, color: "#555", fontSize: 14, fontWeight: 600, padding: "13px", cursor: "pointer" } }, "\u2190 Back"),
                        React.createElement("button", { onClick: () => name && phone && email && setStep(2), style: { flex: 2, background: name && phone && email ? "#111" : "#e0e0e0", border: "none", borderRadius: 12, color: name && phone && email ? "#fff" : "#aaa", fontSize: 14, fontWeight: 700, padding: "13px", cursor: name && phone && email ? "pointer" : "default" } }, "Review \u2192"))),
                !confirmed && step === 2 && React.createElement("div", null,
                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 14 } }, "Review & Sign"),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px", marginBottom: 14 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Vehicle"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, car.name)),
                        !isExtend && React.createElement(React.Fragment, null,
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                                React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Dates"),
                                React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } },
                                    start,
                                    " \u2192 ",
                                    end,
                                    " (",
                                    days,
                                    "d)"))),
                        isExtend && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "New return"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, end)),
                        delivery && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Delivery"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, address || "TBD")),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Name"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, name)),
                        !isExtend && React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 9, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 15 } },
                            React.createElement("span", null, "Total"),
                            React.createElement("span", null, money(total)))),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px", marginBottom: 14, maxHeight: 140, overflowY: "auto", fontSize: 11, color: "#555", lineHeight: 1.7 } },
                        React.createElement("strong", { style: { color: "#111", display: "block", marginBottom: 6 } }, "Rental Agreement Summary"),
                        "By signing, you confirm you are the authorized renter, accept full responsibility for the vehicle during the rental period, agree that any unreported pre-existing damage will not be your liability, and understand that new damage discovered on return will be charged to you. Late returns are billed at 1.5\u00D7 the daily rate. You must be 25+ with a valid driver's license."),
                    React.createElement("div", { style: { border: "1px solid " + (signed ? "#22c55e" : "#e0e0e0"), borderRadius: 12, padding: "14px 16px", marginBottom: 14 } },
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 8 } }, "Type your full legal name to sign:"),
                        React.createElement("input", { value: sig, onChange: e => { setSig(e.target.value); setSigned(false); }, placeholder: "Full legal name\u2026", style: { width: "100%", border: "1px solid " + (sig.length > 2 ? "#22c55e" : "#e0e0e0"), borderRadius: 9, padding: "10px 12px", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: sig.length > 2 ? 8 : 0 } }),
                        sig.length > 2 && !signed && React.createElement("button", { onClick: () => setSigned(true), style: { width: "100%", background: "#111", border: "none", borderRadius: 9, color: "#fff", fontSize: 13, fontWeight: 700, padding: "10px", cursor: "pointer" } }, "Sign Agreement"),
                        signed && React.createElement("div", { style: { background: "#f0fff4", border: "1px solid #86efac", borderRadius: 9, padding: "10px 12px", textAlign: "center" } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 16, color: "#15803d", fontStyle: "italic" } },
                                "\u270D ",
                                sig),
                            React.createElement("div", { style: { color: "#16a34a", fontSize: 11, fontWeight: 600, marginTop: 3 } },
                                "DocuSigned \u2014 ",
                                new Date().toLocaleString()))),
                    React.createElement("div", { style: { display: "flex", gap: 9, flexDirection: "column" } },
                        !signed && React.createElement("div", { style: { color: "#b91c1c", fontSize: 12, marginBottom: 8 } }, "Please sign the agreement above before confirming your reservation."),
                        React.createElement("div", { style: { display: "flex", gap: 9 } },
                            React.createElement("button", { onClick: () => setStep(1), style: { flex: 1, background: "#f5f5f5", border: "none", borderRadius: 12, color: "#555", fontSize: 14, fontWeight: 600, padding: "13px", cursor: "pointer" } }, "\u2190 Back"),
                            React.createElement("button", { onClick: signed ? () => {
                                    setSaving(true);
                                    onConfirm({ car, start, end, days, total, delivery, address, name, phone, email, notes, sig });
                                    setConfirmed(true);
                                } : undefined, disabled: !signed, style: { flex: 2, background: signed ? "#111" : "#e0e0e0", border: "none", borderRadius: 12, color: signed ? "#fff" : "#aaa", fontSize: 14, fontWeight: 700, padding: "13px", cursor: signed ? "pointer" : "not-allowed" } }, isExtend ? "Confirm Extension" : "Confirm Reservation"))),
                confirmed && React.createElement("div", { style: { textAlign: "center", padding: "20px 0 8px" } },
                    React.createElement("div", { style: { fontSize: 56, marginBottom: 12 } }, "\uD83C\uDF89"),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 22, fontWeight: 700, marginBottom: 6 } }, "You're confirmed!"),
                    React.createElement("div", { style: { color: "#555", fontSize: 13, lineHeight: 1.7, marginBottom: 20 } }, isExtend ? "Your rental has been extended." : "Your reservation for the " + car.name + " has been submitted. We'll confirm within 1 hour."),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px", marginBottom: 20, textAlign: "left" } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Vehicle"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, car.name)),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Renter"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, name)),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Dates"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, isExtend ? "Return: " + end : start + " \u2192 " + end)),
                        !isExtend && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Total"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, money(total))),
                        delivery && React.createElement("div", { style: { display: "flex", justifyContent: "space-between" } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Delivery"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, address || "TBD"))),
                    React.createElement("button", { onClick: onClose, style: { width: "100%", background: "#111", border: "none", borderRadius: 12, color: "#fff", fontSize: 14, fontWeight: 700, padding: "14px", cursor: "pointer" } }, "Done"))))));
}
// ── HOME PAGE ─────────────────────────────────────────────────────────────────
function HomePage({ cars, myRentals, onView, onBook, onSwitchTab }) {
    const [filter, setFilter] = useState("all");
    const available = cars.filter(c => c.status === "available");
    const displayed = filter === "all" ? cars : filter === "available" ? available : cars.filter(c => c.category === filter);
    const categories = ["all", "available", ...[...new Set(cars.map(c => c.category))]];
    const activeRental = myRentals.find(r => r.status === "active");
    const pendingBooking = myRentals.find(r => r.status === "pending_delivery");
    const activeCar = activeRental ? cars.find(c => c.id === activeRental.carId) : null;
    return (React.createElement("div", { style: { padding: "20px 20px 40px", maxWidth: 900, margin: "0 auto" } },
        (activeRental || pendingBooking) && React.createElement("div", { style: { background: (pendingBooking && !activeRental) ? "linear-gradient(135deg,#0f172a,#1e293b)" : "linear-gradient(135deg,#1a1a2e,#16213e)", borderRadius: 16, padding: "16px 18px", marginBottom: 22, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" } },
            React.createElement("div", { style: { width: 50, height: 50, borderRadius: 12, background: activeCar.color + "18", border: "1px solid " + activeCar.color + "30", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
                React.createElement(CarSVG, { color: activeCar.color, size: 38 })),
            React.createElement("div", { style: { flex: 1 } },
                React.createElement("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 } }, "Active Rental"),
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, activeCar.name),
                React.createElement("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 11, marginTop: 1 } },
                    "Return by ",
                    activeRental.end,
                    " \u00B7 ",
                    money(activeRental.total),
                    " total")),
            React.createElement("div", { style: { display: "flex", gap: 8, flexShrink: 0 } },
                React.createElement("button", { onClick: () => onView(activeCar), style: { background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.2)", borderRadius: 9, color: "#fff", fontSize: 12, fontWeight: 600, padding: "8px 14px", cursor: "pointer" } }, "View"),
                React.createElement("button", { onClick: () => onBook(activeCar, "extend"), style: { background: "#f5a623", border: "none", borderRadius: 9, color: "#000", fontSize: 12, fontWeight: 700, padding: "8px 14px", cursor: "pointer" } }, "\uD83D\uDCC5 Extend"))),
        React.createElement("div", { style: { marginBottom: 22 } },
            React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#888", textTransform: "uppercase", fontWeight: 600, marginBottom: 6 } }, "Miami \u00B7 Fleet Command"),
            React.createElement("h1", { style: { fontFamily: "serif", fontSize: 28, fontWeight: 800, margin: "0 0 6px", lineHeight: 1.2 } }, "Luxury Vehicle Rentals"),
            React.createElement("p", { style: { color: "#888", fontSize: 14, margin: 0 } },
                available.length,
                " vehicle",
                available.length !== 1 ? "s" : "",
                " available now \u00B7 Delivered to your door")),
        React.createElement("div", { style: { display: "flex", gap: 7, marginBottom: 18, overflowX: "auto", paddingBottom: 4 } }, categories.slice(0, 7).map(cat => (React.createElement("button", { key: cat, onClick: () => setFilter(cat), style: { background: filter === cat ? "#111" : "#f5f5f5", border: "none", borderRadius: 20, color: filter === cat ? "#fff" : "#444", fontSize: 12, fontWeight: filter === cat ? 700 : 400, padding: "7px 14px", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 } }, cat === "all" ? "All Cars" : cat === "available" ? "✅ Available Now" : cat)))),
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 14 } }, displayed.map(car => {
            const isAvail = car.status === "available";
            const ph = car.photos && car.photos[0];
            const d = dl(car.returnDT);
            return (React.createElement("div", { key: car.id, className: "card-w ch", onClick: () => onView(car), style: { cursor: "pointer" } },
                React.createElement("div", { style: { height: 155, background: ph ? "#111" : car.color + "18", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" } },
                    ph ? React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement("div", { style: { transform: "scale(2.2)", marginTop: 10 } },
                        React.createElement(CarSVG, { color: car.color, size: 72 })),
                    React.createElement("div", { style: { position: "absolute", top: 10, left: 10 } },
                        React.createElement("span", { style: { background: isAvail ? "rgba(34,197,94,.9)" : "rgba(0,0,0,.6)", color: "#fff", borderRadius: 20, padding: "3px 10px", fontSize: 10, fontWeight: 700, backdropFilter: "blur(4px)" } }, isAvail ? "Available" : d === 0 ? "Returns Today" : d > 0 ? d + "d" : "Rented"))),
                React.createElement("div", { style: { padding: "13px 14px" } },
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 3 } },
                        React.createElement(Stars, { n: 5, size: 10 }),
                        React.createElement("span", { style: { fontSize: 11, fontWeight: 600 } }, car.rating),
                        React.createElement("span", { style: { color: "#888", fontSize: 10 } },
                            "(",
                            car.trips,
                            ")")),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 15, fontWeight: 700, marginBottom: 2 } }, car.name),
                    React.createElement("div", { style: { color: "#888", fontSize: 11, marginBottom: 10 } },
                        car.year,
                        " \u00B7 ",
                        car.category,
                        " \u00B7 ",
                        car.seats,
                        " seats"),
                    React.createElement("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between" } },
                        React.createElement("div", null,
                            React.createElement("span", { style: { fontFamily: "serif", fontSize: 19, fontWeight: 800 } }, money(car.pubRate)),
                            React.createElement("span", { style: { color: "#888", fontSize: 11 } }, "/day")),
                        isAvail ? React.createElement("button", { onClick: e => { e.stopPropagation(); onBook(car, {}); }, style: { background: "#111", border: "none", borderRadius: 8, color: "#fff", fontSize: 11, fontWeight: 700, padding: "7px 13px", cursor: "pointer" } }, "Reserve")
                            : React.createElement("span", { style: { color: uc(d), fontSize: 11, fontWeight: 600 } }, d === 0 ? "Back today" : d > 0 ? d + "d" : "")))));
        }))));
}
// ── MY TRIPS ──────────────────────────────────────────────────────────────────

function MyTrips({ myRentals, setMyRentals, fleet, setIncidentRental }) {
    var activeRental = myRentals.find(function(r){ return r.status === 'active'; });
    var pendingRental = myRentals.find(function(r){ return r.status === 'pending_delivery' || r.status === 'inquiry'; });
    var activeCar    = activeRental ? (fleet||[]).find(function(c){ return c.id === activeRental.carId; }) : null;
    var pastRentals  = myRentals.filter(function(r){ return r.status !== 'active'; });
    var trips  = myRentals.length;
    var days   = myRentals.reduce(function(a,r){ return a+(r.days||0); }, 0);
    var onTime = myRentals.filter(function(r){ return r.status==='returned'&&!r.lateReturn; }).length;

    // Extension modal state
    var _ext  = React.useState(false); var showExt=_ext[0], setShowExt=_ext[1];
    var _extDays = React.useState(1);  var extDays=_extDays[0], setExtDays=_extDays[1];
    var _extReturn = React.useState('self'); var extReturn=_extReturn[0], setExtReturn=_extReturn[1];
    var _extAddr  = React.useState('');     var extAddr=_extAddr[0], setExtAddr=_extAddr[1];
    var _extSent  = React.useState(false);  var extSent=_extSent[0], setExtSent=_extSent[1];

    function submitExtension() {
        // Save extension request to history
        if (activeRental) {
            var req = Object.assign({}, activeRental, {
                extensionRequested: true, extensionDays: extDays,
                extensionReturn: extReturn, extensionAddr: extAddr,
                extensionRequestedAt: new Date().toISOString()
            });
            setMyRentals(function(p){ return p.map(function(r){ return r.id===activeRental.id ? req : r; }); });
        }
        setExtSent(true);
    }

    // Days remaining calculation
    var daysLeft = 0;
    if (activeRental && activeRental.end) {
        var diff = new Date(activeRental.end) - new Date();
        daysLeft = Math.ceil(diff / 86400000);
    }

    return React.createElement('div', { style:{ padding:'20px 20px 80px', maxWidth:560, margin:'0 auto' } },

        /* ── ACTIVE RENTAL: FULL DASHBOARD ── */
        activeRental && activeCar && React.createElement('div', null,
            React.createElement('div', { style:{ fontSize:10, letterSpacing:3, color:'#888', textTransform:'uppercase', fontWeight:600, marginBottom:12 } }, 'Current Rental'),
        /* Pending delivery notice */
        !activeRental && pendingRental && React.createElement('div', { style:{ background:'linear-gradient(135deg,#1a1a2e,#0f172a)', borderRadius:16, padding:'18px 20px', marginBottom:14, border:'1px solid rgba(96,165,250,.2)' } },
            React.createElement('div', { style:{ display:'flex', alignItems:'center', gap:12, marginBottom:12 } },
                React.createElement('div', { style:{ fontSize:28 } }, '\u23F3'),
                React.createElement('div', null,
                    React.createElement('div', { style:{ color:'#fff', fontWeight:700, fontSize:16, fontFamily:'serif' } }, pendingRental.carName),
                    React.createElement('div', { style:{ color:'#60a5fa', fontSize:12, marginTop:2 } }, pendingRental.status === 'inquiry' ? 'Booking Request Submitted — Awaiting broker confirmation' : 'Pending Delivery — Awaiting porter/broker confirmation'))),
            React.createElement('div', { style:{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:12 } },
                [['Pick-up', pendingRental.start||'TBD'], ['Return', pendingRental.end||'TBD'],
                 ['Days', (pendingRental.days||0)+' day(s)'], ['Deposit', '$'+(pendingRental.depositAmount||0)]].map(function(item){
                    return React.createElement('div', { key:item[0], style:{ background:'rgba(255,255,255,.04)', borderRadius:9, padding:'10px 12px' } },
                        React.createElement('div', { style:{ color:'rgba(255,255,255,.35)', fontSize:9, textTransform:'uppercase', letterSpacing:.8, marginBottom:2 } }, item[0]),
                        React.createElement('div', { style:{ color:'#fff', fontWeight:700, fontSize:13 } }, item[1])); })),
            React.createElement('div', { style:{ background:'rgba(96,165,250,.06)', border:'1px solid rgba(96,165,250,.15)', borderRadius:9, padding:'10px 12px', color:'#93c5fd', fontSize:12, lineHeight:1.6 } },
                'Your booking is confirmed. A porter or your broker will contact you to arrange delivery. You\'ll see full trip details once the car is delivered.')),


            /* Hero card */
            React.createElement('div', { style:{ background:'linear-gradient(135deg,#0f0f1f,#1a1a2e)', borderRadius:20, overflow:'hidden', marginBottom:14, boxShadow:'0 8px 32px rgba(0,0,0,.3)' } },
                /* Car photo or color swatch */
                React.createElement('div', { style:{ height:160, background: activeCar.photos&&activeCar.photos[0] ? '#000' : activeCar.color+'18', position:'relative', overflow:'hidden' } },
                    activeCar.photos&&activeCar.photos[0]
                        ? React.createElement('img', { src:activeCar.photos[0], style:{ width:'100%', height:'100%', objectFit:'cover', opacity:.85 } })
                        : React.createElement('div', { style:{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' } },
                            React.createElement(CarSVG, { color:activeCar.color, size:80 })),
                    React.createElement('div', { style:{ position:'absolute', top:12, right:12, background:'#22c55e', borderRadius:20, padding:'4px 12px', fontSize:10, fontWeight:800, color:'#fff', letterSpacing:1 } }, 'ACTIVE')),
                /* Info */
                React.createElement('div', { style:{ padding:'16px 18px' } },
                    React.createElement('div', { style:{ color:'#fff', fontFamily:'serif', fontSize:20, fontWeight:800, marginBottom:4 } }, activeCar.name),
                    React.createElement('div', { style:{ display:'flex', gap:16, flexWrap:'wrap', marginBottom:12 } },
                        React.createElement('div', null,
                            React.createElement('div', { style:{ color:'rgba(255,255,255,.4)', fontSize:9, textTransform:'uppercase', letterSpacing:1 } }, 'Return Date'),
                            React.createElement('div', { style:{ color:'#fff', fontSize:14, fontWeight:700, marginTop:2 } }, activeRental.end||'—')),
                        React.createElement('div', null,
                            React.createElement('div', { style:{ color:'rgba(255,255,255,.4)', fontSize:9, textTransform:'uppercase', letterSpacing:1 } }, 'Days Remaining'),
                            React.createElement('div', { style:{ color: daysLeft<=1?'#ef4444':daysLeft<=3?'#f5a623':'#22c55e', fontSize:14, fontWeight:700, marginTop:2 } }, daysLeft+' day'+(daysLeft!==1?'s':''))),
                        React.createElement('div', null,
                            React.createElement('div', { style:{ color:'rgba(255,255,255,.4)', fontSize:9, textTransform:'uppercase', letterSpacing:1 } }, 'Rental Rate'),
                            React.createElement('div', { style:{ color:'#fff', fontSize:14, fontWeight:700, marginTop:2 } }, '$'+(activeCar.pubRate||0)+'/day')),
                        activeCar.deposit && React.createElement('div', null,
                            React.createElement('div', { style:{ color:'rgba(255,255,255,.4)', fontSize:9, textTransform:'uppercase', letterSpacing:1 } }, 'Deposit Held'),
                            React.createElement('div', { style:{ color:'#60a5fa', fontSize:14, fontWeight:700, marginTop:2 } }, '$'+activeCar.deposit)))),

                /* Action buttons */
                React.createElement('div', { style:{ display:'flex', gap:10, padding:'0 18px 18px', flexWrap:'wrap' } },
                    React.createElement('button', { onClick:function(){ setShowExt(true); },
                        style:{ flex:1, background:'rgba(255,255,255,.08)', border:'1px solid rgba(255,255,255,.15)', borderRadius:10, color:'#fff', fontSize:13, fontWeight:600, padding:'11px', cursor:'pointer', minWidth:100 } },
                        '📅 Request Extension'),
                    React.createElement('button', { onClick:function(){ setIncidentRental(activeRental); },
                        style:{ flex:1, background:'rgba(224,92,92,.9)', border:'none', borderRadius:10, color:'#fff', fontSize:13, fontWeight:700, padding:'11px', cursor:'pointer', minWidth:100 } },
                        '🚨 Emergency'))),

            /* Rental details cards */
            React.createElement('div', { style:{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14 } },
                [
                    { icon:'📅', label:'Check-in', value: activeRental.start||'—' },
                    { icon:'🔄', label:'Check-out', value: activeRental.end||'—' },
                    { icon:'🌙', label:'Total Days', value: (activeRental.days||0)+' days' },
                    { icon:'🛡️', label:'Insurance', value:'Basic included' },
                ].map(function(item) {
                    return React.createElement('div', { key:item.label, style:{ background:'#f9f9f9', borderRadius:12, padding:'12px 14px' } },
                        React.createElement('div', { style:{ fontSize:18, marginBottom:4 } }, item.icon),
                        React.createElement('div', { style:{ color:'#888', fontSize:10, textTransform:'uppercase', letterSpacing:.8, marginBottom:2 } }, item.label),
                        React.createElement('div', { style:{ fontWeight:700, fontSize:13 } }, item.value)); })),

            /* Fuel policy */
            (activeCar.fuelInfo||activeCar.fuelPolicy) && React.createElement('div', { style:{ background:'#fffbeb', border:'1px solid #fde68a', borderRadius:12, padding:'12px 14px', marginBottom:14 } },
                React.createElement('div', { style:{ fontWeight:700, fontSize:12, color:'#92400e', marginBottom:4 } }, '⛽ Fuel Policy: '+(activeCar.fuelPolicy||'See info')),
                activeCar.fuelInfo && React.createElement('div', { style:{ color:'#78350f', fontSize:12, lineHeight:1.5 } }, activeCar.fuelInfo)),

            /* Car features */
            activeCar.features && activeCar.features.length > 0 && React.createElement('div', { style:{ background:'#f9f9f9', borderRadius:12, padding:'12px 14px', marginBottom:14 } },
                React.createElement('div', { style:{ fontWeight:700, fontSize:12, marginBottom:8 } }, 'Vehicle Features'),
                React.createElement('div', { style:{ display:'flex', flexWrap:'wrap', gap:6 } },
                    activeCar.features.map(function(f) {
                        return React.createElement('span', { key:f, style:{ background:'#fff', border:'1px solid #e0e0e0', borderRadius:20, padding:'4px 10px', fontSize:11, color:'#555' } }, f); }))),

            /* Contact & support */
            React.createElement('div', { style:{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:12, padding:'12px 14px', marginBottom:14 } },
                React.createElement('div', { style:{ fontWeight:700, fontSize:12, color:'#166534', marginBottom:6 } }, '📞 Support & Contact'),
                React.createElement('div', { style:{ color:'#166534', fontSize:12, lineHeight:1.8 } },
                    React.createElement('div', null, '🕐 24/7 support available'),
                    React.createElement('div', null, '🛞 Roadside assistance included'),
                    React.createElement('div', null, '📍 Use emergency button for urgent help'))),

            /* Extension modal */
            showExt && React.createElement('div', { onClick:function(e){if(e.target===e.currentTarget){setShowExt(false);setExtSent(false);}},
                style:{ position:'fixed', inset:0, background:'rgba(0,0,0,.6)', display:'flex', alignItems:'flex-end', justifyContent:'center', zIndex:400, backdropFilter:'blur(4px)' } },
                React.createElement('div', { style:{ background:'#fff', borderRadius:'20px 20px 0 0', width:'100%', maxWidth:560, padding:'20px 22px 40px' } },
                    React.createElement('div', { style:{ display:'flex', justifyContent:'center', marginBottom:16 } },
                        React.createElement('div', { style:{ width:40, height:4, background:'#e0e0e0', borderRadius:2 } })),
                    extSent
                        ? React.createElement('div', { style:{ textAlign:'center', padding:'20px 0' } },
                            React.createElement('div', { style:{ fontSize:48, marginBottom:12 } }, '✅'),
                            React.createElement('div', { style:{ fontFamily:'serif', fontSize:20, fontWeight:700, marginBottom:8 } }, 'Extension Requested'),
                            React.createElement('div', { style:{ color:'#888', fontSize:13, lineHeight:1.6, marginBottom:20 } }, 'Your broker has been notified. You\'ll receive confirmation shortly. Continue using the vehicle until you hear back.'),
                            React.createElement('button', { onClick:function(){ setShowExt(false); setExtSent(false); }, style:{ width:'100%', background:'#111', border:'none', borderRadius:12, color:'#fff', fontSize:14, fontWeight:700, padding:'13px', cursor:'pointer' } }, 'Done'))
                        : React.createElement('div', null,
                            React.createElement('div', { style:{ fontFamily:'serif', fontSize:20, fontWeight:700, marginBottom:4 } }, 'Request Extension'),
                            React.createElement('div', { style:{ color:'#888', fontSize:13, marginBottom:20 } }, 'Currently due: '+activeRental.end+' · '+activeCar.name),
                            /* Days selector */
                            React.createElement('div', { style:{ marginBottom:16 } },
                                React.createElement('div', { style:{ fontWeight:600, fontSize:13, marginBottom:10 } }, 'How many extra days?'),
                                React.createElement('div', { style:{ display:'flex', gap:8 } },
                                    [1,2,3,5,7,14].map(function(d) {
                                        return React.createElement('button', { key:d, onClick:function(){ setExtDays(d); },
                                            style:{ flex:1, padding:'10px 4px', borderRadius:9, border:'1.5px solid '+(extDays===d?'#111':'#e0e0e0'), background:extDays===d?'#f9f9f9':'#fff', fontWeight:extDays===d?700:400, fontSize:12, cursor:'pointer' } }, d+'d'); }))),
                            /* Return method */
                            React.createElement('div', { style:{ marginBottom:16 } },
                                React.createElement('div', { style:{ fontWeight:600, fontSize:13, marginBottom:10 } }, 'After extension, how will you return it?'),
                                React.createElement('div', { style:{ display:'flex', gap:8 } },
                                    [{ v:'self', l:'🚗 I\'ll drive it back' }, { v:'porter', l:'🔑 Porter pickup (+$30)' }].map(function(opt) {
                                        return React.createElement('button', { key:opt.v, onClick:function(){ setExtReturn(opt.v); },
                                            style:{ flex:1, padding:'10px 8px', borderRadius:9, border:'1.5px solid '+(extReturn===opt.v?'#111':'#e0e0e0'), background:extReturn===opt.v?'#f9f9f9':'#fff', fontWeight:extReturn===opt.v?700:400, fontSize:12, cursor:'pointer', lineHeight:1.4 } }, opt.l); }))),
                            extReturn==='porter' && React.createElement('input', { value:extAddr, onChange:function(e){ setExtAddr(e.target.value); },
                                placeholder:'Your address for porter pickup…',
                                style:{ width:'100%', border:'1px solid #e0e0e0', borderRadius:9, padding:'10px 13px', fontSize:13, outline:'none', boxSizing:'border-box', marginBottom:14, fontFamily:'inherit' } }),
                            /* Cost preview */
                            React.createElement('div', { style:{ background:'#f9f9f9', borderRadius:10, padding:'12px 14px', marginBottom:16 } },
                                React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:13 } },
                                    React.createElement('span', { style:{ color:'#888' } }, extDays+' extra day'+(extDays>1?'s':'')),
                                    React.createElement('span', { style:{ fontWeight:700 } }, '$'+(activeCar.pubRate*extDays))),
                                extReturn==='porter' && React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:13 } },
                                    React.createElement('span', { style:{ color:'#888' } }, 'Porter pickup'),
                                    React.createElement('span', { style:{ fontWeight:700 } }, '$30')),
                                React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', paddingTop:8, borderTop:'1px solid #e0e0e0', fontSize:14 } },
                                    React.createElement('span', { style:{ fontWeight:700 } }, 'Estimated total'),
                                    React.createElement('span', { style:{ fontWeight:800, color:'#111' } }, '$'+(activeCar.pubRate*extDays+(extReturn==='porter'?30:0))))),
                            React.createElement('button', { onClick:submitExtension,
                                style:{ width:'100%', background:'#111', border:'none', borderRadius:12, color:'#fff', fontSize:14, fontWeight:700, padding:'14px', cursor:'pointer' } },
                                'Send Extension Request →')))),

            React.createElement('div', { style:{ borderTop:'1px solid #f0f0f0', marginTop:20, paddingTop:16 } })),

        /* ── STATS ROW ── */
        React.createElement('div', { style:{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:20 } },
            [{l:'Trips',v:trips},{l:'Days',v:days},{l:'On Time',v:onTime+'/'+(pastRentals.length||0)}].map(function(s) {
                return React.createElement('div',{key:s.l,style:{background:'#f9f9f9',borderRadius:12,padding:'13px',textAlign:'center'}},
                    React.createElement('div',{style:{fontFamily:'serif',fontSize:18,fontWeight:800}},s.v),
                    React.createElement('div',{style:{color:'#888',fontSize:10,textTransform:'uppercase',letterSpacing:.8,marginTop:2}},s.l)); })),

        /* ── NO ACTIVE RENTAL MESSAGE ── */
        !activeRental && React.createElement('div', { style:{ textAlign:'center', padding:'30px 20px', background:'#f9f9f9', borderRadius:16, marginBottom:20 } },
            React.createElement('div', { style:{ fontSize:40, marginBottom:12 } }, '🚗'),
            React.createElement('div', { style:{ fontFamily:'serif', fontSize:18, fontWeight:700, marginBottom:8 } }, 'No active rental'),
            React.createElement('div', { style:{ color:'#888', fontSize:13, lineHeight:1.6 } }, 'Book a vehicle from the Fleet tab to see your active rental here.')),

        /* ── PAST TRIPS ── */
        pastRentals.length > 0 && React.createElement('div', null,
            React.createElement('div', { style:{ fontWeight:700, fontSize:14, marginBottom:12 } }, 'Past Trips'),
            React.createElement('div', { style:{ display:'flex', flexDirection:'column', gap:10 } },
                pastRentals.slice().reverse().map(function(r) {
                    return React.createElement('div', { key:r.id, style:{ background:'#f9f9f9', borderRadius:14, padding:'14px 16px' } },
                        React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4 } },
                            React.createElement('div', { style:{ fontWeight:700, fontSize:14 } }, r.carName||'Vehicle'),
                            React.createElement('span', { style:{ background: r.status==='returned'?'#dcfce7':'#f1f5f9', color: r.status==='returned'?'#166534':'#64748b', borderRadius:20, padding:'2px 9px', fontSize:10, fontWeight:700 } }, r.status||'completed')),
                        React.createElement('div', { style:{ color:'#888', fontSize:12 } }, r.start+' → '+r.end+' · '+(r.days||0)+' day'+(r.days!==1?'s':''))); }))));
}

function Profile({ myRentals }) {
    var u = window.FC_USER || {};
    var _ed = React.useState(false); var editing=_ed[0], setEditing=_ed[1];
    var _fm = React.useState({ phone:u.phone||'', address:u.address||'', dob:u.dob||'', license:u.license||'' });
    var form=_fm[0], setForm=_fm[1];
    var _sv = React.useState(false); var saving=_sv[0], setSaving=_sv[1];
    var _mg = React.useState(''); var msg=_mg[0], setMsg=_mg[1];
    function SFF(k,v){ setForm(function(p){ var n=Object.assign({},p); n[k]=v; return n; }); }

    // Trip stats
    var trips = myRentals.length;
    var totalDays = myRentals.reduce(function(a,r){ return a+(r.days||0); }, 0);
    var returned = myRentals.filter(function(r){ return r.status==='returned'; });
    var onTime   = returned.filter(function(r){ return !r.lateReturn; }).length;
    var damage   = myRentals.filter(function(r){ return r.damageFlagged; }).length;

    // Points system: base 0, +100 per trip, +50 on-time bonus, -150 damage
    var points = Math.max(0, trips*100 + onTime*50 - damage*150);

    // Tiers — hotel/credit-card style
    var TIERS = [
        { name:'Diamond',   min:1500, color:'#b9f2ff', grad:'linear-gradient(135deg,#89d4f5,#3a8ab7)', icon:'💎', perks:['Priority booking','Dedicated support','Free upgrades','VIP check-in'] },
        { name:'Platinum',  min:800,  color:'#e8e8f0', grad:'linear-gradient(135deg,#c0c0d0,#8888a0)', icon:'🪙', perks:['Early access to new cars','Loyalty rate discounts','Dedicated agent'] },
        { name:'Gold',      min:400,  color:'#f5c842', grad:'linear-gradient(135deg,#f5c842,#c8941a)', icon:'🥇', perks:['Skip the queue','Rental extensions priority','Gold member badge'] },
        { name:'Silver',    min:150,  color:'#c0c0c0', grad:'linear-gradient(135deg,#d0d0d0,#9a9aaa)', icon:'🥈', perks:['Member discounts','Early notifications','Profile badge'] },
        { name:'Member',    min:0,    color:'#c8a84b', grad:'linear-gradient(135deg,#c8a84b,#8a6820)', icon:'🚗', perks:['Access to all vehicles','Online booking','24/7 support'] },
    ];
    var tier = TIERS[0];
    for (var ti=0; ti<TIERS.length; ti++) { if (points >= TIERS[ti].min) { tier=TIERS[ti]; break; } }
    var nextTier = ti > 0 ? TIERS[ti-1] : null;
    var progress = nextTier ? Math.min(100, Math.round((points - tier.min) / (nextTier.min - tier.min) * 100)) : 100;

    var joined = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US',{month:'long',year:'numeric'}) : '';

    async function saveProfile() {
        setSaving(true);
        try {
            var token = localStorage.getItem('fc_auth_token');
            var r = await fetch('/api/auth/profile',{ method:'PUT', headers:{'Content-Type':'application/json','x-auth-token':token}, body:JSON.stringify(Object.assign({},form,{profileComplete:true})) });
            var data = await r.json();
            if (r.ok) { window.FC_USER=Object.assign({},u,data); localStorage.setItem('fc_auth_user',JSON.stringify(window.FC_USER)); setEditing(false); setMsg('Saved!'); setTimeout(function(){setMsg('');},2000); }
            else setMsg(data.error||'Error saving');
        } catch(e) { setMsg('Error saving'); }
        setSaving(false);
    }
    var INP = { width:'100%', border:'1px solid #e0e0e0', borderRadius:9, padding:'10px 13px', fontSize:13, outline:'none', boxSizing:'border-box', background:'#fff', marginBottom:10 };

    return React.createElement('div', { style:{ padding:'20px 20px 80px', maxWidth:480, margin:'0 auto' } },

        /* ── TIER CARD (hotel/credit-card style) ── */
        React.createElement('div', { style:{ background:tier.grad, borderRadius:20, padding:'24px 22px', marginBottom:16, position:'relative', overflow:'hidden', boxShadow:'0 8px 32px rgba(0,0,0,.18)' } },
            React.createElement('div', { style:{ position:'absolute', top:-20, right:-20, fontSize:80, opacity:.12, lineHeight:1 } }, tier.icon),
            React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 } },
                React.createElement('div', null,
                    React.createElement('div', { style:{ fontSize:10, letterSpacing:3, textTransform:'uppercase', color:'rgba(0,0,0,.5)', fontWeight:700, marginBottom:4 } }, 'Fleet Command'),
                    React.createElement('div', { style:{ fontFamily:'Georgia,serif', fontSize:24, fontWeight:800, color:'#000', lineHeight:1.1 } }, tier.name),
                    React.createElement('div', { style:{ fontSize:11, color:'rgba(0,0,0,.5)', marginTop:3 } }, u.name||'')),
                React.createElement('div', { style:{ textAlign:'right' } },
                    React.createElement('div', { style:{ fontSize:32, lineHeight:1 } }, tier.icon),
                    React.createElement('div', { style:{ fontFamily:'serif', fontSize:22, fontWeight:800, color:'#000', marginTop:4 } }, points.toLocaleString()),
                    React.createElement('div', { style:{ fontSize:10, color:'rgba(0,0,0,.5)', textTransform:'uppercase', letterSpacing:1 } }, 'points'))),
            /* Progress to next tier */
            nextTier && React.createElement('div', null,
                React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', marginBottom:5 } },
                    React.createElement('span', { style:{ fontSize:10, color:'rgba(0,0,0,.5)', fontWeight:600 } }, tier.name+' member'),
                    React.createElement('span', { style:{ fontSize:10, color:'rgba(0,0,0,.6)', fontWeight:700 } }, (nextTier.min-points).toLocaleString()+' pts to '+nextTier.name)),
                React.createElement('div', { style:{ height:5, background:'rgba(0,0,0,.15)', borderRadius:3, overflow:'hidden' } },
                    React.createElement('div', { style:{ height:'100%', width:progress+'%', background:'rgba(0,0,0,.4)', borderRadius:3, transition:'width .6s' } })))),

        /* ── TIER PERKS ── */
        React.createElement('div', { style:{ background:'#f9f9f9', borderRadius:14, padding:'14px 16px', marginBottom:14 } },
            React.createElement('div', { style:{ display:'flex', alignItems:'center', gap:8, marginBottom:10 } },
                React.createElement('span', { style:{ fontSize:16 } }, tier.icon),
                React.createElement('span', { style:{ fontWeight:700, fontSize:13 } }, tier.name+' Benefits')),
            tier.perks.map(function(p) {
                return React.createElement('div', { key:p, style:{ display:'flex', alignItems:'center', gap:8, marginBottom:6, fontSize:13 } },
                    React.createElement('span', { style:{ color:'#22c55e', fontWeight:700, fontSize:12 } }, '✓'),
                    React.createElement('span', { style:{ color:'#444' } }, p));
            })),

        /* ── TRIP STATS (no spent $) ── */
        React.createElement('div', { style:{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:14 } },
            [{l:'Trips',v:trips},{l:'Days',v:totalDays},{l:'On Time',v:(onTime||0)+'/'+(returned.length||0)}].map(function(s) {
                return React.createElement('div', { key:s.l, style:{ background:'#f9f9f9', borderRadius:12, padding:'12px 8px', textAlign:'center' } },
                    React.createElement('div', { style:{ fontFamily:'serif', fontSize:18, fontWeight:800 } }, s.v),
                    React.createElement('div', { style:{ color:'#888', fontSize:10, textTransform:'uppercase', letterSpacing:.8, marginTop:2 } }, s.l)); })),

        /* ── HOW TO EARN ── */
        React.createElement('div', { style:{ background:'#f9f9f9', borderRadius:14, padding:'14px 16px', marginBottom:14 } },
            React.createElement('div', { style:{ fontWeight:700, fontSize:13, marginBottom:10 } }, '⭐ How to Earn Points'),
            [['🚗','Complete a rental','+100 pts'],['⏰','Return on time','+50 pts'],['⭐','Referral bonus','+200 pts — coming soon'],['🎁','Milestone bonus','Extra pts at 5, 10, 25 trips']].map(function(r) {
                return React.createElement('div', { key:r[1], style:{ display:'flex', alignItems:'center', gap:10, marginBottom:8, fontSize:12 } },
                    React.createElement('span', { style:{ fontSize:16, width:22, textAlign:'center' } }, r[0]),
                    React.createElement('span', { style:{ flex:1, color:'#444' } }, r[1]),
                    React.createElement('span', { style:{ color:'#c8a84b', fontWeight:700 } }, r[2])); })),

        /* ── COMING SOON ── */
        React.createElement('div', { style:{ background:'linear-gradient(135deg,rgba(200,168,75,.1),rgba(200,168,75,.05))', border:'1px solid rgba(200,168,75,.25)', borderRadius:14, padding:'14px 16px', marginBottom:14 } },
            React.createElement('div', { style:{ fontWeight:700, fontSize:13, color:'#c8a84b', marginBottom:6 } }, '🎁 Rewards — Coming Soon'),
            React.createElement('div', { style:{ color:'rgba(200,168,75,.7)', fontSize:12, lineHeight:1.7 } }, 'Redeem points for free rental days, upgrades, and exclusive perks. Diamond members earn 2× points on every trip.')),

        /* ── ACCOUNT INFO ── */
        React.createElement('div', { style:{ background:'#f9f9f9', borderRadius:14, padding:'14px 16px', marginBottom:14 } },
            React.createElement('div', { style:{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 } },
                React.createElement('div', { style:{ fontWeight:700, fontSize:13 } }, 'Account Info'),
                React.createElement('button', { onClick:function(){setEditing(function(v){return !v;});},
                    style:{ background:'none', border:'1px solid #ddd', borderRadius:8, color:'#555', fontSize:12, padding:'5px 12px', cursor:'pointer' } },
                    editing?'Cancel':'✏️ Edit')),
            editing
                ? React.createElement('div', null,
                    [['Phone','phone','tel'],['Address','address','text'],['Date of Birth','dob','date'],["Driver's License",'license','text']].map(function(arr) {
                        return React.createElement('div', { key:arr[1] },
                            React.createElement('div', { style:{ color:'#888', fontSize:10, textTransform:'uppercase', letterSpacing:.8, marginBottom:4 } }, arr[0]),
                            React.createElement('input', { type:arr[2], value:form[arr[1]], onChange:function(e){ SFF(arr[1],e.target.value); }, style:INP })); }),
                    msg&&React.createElement('div',{style:{color:msg==='Saved!'?'#16a34a':'#e05c5c',fontSize:12,marginBottom:8}},msg),
                    React.createElement('button',{ onClick:saveProfile, disabled:saving,
                        style:{ width:'100%', background:saving?'#ccc':'#111', border:'none', borderRadius:10, color:'#fff', fontSize:14, fontWeight:700, padding:'12px', cursor:saving?'default':'pointer' }},
                        saving?'Saving…':'Save Changes'))
                : React.createElement('div', null,
                    [['Email',u.email],['Phone',u.phone],['Address',u.address],['DOB',u.dob],['License',u.license]].map(function(row) {
                        return row[1] ? React.createElement('div', { key:row[0], style:{ display:'flex', gap:10, alignItems:'center', marginBottom:8 } },
                            React.createElement('div', { style:{ color:'#888', fontSize:10, textTransform:'uppercase', letterSpacing:.5, width:64, flexShrink:0 } }, row[0]),
                            React.createElement('div', { style:{ fontWeight:600, fontSize:12 } }, row[1])) : null; })),
            joined&&React.createElement('div',{style:{color:'#aaa',fontSize:11,marginTop:8}},'Member since '+joined)));
}



// ── ONBOARDING WIZARD ─────────────────────────────────────────────────────────
function OnboardingWizard({ onComplete }) {
    var u = window.FC_USER || {};
    var _s = React.useState(0); var step=_s[0], setStep=_s[1];
    var _f = React.useState({ phone:'', address:'', dob:'', license:'' });
    var form=_f[0], setForm=_f[1];
    var _sv = React.useState(false); var saving=_sv[0], setSaving=_sv[1];
    function SF(k,v){setForm(function(p){var n=Object.assign({},p);n[k]=v;return n;});}
    var OSTEPS=[
        {emoji:'👋',title:'Welcome, '+(u.name?u.name.split(' ')[0]:'there')+'!',sub:'Set up your renter profile in under a minute.',field:null},
        {emoji:'📞',title:'Your phone number',sub:"We'll use this to coordinate your rentals.",field:'phone',type:'tel',ph:'+1 (305) 000-0000'},
        {emoji:'📍',title:'Your address',sub:'Home or preferred delivery address.',field:'address',type:'text',ph:'1234 Main St, Miami FL 33101'},
        {emoji:'🎂',title:'Date of birth',sub:'Required for rental agreements. Must be 25+.',field:'dob',type:'date',ph:''},
        {emoji:'🪪',title:"Driver's license",sub:'License number for identity verification.',field:'license',type:'text',ph:'FL-DL-0000000'},
        {emoji:'🎉',title:"You're all set!",sub:'Profile complete. Time to browse the fleet.',field:null},
    ];
    var cur=OSTEPS[step]; var isLast=step===OSTEPS.length-1; var canNext=!cur.field||!!form[cur.field];
    function onext(){
        if(isLast){setSaving(true);var tok=localStorage.getItem('fc_auth_token');
            fetch('/api/auth/profile',{method:'PUT',headers:{'Content-Type':'application/json','x-auth-token':tok},body:JSON.stringify(Object.assign({},form,{profileComplete:true}))})
            .then(function(r){return r.json();}).then(function(d){if(d.id){window.FC_USER=Object.assign({},u,d);localStorage.setItem('fc_auth_user',JSON.stringify(window.FC_USER));}setSaving(false);
            // Write dedicated flag so refresh doesn't re-show wizard
            try { localStorage.setItem('fc_profile_complete','true'); } catch(e) {}
            onComplete();})
            .catch(function(){
            setSaving(false);
            // Still mark complete locally even if server call failed
            try { localStorage.setItem('fc_profile_complete','true'); } catch(e) {}
            onComplete();});return;}
        setStep(function(s){return s+1;});
    }
    var prog=step/(OSTEPS.length-1);
    return React.createElement('div',{style:{minHeight:'100vh',background:'#fff',display:'flex',flexDirection:'column',fontFamily:'-apple-system,sans-serif',overflowX:'hidden'}},
        React.createElement('div',{style:{height:4,background:'#f0f0f0'}},React.createElement('div',{style:{height:'100%',width:(prog*100)+'%',background:'linear-gradient(90deg,#c8a84b,#f5d485)',transition:'width .4s'}})),
        React.createElement('div',{style:{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'40px 32px',maxWidth:440,width:'100%',margin:'0 auto',textAlign:'center'}},
            React.createElement('div',{style:{fontSize:72,marginBottom:20,lineHeight:1}},cur.emoji),
            React.createElement('h2',{style:{fontFamily:'Georgia,serif',fontSize:26,fontWeight:800,marginBottom:12,color:'#111',lineHeight:1.2}},cur.title),
            React.createElement('p',{style:{color:'#888',fontSize:15,lineHeight:1.6,marginBottom:28}},cur.sub),
            cur.field&&React.createElement('input',{type:cur.type,placeholder:cur.ph,value:form[cur.field],onChange:function(e){SF(cur.field,e.target.value);},autoFocus:true,
                style:{width:'100%',border:'2px solid '+(form[cur.field]?'#111':'#e0e0e0'),borderRadius:12,padding:'16px 18px',fontSize:16,outline:'none',boxSizing:'border-box',textAlign:'center',transition:'border .2s'}})),
        React.createElement('div',{style:{padding:'0 32px 40px',maxWidth:440,width:'100%',margin:'0 auto',display:'flex',flexDirection:'column',gap:12}},
            React.createElement('button',{onClick:onext,disabled:saving||(!canNext&&!isLast),
                style:{background:(canNext||isLast)&&!saving?'#111':'#e0e0e0',border:'none',borderRadius:12,color:(canNext||isLast)&&!saving?'#fff':'#aaa',fontSize:15,fontWeight:800,padding:'16px',cursor:(canNext||isLast)&&!saving?'pointer':'default'}},
                saving?'Saving...':isLast?'Start Browsing →':'Continue →'),
            !isLast&&React.createElement('button',{onClick:function(){step>0?setStep(function(s){return s-1;}):onComplete();},
                style:{background:'none',border:'none',color:'#aaa',fontSize:13,padding:'8px',cursor:'pointer'}},
                step===0?'Skip for now':'← Back')));
}

// ── INCIDENT / EMERGENCY MODAL ─────────────────────────────────────────────────
function IncidentModal({ rental, onClose }) {
    var _t=React.useState('tire'); var incType=_t[0], setType=_t[1];
    var _n=React.useState(''); var note=_n[0], setNote=_n[1];
    var _d=React.useState(false); var done=_d[0], setDone=_d[1];
    var _snd=React.useState(false); var sending=_snd[0], setSending=_snd[1];
    var ITYPES=[
        {v:'police',l:'👮 Police Stop',d:'Show rental docs to officer',em:true},
        {v:'tire',l:'🛞 Flat Tyre',d:'Request porter tyre help'},
        {v:'breakdown',l:'🔧 Breakdown',d:'Car stopped or will not start'},
        {v:'accident',l:'💥 Accident',d:'Collision or damage'},
        {v:'lockout',l:'🔑 Locked Out',d:'Keys locked inside'},
        {v:'service',l:'⚠️ Service Alert',d:'Dashboard warning light'},
        {v:'fuel',l:'⛽ Fuel Issue',d:'Out of fuel or wrong type'},
        {v:'other',l:'❓ Other',d:'Anything else'},
    ];
    var sel=ITYPES.find(function(t){return t.v===incType;})||ITYPES[1];
    function submit(){setSending(true);var tok=localStorage.getItem('fc_auth_token');
        fetch('/api/incidents',{method:'POST',headers:{'Content-Type':'application/json','x-auth-token':tok},
            body:JSON.stringify({rentalId:(rental||{}).id,carId:(rental||{}).carId,carName:(rental||{}).carName,
                clientName:(window.FC_USER||{}).name||'Customer',type:incType,note:note})})
        .then(function(){setDone(true);setSending(false);}).catch(function(){setSending(false);});}
    return React.createElement('div',{onClick:function(e){if(e.target===e.currentTarget)onClose();},
        style:{position:'fixed',inset:0,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'flex-end',justifyContent:'center',zIndex:500,backdropFilter:'blur(6px)'}},
        React.createElement('div',{style:{background:'#fff',borderRadius:'20px 20px 0 0',width:'100%',maxWidth:540,padding:'8px 20px 40px',maxHeight:'90vh',overflowY:'auto'}},
            React.createElement('div',{style:{display:'flex',justifyContent:'center',padding:'10px 0 8px'}},
                React.createElement('div',{style:{width:40,height:4,background:'#e0e0e0',borderRadius:2}})),
            React.createElement('div',{style:{textAlign:'center',marginBottom:16}},
                React.createElement('div',{style:{fontSize:28,marginBottom:4}},'🚨'),
                React.createElement('div',{style:{fontFamily:'serif',fontSize:20,fontWeight:700,marginBottom:3}},'Emergency & Support'),
                React.createElement('div',{style:{color:'#888',fontSize:13}},(rental||{}).carName||'')),
            done?React.createElement('div',{style:{textAlign:'center',padding:'20px 0'}},
                React.createElement('div',{style:{fontSize:48,marginBottom:12}},incType==='police'?'📋':'✅'),
                React.createElement('div',{style:{fontFamily:'serif',fontSize:18,fontWeight:700,marginBottom:8}},incType==='police'?'Documents Ready':'Report Submitted'),
                React.createElement('div',{style:{color:'#888',fontSize:13,marginBottom:14,lineHeight:1.6}},incType==='police'?'Show this screen to the officer. Our team has been alerted.':'Our team has been notified.'),
                incType==='police'&&React.createElement('div',{style:{background:'#f9f9f9',border:'1px solid #e0e0e0',borderRadius:12,padding:'16px',textAlign:'left',marginBottom:16}},
                    React.createElement('div',{style:{fontWeight:700,fontSize:11,letterSpacing:1,textTransform:'uppercase',color:'#333',marginBottom:10}},'Official Rental Documentation'),
                    [['Vehicle',(rental||{}).carName],['Authorized Driver',(window.FC_USER||{}).name],["Driver's License",(window.FC_USER||{}).license],['Rental Ref','#'+((rental||{}).id||'').toString().slice(-6)],['Status','Active Rental — Fully Authorized']].map(function(row){
                        return row[1]?React.createElement('div',{key:row[0],style:{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:12,borderBottom:'1px solid #f0f0f0',paddingBottom:5}},
                            React.createElement('span',{style:{color:'#888'}},row[0]),React.createElement('span',{style:{fontWeight:600}},row[1])):null;})),
                React.createElement('button',{onClick:onClose,style:{width:'100%',background:'#111',border:'none',borderRadius:12,color:'#fff',fontSize:14,fontWeight:700,padding:'13px',cursor:'pointer'}},'Done'))
            :React.createElement('div',null,
                React.createElement('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:12}},
                    ITYPES.map(function(t){return React.createElement('button',{key:t.v,onClick:function(){setType(t.v);},
                        style:{padding:'11px 10px',borderRadius:10,border:'1.5px solid '+(incType===t.v?(t.em?'#e05c5c':'#111'):'#e0e0e0'),
                            background:incType===t.v?(t.em?'rgba(224,92,92,.06)':'#f9f9f9'):'#fff',cursor:'pointer',textAlign:'left'}},
                        React.createElement('div',{style:{fontSize:12,fontWeight:incType===t.v?700:400,marginBottom:2,color:incType===t.v&&t.em?'#e05c5c':'#333'}},t.l),
                        React.createElement('div',{style:{color:'#aaa',fontSize:10}},t.d));})),
                sel.em&&React.createElement('div',{style:{background:'rgba(224,92,92,.06)',border:'1px solid rgba(224,92,92,.2)',borderRadius:9,padding:'9px 12px',marginBottom:10,fontSize:11,color:'#c0392b',lineHeight:1.5}},
                    'This will display your rental documents for the officer and alert our team.'),
                React.createElement('textarea',{value:note,onChange:function(e){setNote(e.target.value);},
                    placeholder:'Describe the situation and your current location...',rows:3,
                    style:{width:'100%',border:'1px solid #e0e0e0',borderRadius:10,padding:'11px 13px',fontSize:13,outline:'none',boxSizing:'border-box',resize:'vertical',marginBottom:12,lineHeight:1.5,fontFamily:'inherit'}}),
                React.createElement('button',{onClick:submit,disabled:sending,
                    style:{width:'100%',background:sending?'#e0e0e0':(sel.em?'#e05c5c':'#111'),border:'none',borderRadius:12,color:sending?'#aaa':'#fff',fontSize:14,fontWeight:700,padding:'13px',cursor:sending?'default':'pointer'}},
                    sending?'Sending...':(sel.em?'🚨 Show Documents & Alert Team':'🛞 Submit Report')))));
}

function App() {
    const [tab, setTab] = useState("home");
    const [viewing, setViewing] = useState(null);
    const [booking, setBooking] = useState(null);
    const [fleet, setFleet] = useState([]);
    // Always fetch fleet directly from server on mount (bypasses localStorage race)
    useEffect(function() {
        function loadFleet() {
            fetch('/api/fleet', { cache: 'no-store' })
                .then(function(r) { return r.ok ? r.json() : []; })
                .then(function(cars) {
                    if (cars && cars.length > 0) {
                        setFleet(cars);
                        try { localStorage.setItem('fc_cars', JSON.stringify(cars)); } catch(e) {}
                    } else {
                        // Fallback: load from localStorage if server has no cars (cold-start)
                        try {
                            var stored = JSON.parse(localStorage.getItem('fc_cars') || 'null');
                            if(Array.isArray(stored) && stored.length > 0) setFleet(stored);
                        } catch(e){}
                    }
                })
                .catch(function() {
                    // Network error: try localStorage fallback
                    try {
                        var stored = JSON.parse(localStorage.getItem('fc_cars') || 'null');
                        if(Array.isArray(stored) && stored.length > 0) setFleet(stored);
                    } catch(e){}
                });
        }
        loadFleet();
        // Re-fetch when server broadcasts a change
        try {
            var bc = new BroadcastChannel('fc_sync');
            bc.onmessage = function(e) {
                if (e.data && e.data.key === 'fc_cars') {
                    setFleet(e.data.next || []);
                }
            };
            return function() { bc.close(); };
        } catch(ex) {}
    }, []);
    // Check profileComplete from FC_USER OR a dedicated localStorage flag
    // The dedicated flag survives server cold-starts (Vercel resets in-memory data)
    const [onboarded, setOnboarded] = useState(function() {
        try {
            // First check dedicated flag (most reliable)
            if (localStorage.getItem('fc_profile_complete') === 'true') return true;
            // Fallback: check FC_USER object
            return !!(window.FC_USER && window.FC_USER.profileComplete);
        } catch(e) { return false; }
    });
    const [incidentRental, setIncidentRental] = useState(null);
    // If FC_USER gets updated with profileComplete=true (e.g. after auth revalidation),
    // dismiss the wizard without requiring a refresh
    useEffect(function() {
        function checkProfile() {
            try {
                var u = JSON.parse(localStorage.getItem('fc_auth_user')||'null');
                if ((u && u.profileComplete) || localStorage.getItem('fc_profile_complete')==='true') {
                    setOnboarded(true);
                }
            } catch(e) {}
        }
        // Check once on mount (catches the case where auth.js already updated FC_USER)
        setTimeout(checkProfile, 1000);
        // Also listen for storage changes (auth.js writes fc_auth_user after revalidation)
        window.addEventListener('storage', checkProfile);
        return function() { window.removeEventListener('storage', checkProfile); };
    }, []);
    const [myRentals, setMyRentals] = useState([]);
    // Load this user's rentals from server (user-specific, not shared)
    useEffect(function() {
        var tok = localStorage.getItem("fc_auth_token");
        if (!tok) return;
        // Sync profileComplete flag to localStorage on every load
        if (window.FC_USER && window.FC_USER.profileComplete) {
            try { localStorage.setItem('fc_profile_complete','true'); } catch(e) {}
        }
        fetch("/api/rentals", { headers: { "x-auth-token": tok }, cache: "no-store" })
            .then(function(r){ return r.ok ? r.json() : []; })
            .then(function(d){
                if (Array.isArray(d) && d.length > 0) {
                    setMyRentals(d);
                    try { localStorage.setItem('fc_bookings', JSON.stringify(d)); } catch(e){}
                } else {
                    // Fallback: load from localStorage if server has no bookings (cold-start)
                    try {
                        var stored = JSON.parse(localStorage.getItem('fc_bookings') || 'null');
                        if(Array.isArray(stored) && stored.length > 0) setMyRentals(stored);
                    } catch(e){}
                }
            })
            .catch(function(){
                // Network error: try localStorage fallback
                try {
                    var stored = JSON.parse(localStorage.getItem('fc_bookings') || 'null');
                    if(Array.isArray(stored) && stored.length > 0) setMyRentals(stored);
                } catch(e){}
            });
        // Listen for booking status updates
        try {
            var bc = new BroadcastChannel("fc_sync");
            bc.onmessage = function(e) {
                if (e.data && e.data.key === "fc_booking_updated") {
                    var updated = e.data.value;
                    var u = window.FC_USER || {};
                    if (String(updated.clientId) === String(u.id) || updated.clientEmail === u.email) {
                        setMyRentals(function(p) { return p.map(function(r){ return r.id===updated.id?updated:r; }); });
                        // Add if new
                        setMyRentals(function(p) {
                            if (p.find(function(r){ return r.id===updated.id; })) return p;
                            return [...p, updated];
                        });
                    }
                }
                if (e.data && e.data.key === "fc_booking_created") {
                    var created = e.data.value;
                    var u2 = window.FC_USER || {};
                    if (String(created.clientId) === String(u2.id) || created.clientEmail === u2.email) {
                        setMyRentals(function(p) {
                            if (p.find(function(r){ return r.id===created.id; })) return p;
                            return [...p, created];
                        });
                    }
                }
            };
            return function(){ bc.close(); };
        } catch(ex){}
    }, []);
    const activeCount = myRentals.filter(r => r.status === "active").length;
    function handleBook(car, prefill) { setBooking({ car, prefill }); setViewing(null); }
    function handleConfirm(data) {
        var tok = localStorage.getItem('fc_auth_token');
        var u   = window.FC_USER || {};
        // POST booking directly — customer books for themselves
        fetch('/api/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': tok },
            body: JSON.stringify({
                carId:        data.car.id,
                carName:      data.car.name,
                start:        data.start,
                end:          data.end,
                days:         data.days,
                pubRate:      data.car.pubRate || 0,
                depositAmount:data.car.deposit || 0,
                deliveryMode: data.delivery ? 'delivery' : 'self',
                notes:        data.notes || '',
            })
        }).then(function(r) {
            if (!r.ok) throw new Error('Booking failed with status ' + r.status);
            return r.json();
        }).then(function(booking) {
              if (booking && booking.id) {
                  // Add to local trips AND save to localStorage
                  var updatedRentals = [booking, ...myRentals];
                  setMyRentals(updatedRentals);
                  try { localStorage.setItem('fc_bookings', JSON.stringify(updatedRentals)); } catch(e){}
                  // Switch to trips tab so customer sees their booking
                  setTab('trips');
                  setBooking(null);
              } else {
                  throw new Error('Invalid booking response');
              }
          })
          .catch(function(err) {
              console.error('Booking failed:', err);
              alert('Booking could not be saved: ' + (err.message||'Unknown error') + '. Please try again.');
              setBooking(null);
          });
    }
    if (!onboarded) return React.createElement(OnboardingWizard, { onComplete: function() { try { localStorage.setItem('fc_profile_complete','true'); } catch(e){} setOnboarded(true); } });
    if (viewing && !booking)
        return (React.createElement("div", { style: { minHeight: "100vh", background: "#fff", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#111" } },
            React.createElement("style", null, CSS),
            React.createElement(ListingPage, { car: fleet.find(c => c.id === viewing.id) || viewing, myRentals: myRentals, onBack: () => setViewing(null), onBook: handleBook }),
            incidentRental && React.createElement(IncidentModal, { rental: incidentRental, onClose: function() { setIncidentRental(null); } }),
    booking && React.createElement(BookingModal, { car: booking.car, prefill: booking.prefill, onConfirm: handleConfirm, onClose: () => setBooking(null) })));
    return (React.createElement("div", { style: { minHeight: "100vh", overflowX: "hidden", background: tab === "home" ? "#fff" : "#fafafa", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#111", paddingBottom: 72 } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { height: 52, borderBottom: "1px solid #efefef", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", position: "sticky", top: 0, background: "rgba(255,255,255,.95)", backdropFilter: "blur(8px)", zIndex: 50 } },
            React.createElement("div", { style: { fontFamily: "serif", fontSize: 17, fontWeight: 800, letterSpacing: "-0.5px" } }, "Fleet Command"),
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
                activeCount > 0 && React.createElement("div", { style: { background: "#fff8e1", border: "1px solid #fde68a", borderRadius: 20, padding: "3px 11px", color: "#92400e", fontSize: 11, fontWeight: 600 } },
                    "\u23F0 ",
                    activeCount,
                    " active rental",
                    activeCount > 1 ? "s" : ""),
                window.FC_AvatarMenu ? React.createElement(window.FC_AvatarMenu) : React.createElement("div", { style: { width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#667eea,#764ba2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 } }, "\uD83D\uDC64"))),
        tab === "home" && React.createElement(HomePage, { cars: fleet, myRentals: myRentals, onView: setViewing, onBook: handleBook, onSwitchTab: setTab }),
        tab === "trips" && React.createElement(MyTrips, { myRentals: myRentals, setMyRentals: setMyRentals, fleet: fleet, setIncidentRental: setIncidentRental }),
        tab === "profile" && React.createElement(Profile, { myRentals: myRentals }),
        incidentRental && React.createElement(IncidentModal, { rental: incidentRental, onClose: function() { setIncidentRental(null); } }),
    booking && React.createElement(BookingModal, { car: booking.car, prefill: booking.prefill, onConfirm: handleConfirm, onClose: () => setBooking(null) }),
        React.createElement("div", { style: { position: "fixed", bottom: 0, left: 0, right: 0, background: "rgba(255,255,255,.97)", borderTop: "1px solid #efefef", height: 62, display: "flex", alignItems: "center", justifyContent: "space-around", backdropFilter: "blur(8px)", zIndex: 50, paddingBottom: "env(safe-area-inset-bottom)" } }, [["home", "🏠", "Home"], ["trips", "🚗", "My Trips"], ["profile", "👤", "Profile"]].map(([k, ic, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "none", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "pointer", padding: "6px 16px", position: "relative" } },
            k === "trips" && activeCount > 0 && React.createElement("div", { style: { position: "absolute", top: 4, right: 10, width: 8, height: 8, borderRadius: "50%", background: "#f5a623" } }),
            React.createElement("span", { style: { fontSize: 20 } }, ic),
            React.createElement("span", { style: { fontSize: 10, fontWeight: tab === k ? 700 : 400, color: tab === k ? "#111" : "#aaa" } }, l)))))));
}

const _root = ReactDOM.createRoot(document.getElementById("root"));
_root.render(React.createElement(App));
