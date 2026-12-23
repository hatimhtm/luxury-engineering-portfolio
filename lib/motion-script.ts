// The key that remembers what a visitor chose at the foot of the page: "on" plays everything, "off" keeps the site still.
export const MOTION_KEY = "motion-choice";

/**
 * Runs before paint and settles, without asking anyone, whether the site moves. Windows, Android and Linux switch animations off for
 * speed, for a remote screen or to save the battery: there the site plays, drawn as finely as the device can keep up with. On an iPhone or
 * a Mac it is only ever switched off for comfort: there the site keeps still. From then on every question about motion, in the scripts and
 * in the styles, gets the same answer.
 */
export const motionScript = `(function() {
    try {
        var ask = /\\(\\s*prefers-reduced-motion\\s*(?::\\s*([a-z-]+)\\s*)?\\)/g, real = window.matchMedia.bind(window), choice = localStorage.getItem("${MOTION_KEY}");
        if (choice !== "on" && choice !== "off") { if (!real("(prefers-reduced-motion: reduce)").matches || /Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent)) return; choice = "on"; }
        var answer = function(q) { return q.replace(ask, function(all, v) { return (v === "no-preference") === (choice === "on") ? "(min-width: 0px)" : "(max-width: 0px)"; }); };
        window.matchMedia = function(q) { return real(answer(String(q))); };
        var walk = function(list) { for (var i = 0; i < list.length; i++) { var r = list[i]; if (r.media && r.media.mediaText.indexOf("reduced-motion") > -1) r.media.mediaText = answer(r.media.mediaText); if (r.cssRules) walk(r.cssRules); } };
        var all = window.__motion = function() { for (var i = 0; i < document.styleSheets.length; i++) { try { walk(document.styleSheets[i].cssRules); } catch (e) {} } };
        new MutationObserver(function(l) { l.forEach(function(m) { m.addedNodes.forEach(function(n) { if (n.nodeName === "STYLE") all(); else if (n.nodeName === "LINK" && n.rel === "stylesheet") n.addEventListener("load", all); }); }); }).observe(document.head, { childList: true });
    } catch (e) {}
})()`;

/** Stands first in the body, where the browser waits for the styles above it: they are answered before anything is drawn. */
export const motionStyles = "window.__motion&&window.__motion()";
