// What a screen or a sheet needs in which nothing can be pressed: the arrow keys scroll only what has the focus.

/** The attributes of a content that takes the focus itself, named like its screen. Its ring is in layers.css. */
export const scrollWithKeys = (titleId: string) =>
  ({ role: "region", tabIndex: 0, "aria-labelledby": titleId }) as const;
