const preview = document.querySelector("iframe");
const motionControl = document.querySelector(".motion-control");
const prototypeUrl = new URL(".", window.location.href);
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let background;

function needsMotionOverride() {
  return motionPreference.matches && !background.hasAttribute("data-motion-override");
}

function updateMotionControl() {
  if (!background || background.hidden) return;
  if (needsMotionOverride()) {
    motionControl.textContent = "Включить анимацию";
    return;
  }
  motionControl.textContent = background.hasAttribute("data-paused")
    ? "Продолжить анимацию"
    : "Пауза анимации";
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
  stylesheet.href = new URL("motion.css?v=figma-sync", prototypeUrl);

  background = game.createElement("div");
  background.className = "blobs";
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
