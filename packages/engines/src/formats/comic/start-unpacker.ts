// The one way to the compiled unpacker (src/vendor/libarchive/). Only the worker takes it: 113 KB that nobody needs before a RAR or a 7z.
export { default as startUnpacker, type UnpackerDoor } from "../../vendor/libarchive/unpacker.js";
