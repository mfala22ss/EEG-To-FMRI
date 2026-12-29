/* Motion here only decorates. Every value, link and caption is in the HTML and visible without this file. */
(() => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const M = window.Motion;
  const wrap = document.querySelector(".mapwrap");
  const cross = document.querySelector(".cross");
  const read = document.querySelector(".read");
  const start = wrap.querySelector("td[data-start]");
  let current = start;

  function place(cell, jump) {
    current = cell;
    const w = wrap.getBoundingClientRect();
    const c = cell.getBoundingClientRect();
    const to = { x: c.left - w.left - 2, y: c.top - w.top - 2 };
    cross.style.width = `${c.width + 4}px`;
    cross.style.height = `${c.height + 4}px`;
    if (jump || still || !M) cross.style.transform = `translate(${to.x}px, ${to.y}px)`;
    else M.animate(cross, to, { type: "spring", stiffness: 420, damping: 32 });
    const { band, delay, r, n } = cell.dataset;
    read.innerHTML = `<span><b>${band} Hz</b></span><span>fMRI <b>${delay} s</b> later</span><span>r = <b>${r}</b></span><span>positive in <b>${n}</b> of 29 scans</span>`;
  }
  wrap.addEventListener("pointerover", (e) => { const td = e.target.closest("td"); if (td) place(td); });
  wrap.addEventListener("click", (e) => { const td = e.target.closest("td"); if (td) place(td); });
  wrap.addEventListener("pointerleave", () => place(start));
  window.addEventListener("resize", () => place(current, true));
  place(start, true);
  document.fonts?.ready.then(() => place(current, true));

  if (still || !M) return;
  // The map fills in from left to right, in the order the seconds pass.
  wrap.querySelectorAll("tbody tr").forEach((row) => {
    M.animate(row.querySelectorAll("td"), { scale: [0.7, 1] }, { type: "spring", stiffness: 260, damping: 18, delay: M.stagger(0.035) });
  });
  M.scroll(M.animate("#progress", { scaleX: [0, 1] }, { ease: "linear" }));
  document.querySelectorAll(".film a, .cover").forEach((el) => {
    const lift = el.classList.contains("cover") ? 1.012 : 1.05;
    el.addEventListener("pointerenter", () => M.animate(el, { scale: lift, y: -3 }, { type: "spring", stiffness: 380, damping: 22 }));
    el.addEventListener("pointerleave", () => M.animate(el, { scale: 1, y: 0 }, { type: "spring", stiffness: 380, damping: 26 }));
  });
  document.querySelectorAll(".btn").forEach((el) => {
    el.addEventListener("pointerdown", () => M.animate(el, { scale: 0.96 }, { duration: 0.08 }));
    ["pointerup", "pointerleave"].forEach((t) => el.addEventListener(t, () => M.animate(el, { scale: 1 }, { type: "spring", stiffness: 500, damping: 20 })));
  });
  document.querySelectorAll(".film").forEach((strip) => {
    M.inView(strip, () => { M.animate(strip.querySelectorAll("li"), { x: [36, 0] }, { type: "spring", stiffness: 170, damping: 22, delay: M.stagger(0.03) }); }, { amount: 0.3 });
  });
})();
