const preview = document.querySelector("iframe");
const motionControl = document.querySelector(".motion-control");
const prototypeUrl = new URL(".", window.location.href);
let background;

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
  stylesheet.href = new URL("motion.css", prototypeUrl);

  background = game.createElement("div");
  background.className = "blobs";
  background.hidden = true;
  background.setAttribute("aria-hidden", "true");

  for (const [number, asset] of [[1, "blob-one.svg"], [2, "blob-two.svg"]]) {
    const blob = game.createElement("div");
    blob.className = "blob";
    blob.dataset.layer = `Blobs-Anim-${number}`;

    const image = game.createElement("img");
    image.src = new URL(`assets/${asset}`, prototypeUrl);
    image.alt = "";
    image.draggable = false;
    blob.append(image);
    background.append(blob);
  }

  const mountedBackground = background;
  stylesheet.addEventListener("load", () => {
    if (background !== mountedBackground) return;
    background.hidden = false;
    motionControl.textContent = "Пауза анимации";
    motionControl.hidden = false;
  }, { once: true });
  screen.prepend(background);
  game.head.append(stylesheet);
}

preview.addEventListener("load", mountAnimation);
if (preview.contentDocument?.readyState === "complete") mountAnimation();

motionControl.addEventListener("click", () => {
  const paused = background.toggleAttribute("data-paused");
  motionControl.textContent = paused ? "Продолжить анимацию" : "Пауза анимации";
});
