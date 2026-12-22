// Broken on purpose: the shell names a feature, so the feature can no longer be removed. Both are in the package
// app/, which is why the compiler sees nothing wrong here.
export const broken = import("../../features/notes/index.ts");
