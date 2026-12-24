# Our changes to foliate-js

Twenty-three changes in 49 places. W1-02 tried fifteen on a real phone; the numbers behind them stand in
`docs/adr/002-how-a-page-of-a-book-is-shown.md`. Six came with W1-19: `one-frame`, `width-before-count`,
`fit-before-count`, `height-of-a-picture`, `page-of-a-box` and `no-swipe`; `margins-by-us` came with W1-43. Each change has a name, a reason, and what it takes
away (`-`) and puts in (`+`). `pnpm copied:write` makes them from top to bottom in the untouched files of `original/`, and
writes the result beside this document. A test fails when a file there is anything else.

**To change something,** edit or add a place here, then run `pnpm copied:write`. A place is a `diff` of whole lines, each
with its sign in front: `-`, `+`, or a space for a line that stays. The lines that stay and those that go have to stand in
the file exactly once at that moment: take a neighbour with you when they do not. No line numbers have to be kept right.

## paginator.js

### no-scripts-in-frame

A book may not run a script. The engine lets it, because in WebKit a tap in a frame without scripts did not arrive
(WebKit bug 218086). We keep the frame locked, and `engine.pages` lays a veil over it in such a browser.

The attribute `frame-scripts`, set on the paginator before a chapter is shown, brings the old behaviour back, to try the
other walls alone. Nothing that ships may set it.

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

Firefox tells the page of a change of the selection when its frame is gone, and a page without a window has no selection:

```diff
                 const sel = doc.getSelection()
-                if (!sel.rangeCount) return
+                if (!sel?.rangeCount) return
                 if (isPointerSelecting && sel.type === 'Range')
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

### one-frame

The engine made a new frame for each chapter. A browser needs about 40 ms for an empty one, and meanwhile the window was
blank and a tap of the reader landed on nothing. Now the next chapter takes the place of the one before in the same frame,
within one picture of the screen. What was done when a frame was ready gets a name:

```diff
         return new Promise(resolve => {
-            this.#iframe.addEventListener('load', () => {
+            const arrive = () => {
                 const doc = this.document
```

It is done at once when the frame is there already:

```diff
                 resolve()
-            }, { once: true })
-            this.#iframe.srcdoc = '<!doctype html><title>.</title><body></body>'
+            }
+            if (this.loaded) return arrive()
+            this.#iframe.addEventListener('load', arrive, { once: true })
+            this.#iframe.srcdoc = '<!doctype html><title>.</title><body></body>'
```

The size that is watched is that of the new body:

```diff
                 this.render(layout)
+                this.#observer.disconnect()
                 this.#observer.observe(doc.body)
