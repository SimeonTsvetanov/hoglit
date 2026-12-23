# Our changes to foliate-js

Fifteen changes in 27 places. W1-02 tried them on a real phone; the numbers behind them stand in
`docs/adr/002-how-a-page-of-a-book-is-shown.md`. Each change has a name, a reason, and what it takes away (`-`) and puts in
(`+`). `pnpm copied:write` makes them from top to bottom in the untouched files of `original/`, and writes the result beside
this document. A test fails when a file there is anything else.

**To change something,** edit or add a place here, then run `pnpm copied:write`. A place is a `diff` of whole lines, each
with its sign in front: `-`, `+`, or a space for a line that stays. The lines that stay and those that go have to stand in
the file exactly once at that moment: take a neighbour with you when they do not. No line numbers have to be kept right.

## paginator.js

### no-scripts-in-frame

A book may not run a script. The engine lets it, because in WebKit a tap in a frame without scripts did not arrive
(WebKit bug 218086). The attribute `frame-scripts`, set on the paginator before a chapter is shown, brings the old
behaviour back, to try the other walls alone. Nothing that ships may set it.

```diff
-        // `allow-scripts` is needed for events because of WebKit bug
+        // without `allow-scripts`, a tap may not arrive because of WebKit bug
         // https://bugs.webkit.org/show_bug.cgi?id=218086
-        this.#iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts')
+        this.#iframe.setAttribute('sandbox', container.hasAttribute('frame-scripts')
+            ? 'allow-same-origin allow-scripts' : 'allow-same-origin')
         this.#iframe.setAttribute('scrolling', 'no')
```

### empty-frame

Our policy lets no frame load an address. So the frame starts as an empty page inside ours, which gives it our policy, and
`engine.pages` puts the cleaned chapter into it. `src` is still handed around, and nobody loads it.

```diff
             }, { once: true })
-            this.#iframe.src = src
+            this.#iframe.srcdoc = '<!doctype html><title>.</title><body></body>'
         })
```

### own-style-as-sheet

The policy forbids a `<style>` in the page. The engine's own style becomes a style sheet made by script. Here its text
begins:

```diff
         super()
-        this.#root.innerHTML = `<style>
+        const ownStyle = new CSSStyleSheet()
+        ownStyle.replaceSync(`
         :host {
```

Here it ends, and the sheet is used:

```diff
         }
-        </style>
+        `)
+        this.#root.adoptedStyleSheets = [ownStyle]
+        this.#root.innerHTML = `
         <div id="top">
```

### chapter-styles-as-sheets

The same inside the chapter. The styles of the reader become two sheets, one before and one after those of the book, so
that he can both suggest and insist. The book's own come in between: `doc.setBookSheets(sheets)` takes them.

```diff
             const afterLoad = doc => {
-                if (doc.head) {
-                    const $styleBefore = doc.createElement('style')
-                    doc.head.prepend($styleBefore)
-                    const $style = doc.createElement('style')
-                    doc.head.append($style)
-                    this.#styleMap.set(doc, [$styleBefore, $style])
-                }
+                const { CSSStyleSheet: Sheet } = doc.defaultView
+                const before = new Sheet()
+                const after = new Sheet()
+                this.#styleMap.set(doc, [before, after])
+                doc.setBookSheets = sheets => doc.adoptedStyleSheets = [before, ...sheets, after]
+                doc.setBookSheets([])
                 onLoad?.({ doc, index })
```

### set-styles-as-sheets

The same for `setStyles`, which now writes into those two sheets.

```diff
             const [beforeStyle, style] = styles
-            $beforeStyle.textContent = beforeStyle
-            $style.textContent = style
-        } else $style.textContent = styles
+            $beforeStyle.replaceSync(beforeStyle)
+            $style.replaceSync(style)
+        } else $style.replaceSync(styles ?? '')

```

### quiet-after-the-end

The engine plans work for the next frame, and for the moment when the fonts are there. It did that work even when the book
had been closed in between, or the next chapter asked for, and failed each time. The background of the page:

```diff
         requestAnimationFrame(() =>
-            this.#background.style.background = getBackground(this.#view.document))
+            this.#view?.document?.body && (this.#background.style.background = getBackground(this.#view.document)))

```

The fonts:

```diff
         // needed because the resize observer doesn't work in Firefox
-        this.#view?.document?.fonts?.ready?.then(() => this.#view.expand())
+        this.#view?.document?.fonts?.ready?.then(() => this.#view?.expand())
     }
