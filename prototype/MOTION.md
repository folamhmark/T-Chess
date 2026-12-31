# Анимации Т в «Шахматах 2.0»

В [motion.js](motion.js) хранятся кривые из руководства Т. Используйте их для новых экранов и при изменении существующих переходов. Для быстрых анимаций `fast` и `fastest` всегда выбирайте **Productive**.

## Кривые

| Токен | Значение CSS |
| --- | --- |
| `productive-standard` | `cubic-bezier(0.2, 0, 0.4, 0.9)` |
| `productive-entrance` | `cubic-bezier(0, 0, 0.4, 0.9)` |
| `productive-exit` | `cubic-bezier(0.2, 0, 1, 1)` |
| `expressive-standard` | `cubic-bezier(0.4, 0.1, 0.2, 1)` |
| `expressive-entrance` | `cubic-bezier(0.35, 1.3, 0.25, 1)` |
| `expressive-exit` | `cubic-bezier(0.4, 0, 1, 1)` |

Productive плавно меняет скорость. Expressive даёт более резкий разгон и торможение. У `expressive-entrance` есть небольшой отскок за конечную позицию.

## Длительность и переходы

В руководстве интервалы заданы именами. Для прототипа при скорости 1× выбраны `fastest` 100 мс, `fast` 160 мс, `moderate` 260 мс и `slow` 420 мс. Для малого `slide-out` в руководстве прямо указаны 200 мс.

Макропереход меняет крупный элемент, например нижнюю шторку. Микропереход показывает локальную перемену, например появление галочки в календаре.

| Шаблон | Макро | Микро |
| --- | --- | --- |
| `fade-in`, прозрачность 0 → 1 | `moderate` · `productive-standard` | `fast` · `productive-standard` |
| `fade-out`, прозрачность 1 → 0 | `moderate` · `productive-standard` | `fast` · `productive-standard` |
| `slide-in`, въезд | `slow` · `expressive-entrance` | `moderate` · `productive-entrance` |
| `slide-out`, выезд | `moderate` · `expressive-exit` | 200 мс · `productive-exit` |
| `expand`, увеличение ширины или высоты | `slow` · `expressive-standard` | `moderate` · `productive-standard` |
| `collapse`, уменьшение высоты | `moderate` · `expressive-exit` | `fast` · `productive-exit` |
| `fade-in-scale`, прозрачность 0 → 1 | масштаб 0,8 → 1 · `moderate` · `productive-standard` | масштаб 0,9 → 1 · `fast` · `productive-entrance` |
| `fade-out-scale`, прозрачность 1 → 0 | масштаб 1 → 0,8 · `moderate` · `productive-standard` | масштаб 1 → 0,9 · `fast` · `productive-standard` |

## В коде

Вызовите `installMotion()` один раз при запуске. Для JavaScript передавайте в `animate` исходную длительность в миллисекундах. Для CSS учитывайте множитель скорости панели. При включённом «Уменьшении движения» сразу показывайте итоговое состояние.

```js
animate(mark, [
  { opacity: 0, transform: 'scale(0.9)' },
  { opacity: 1, transform: 'scale(1)' },
], time.fast, { easing: curve.productiveEntrance });
```

```css
.day-label {
  transition: opacity calc(var(--fast) * var(--factor)) var(--productive-standard);
}
```
