const preview = document.querySelector("iframe");
const motionControl = document.querySelector(".motion-control");
const variants = document.querySelectorAll("nav [data-variant]");
const prototypeUrl = new URL(".", window.location.href);
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const requestedVariant = new URLSearchParams(location.search).get("variant");
let variant = Array.from(variants).some(link => link.dataset.variant === requestedVariant)
  ? requestedVariant : "glide";
let background;

function showVariant() {
  for (const link of variants) {
    if (link.dataset.variant === variant) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  if (background) background.dataset.variant = variant;
}

for (const link of variants) {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    variant = link.dataset.variant;
    history.replaceState(null, "", link.href);
    showVariant();
  });
}
showVariant();

function needsMotionOverride() {
  return motionPreference.matches && !background.hasAttribute("data-motion-override");
}

function updateMotionControl() {
  if (!background || background.hidden) return;
  const paused = background.hasAttribute("data-paused");
  const start = needsMotionOverride();
  motionControl.dataset.action = start || paused ? "play" : "pause";
  motionControl.textContent = start || paused ? "Пуск" : "Пауза";
  const label = paused ? "Продолжить анимацию" : "Пауза анимации";
  motionControl.setAttribute("aria-label", start ? "Включить анимацию" : label);
}

function mountAnimation() {
  const game = preview.contentDocument;
  const screen = game?.querySelector(".game-screen");
  if (!screen) {
    background = undefined;
    motionControl.hidden = true;
    return;
  }
  if (background?.ownerDocument === game) return;

  const stylesheet = game.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("motion.css?v=clouds", prototypeUrl);

  background = game.createElement("div");
  background.className = "blobs";
  background.dataset.variant = variant;
  background.hidden = true;
  background.setAttribute("aria-hidden", "true");

  for (const [number, asset] of [[2, "blob-two.svg"], [1, "blob-one.svg"]]) {
    const blob = game.createElement("div");
    blob.className = "blob";
    blob.dataset.layer = `Blobs-Anim-${number}`;

    const image = game.createElement("img");
    image.src = new URL(`assets/${asset}?v=figma-sync`, prototypeUrl);
    image.alt = "";
    image.draggable = false;
    blob.append(image);
    background.append(blob);
  }

  for (const depth of ["far", "middle", "near"]) {
    const cloud = game.createElement("div");
    cloud.className = "cloud";
    cloud.dataset.depth = depth;
    background.append(cloud);
  }

  const mountedBackground = background;
  stylesheet.addEventListener("load", () => {
    if (background !== mountedBackground) return;
    background.hidden = false;
    updateMotionControl();
    motionControl.hidden = false;
  }, { once: true });
  screen.prepend(background);
  game.head.append(stylesheet);
}

preview.addEventListener("load", mountAnimation);
if (preview.contentDocument?.readyState === "complete") mountAnimation();

motionControl.addEventListener("click", () => {
  if (needsMotionOverride()) {
    background.setAttribute("data-motion-override", "");
    background.removeAttribute("data-paused");
  } else {
    background.toggleAttribute("data-paused");
  }
  updateMotionControl();
});

motionPreference.addEventListener("change", () => {
  background?.removeAttribute("data-motion-override");
  updateMotionControl();
});