```

The view is made once:

```diff
         if (src) {
-            const view = this.#createView()
+            const isNew = !this.#view
+            const view = this.#view ?? this.#createView()
```

And the event `load` comes once for each frame, or everybody who listens to it would listen twice in the same document. The
later ones are called `refill`:

```diff
                 doc.setBookSheets([])
-                onLoad?.({ doc, index })
+                onLoad?.({ doc, index, isNew })
```

```diff
                 this.setStyles(this.#styles)
-                this.dispatchEvent(new CustomEvent('load', { detail }))
+                this.dispatchEvent(new CustomEvent(detail.isNew ? 'load' : 'refill', { detail }))
```

### drawn-while-it-is-filled

The frame was not drawn until its chapter stood in it. While that is so Firefox tells no style of anything in it, and our
break before the place asks for one: a book that puts its paragraphs into one line opened on a page that did not begin with
the place. Nothing is painted in between, so nobody sees the frame empty.

```diff
                 this.loaded = true
+                // it needs to be visible for Firefox to get computed style
+                this.#iframe.style.display = 'block'
                 afterLoad?.(doc)
 
-                // it needs to be visible for Firefox to get computed style
-                this.#iframe.style.display = 'block'
                 const { vertical, rtl } = getDirection(doc)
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
turn in the same moment: the last page was left out. `measure` counts the pages at once. Nobody calls it yet: a break before
the place is set before the layout. The sentence rule of wave 3 sets its breaks after it.

```diff
     }
+    measure() {
+        this.#view?.expand()
+    }
     get scrolled() {
```

### width-before-count

After a new size of the window the engine counted the pages while the chapter still had its old width, and set the new one
only then. For a moment there were too many pages, and a turn could lead onto one without text. Now the width comes first:

```diff
             const otherSide = this.#vertical ? 'width' : 'height'
+            documentElement.style[side] = `${this.#size}px`
             const contentRect = this.#contentRange.getBoundingClientRect()
```

And not after the counting:

```diff
             this.#element.style[otherSide] = '100%'
-            documentElement.style[side] = `${this.#size}px`
             if (this.#overlayer) {
                 this.#overlayer.element.style.margin = '0'
```

### fit-before-count

A table with many columns is wider than a page, whatever its styles say, and that is known only once it is laid out. It
also grows when a picture in it arrives. The function `fit`, given to the paginator, may make such things smaller each time
before the pages are counted.

```diff
             documentElement.style[side] = `${this.#size}px`
+            this.container.fit?.()
             const contentRect = this.#contentRange.getBoundingClientRect()
```

### height-of-a-picture

The engine wrote the height of the page over the `max-height` of each picture, so an ornament that the book keeps small was
drawn at its full size. Now it only tells the styles how high a picture may be, and `page-styles.ts` keeps the smaller one.

```diff
                 : { 'height': `${height}px` }),
+            '--picture-height': `${height - margin * 2}px`,
             'padding': vertical ? `${gap / 2}px 0` : `0 ${gap / 2}px`,
```

The engine lays out with a margin already, and now needs it here:

```diff
-    columnize({ width, height, gap, columnWidth }) {
+    columnize({ width, height, margin, gap, columnWidth }) {
```

And it leaves the `max-height` alone:

```diff
-        const { width, height, margin } = this.#layout
+        const { width, margin } = this.#layout
         const vertical = this.#vertical
```

```diff
-            const { maxHeight, maxWidth } = doc.defaultView.getComputedStyle(el)
+            const { maxWidth } = doc.defaultView.getComputedStyle(el)
             setStylesImportant(el, {
-                'max-height': vertical
-                    ? (maxHeight !== 'none' && maxHeight !== '0px' ? maxHeight : '100%')
-                    : `${height - margin * 2}px`,
```

### page-of-a-box

Only the engine knows from which side the pages are counted: from the right in Hebrew, from the top in Japanese. The function
`pageAt` tells on which page a box begins. A box lies up to a pixel beside its page, because the browser gives parts of one.

```diff
     async #scrollToRect(rect, reason) {
         if (this.scrolled) {
             const offset = this.#getRectMapper()(rect).left - this.#margin
             return this.#scrollTo(offset, reason)
         }
-        const offset = this.#getRectMapper()(rect).left
-        return this.#scrollToPage(Math.floor(offset / this.size) + (this.#rtl ? -1 : 1), reason)
+        return this.#scrollToPage(this.pageAt(rect), reason)
     }
```

```diff
+    pageAt(rect) {
+        const offset = this.#getRectMapper()(rect).left + 1
+        return Math.floor(offset / this.size) + (this.#rtl ? -1 : 1)
+    }
     async #scrollToRect(rect, reason) {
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

### margins-by-us

The engine kept half of the `gap` free on each side of its pages, and then as much again inside of them. So the space between
two pages was as wide as the margins beside them, a hinge between them took twice its width from the text, and a page that
slides was cut off beside the text and not at the edge of the window. Now its pages begin at the edge:

```diff
             grid-template-columns:
-                minmax(var(--_half-gap), 1fr)
+                minmax(0, 1fr)
                 var(--_half-gap)
```

And they end there:

```diff
                 var(--_half-gap)
-                minmax(var(--_half-gap), 1fr);
+                minmax(0, 1fr);
```

`page-margins.ts` sets the widest page together with the gap, before each layout. The engine began a layout of its own then:

```diff
             case 'max-inline-size':
-                // needs explicit `render()` as it doesn't necessarily resize
                 this.#top.style.setProperty('--_' + name, value)
-                this.render()
                 break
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

### no-swipe

A finger that moves over the page drags it along. In our pages only a tap or a key turns, because the reader's place may
change only when he asks for it, and a drag ends where a piece of a chapter ends. The attribute `no-swipe` leaves the page
where it is:

```diff
     #onTouchMove(e) {
+        if (this.hasAttribute('no-swipe')) return
         const state = this.#touchState
```

Also when the drag selects text beyond the page, after which the engine turned by itself:

```diff
         const checkPointerSelection = debounce((range, sel) => {
-            if (!sel.rangeCount) return
+            if (!sel.rangeCount || this.hasAttribute('no-swipe')) return
             const selRange = sel.getRangeAt(0)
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