```

And the layout inside the frame of one chapter:

```diff
     expand() {
+        if (!this.document?.documentElement) return
         const { documentElement } = this.document
```

### wait-for-the-chapter

A new size while a chapter was on its way laid out a frame that was still empty: an error, or a `relocate` for a page
without text. Now it waits, and nothing is lost, because a chapter is laid out anyway when it is there. A view knows that
it is loaded:

```diff
                 const doc = this.document
+                this.loaded = true
                 afterLoad?.(doc)
```

And `render` asks for it:

```diff
     render() {
-        if (!this.#view) return
+        if (!this.#view?.loaded) return
         this.#view.render(this.#beforeRender({
```

### arrange-before-layout

"Start here" and the sentence rule set breaks of their own between the pages. These belong to one layout: before the next
one they have to be taken out and set again, once. The function `arrange`, given to the paginator, does that and returns
the place to show.

```diff
         if (!this.#view?.loaded) return
+        this.#anchor = this.arrange?.() ?? this.#anchor
         this.#view.render(this.#beforeRender({
```

### measure-again

A break of ours can add a page. The engine learns it only when the browser reports the new size, which is too late for a
turn in the same moment: the last page was left out. `measure` counts the pages at once.

```diff
     }
+    measure() {
+        this.#view?.expand()
+    }
     get scrolled() {
```

### anchor-on-this-page

A table wider than the page hangs over into the next one. After a turn the engine remembers the first text it sees as the
place of the reader. Here that was the part that hangs over, and its line begins on the page before: the next layout went
back there, and the turn was lost. The function `anchorFor`, given to the paginator, may name a better place.

```diff
         if (reason !== 'selection' && reason !== 'navigation' && reason !== 'anchor')
-            this.#anchor = range
+            this.#anchor = this.anchorFor?.(range) ?? range
         else this.#justAnchored = true
```

### no-hold-after-a-turn

For 100 ms after a turn without animation, or into another chapter, the engine ignored any new turn, so most of 50 fast
taps were lost. Now the next turn may
come as soon as this one is done. Taps that arrive during a turn are kept by whoever calls `next`.

```diff
         })
-        if (shouldGo || !this.hasAttribute('animated')) await wait(100)
         this.#locked = false
```

### two-pages-upright

An open Fold is higher than wide, and there the engine shows one page. The attribute `max-column-count-portrait` allows two.
It is watched:

```diff
         'flow', 'gap', 'margin',
-        'max-inline-size', 'max-block-size', 'max-column-count',
+        'max-inline-size', 'max-block-size', 'max-column-count', 'max-column-count-portrait',
     ]
```

And it is used:

```diff
             case 'max-column-count':
+            case 'max-column-count-portrait':
                 this.#top.style.setProperty('--_' + name, value)
```

### only-a-swipe-snaps

After every touch the engine moved to the nearest page, after a tap too. But the tap had just turned the page, so it went
forward and jumped back. Now only a touch that moved the page does this:

```diff
     #onTouchEnd() {
+        const swiped = this.#touchScrolled
         this.#touchScrolled = false
-        if (this.scrolled) return
+        if (this.scrolled || !swiped) return

```

A finger that trembles by less than 10 px is a tap and moves nothing. Chromium sees to that by itself; other browsers may
report each small movement, and `preventDefault` would then swallow the tap. A movement that can no longer be stopped is
not asked to.

```diff
         }
-        e.preventDefault()
         const touch = e.changedTouches[0]
         const x = touch.screenX, y = touch.screenY
         const dx = state.x - x, dy = state.y - y
+        if (!this.#touchScrolled && Math.hypot(dx, dy) < 10) return
+        if (e.cancelable) e.preventDefault()
         const dt = e.timeStamp - state.t
```

### one-movement-at-a-time

A touch or a turn while a page was still moving started a second movement beside the first. Both wrote the place, and a turn
was lost. Now the first one jumps to its end. Only a new layout drops it, because its goal is counted in old pages. A
movement that can be ended:

```diff
 const easeOutQuad = x => 1 - (1 - x) * (1 - x)
-const animate = (a, b, duration, ease, render) => new Promise(resolve => {
+const animate = (a, b, duration, ease, render, motion) => new Promise(resolve => {
     let start
+    let over = false
+    motion.end = jump => {
+        over = true
+        motion.dropped = !jump
+        if (jump) render(b)
+        resolve()
+    }
     const step = now => {
+        if (over) return
         if (document.hidden) {
```

The paginator knows the one that is under way:

```diff
         if (this.scrolled && this.#vertical) offset = -offset
+        const motion = {}
         if ((reason === 'snap' || smooth) && this.hasAttribute('animated')) return animate(
             element[scrollProp], offset, 300, easeOutQuad,
-            x => element[scrollProp] = x,
+            x => element[scrollProp] = x, this.#motion = motion,
         ).then(() => {
+            if (this.#motion === motion) this.#motion = null
+            if (motion.dropped) return
             this.#scrollBounds = [offset, this.atStart ? 0 : size, this.atEnd ? 0 : size]
```

A touch ends it:

```diff
     }
+    #motion = null
     #onTouchStart(e) {
+        this.#motion?.end(true)
         const touch = e.changedTouches[0]
```

A turn ends it:

```diff
         this.#locked = true
+        if (this.#motion) {
+            this.#motion.end(true)
+            await wait(0) // what follows that movement, maybe another chapter, begins first
+        }
+        await this.#going?.catch(() => {})
         const prev = dir === -1
```

A new layout drops it:

```diff
         if (!this.#view?.loaded) return
+        this.#motion?.end(false)
         this.#anchor = this.arrange?.() ?? this.#anchor
```

### one-chapter-at-a-time

A swipe over the end of a chapter and a tap right after it asked for two chapters at once. The frame of the first was
thrown away before it was ready, so its promise never ended, and no turn worked any more. Now one waits for the other:

```diff
     }
-    async #goTo({ index, anchor, select}) {
+    #going = null
+    #goTo(target) {
+        return this.#going = Promise.resolve(this.#going).catch(() => {}).then(() => this.#goToNow(target))
+    }
+    async #goToNow({ index, anchor, select }) {
         if (index === this.#index) await this.#display({ index, anchor, select })
```

Without a chapter there are no pages, and a swipe there would ask for the chapter after the next one:

```diff
         const state = this.#touchState
-        if (state.pinched) return
+        if (state.pinched || !this.#view?.loaded) return
         state.pinched = globalThis.visualViewport.scale > 1
```

The same at the end of a swipe:

```diff
     snap(vx, vy) {
+        if (!this.#view?.loaded) return
         const velocity = this.#vertical ? vy : vx
```
