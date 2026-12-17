"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const nav = $("#navigation");
const links = all("#navigation a");
const sections = links.map(link => $(link.hash));

function setMenu(open) {
  nav.classList.toggle("open", open);
  $("#menu").setAttribute("aria-expanded", open);
  $("#menu").setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}

$("#menu").onclick = () => setMenu(!nav.classList.contains("open"));
document.addEventListener("click", event => {
  if (!event.target.closest("#menu") && nav.classList.contains("open")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    $("#menu").focus();
  }
});

function trackSection() {
  const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 3;
  const section = atEnd ? sections.at(-1) :
    sections.filter(item => item.getBoundingClientRect().top <= 120).at(-1);
  if (!section || nav.querySelector("[aria-current]").hash === "#" + section.id) return;
  links.forEach(link => {
    if (link.hash === "#" + section.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", trackSection, {passive: true});
window.addEventListener("resize", trackSection);
trackSection();

const scenes = all(".thumbnails button");
const inputs = all(".scene-input");
const predictions = all(".scene-mask");
let selected = 0;
function showScene(index) {
  selected = (index + scenes.length) % scenes.length;
  const current = scenes[selected];
  scenes.forEach(button => button.setAttribute("aria-pressed", button === current));
  inputs.forEach(img => img.src = current.querySelector("img").src);
  inputs[0].alt = current.title;
  predictions.forEach(img => img.src = "assets/prediction-" + (selected + 1) + ".png");
  $("#scene-status").textContent = (selected + 1) + " of " + scenes.length + ". " + current.title;
}
scenes.forEach((button, index) => button.onclick = () => showScene(index));
$("#prev").onclick = () => showScene(selected - 1);
$("#next").onclick = () => showScene(selected + 1);
$(".selector").onkeydown = event => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  showScene(selected + (event.key === "ArrowLeft" ? -1 : 1));
  if (scenes.includes(event.target)) scenes[selected].focus();
};

const diagram = $("#diagram");
const caption = $("#diagram-caption");
const diagrams = {
  1: {
    alt: "Task-conditioned segmentation compared with MAD",
    text: "<p><strong>(a)</strong> Task-conditioned segmentation produces attribute-specific masks under a predefined SOD or COD task. The two masks illustrate outputs obtained under different task conditions.</p><p><strong>(b)</strong> MAD first obtains task-agnostic foreground masks and then assigns salient or camouflaged attributes using image context and labeled references.</p>"
  },
  2: {alt: diagram.alt, text: caption.innerHTML},
  3: {
    alt: "Reference bank construction and relation-guided prompting",
    text: "<p><strong>(a) Reference bank construction.</strong> The constructed reference bank contains rich features derived from the object, local context, and background.</p><p><strong>(b) Relation-guided prompting.</strong> A local window slides across the feature map to match the center feature, surrounding context, and their relationship against the bank. The matching scores form a spatial response map, which is used to generate box prompts and point prompts for SAM 3.</p>"
  }
};

all(".switch").forEach(group => {
  const options = Array.from(group.querySelectorAll("button"));
  options.forEach(button => button.onclick = () => {
    options.forEach(item => {
      item.setAttribute("aria-pressed", item === button);
      const id = item.getAttribute("aria-controls");
      if (id) document.getElementById(id).hidden = item !== button;
    });
    const figure = button.dataset.figure;
    if (figure) {
      diagram.src = "assets/fig-" + figure + ".png";
      diagram.alt = diagrams[figure].alt;
      caption.innerHTML = diagrams[figure].text;
    }
    trackSection();
  });
});

const modal = $("#lightbox");
const viewport = $(".magnifier");
const enlarged = $(".magnifier img");
let level;
function setZoom(next) {
  level = next;
  const x = (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth;
  const y = (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight;
  enlarged.style.width = (100 * Math.pow(1.55, level)) + "%";
  viewport.scrollLeft = x * viewport.scrollWidth - viewport.clientWidth / 2;
  viewport.scrollTop = y * viewport.scrollHeight - viewport.clientHeight / 2;
  $("#reduce").disabled = level === 0;
  $("#enlarge").disabled = level === 5;
}
all(".zoom").forEach(button => button.onclick = () => {
  const image = button.querySelector("img");
  enlarged.src = image.src;
  enlarged.alt = image.alt;
  modal.showModal();
  setZoom(0);
  viewport.scrollTo(0, 0);
});
$("#enlarge").onclick = () => setZoom(level + 1);
$("#reduce").onclick = () => setZoom(level - 1);
$("#close").onclick = () => modal.close();
modal.onclick = event => { if (event.target === modal) modal.close(); };

let noticeTimer;
$("#copy").onclick = async () => {
  const bib = $("#bib");
  let copied;
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copied = true;
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(bib);
    copied = document.execCommand("copy");
    if (copied) selection.removeAllRanges();
  }
  $("#copy").classList.toggle("done", copied);
  $("#notice").textContent = copied ? "Copied" : "Citation selected";
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    $("#copy").classList.remove("done");
    $("#notice").textContent = "";
  }, 2300);
};
