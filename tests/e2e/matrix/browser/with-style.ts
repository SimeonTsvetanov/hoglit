// Styles that stand only while a check looks. They are no element of the page, so nothing on the screen moves in the
// tree, and a security policy that refuses `<style>` lets them pass.

/** Applies a style sheet to the whole page while some work runs. */
export async function withStyle<Found>(
  css: string,
  work: () => Found | Promise<Found>,
): Promise<Found> {
  const style = new CSSStyleSheet();
  style.replaceSync(css);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, style];
  try {
    return await work();
  } finally {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== style);
  }
}
