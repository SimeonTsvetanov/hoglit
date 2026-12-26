#!/bin/bash
# Makes ../unpacker.js from the sources of libarchive and xz and from unpack.c: `bash build.sh <empty folder>`. Nobody has to run it to
# build the app. Needs emcc of Emscripten 3.1.6, which Ubuntu 24.04 has as the package "emscripten".
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "$1"

pool=http://archive.ubuntu.com/ubuntu/pool/main
curl -fsSO $pool/liba/libarchive/libarchive_3.8.11.orig.tar.xz
curl -fsSO $pool/x/xz-utils/xz-utils_5.8.4.orig.tar.xz
sha256sum --check <<'SUMS'
a3dc0872b1b39da34dc18ef1b944f0f11ffd37425d70ae04be679279f1cf43d2  libarchive_3.8.11.orig.tar.xz
4ce24038fd4221e0d13bc1a2de7a4db56e90b92b3bf75321f6c14be73f65de4b  xz-utils_5.8.4.orig.tar.xz
SUMS
for archive in *.tar.xz; do tar xf "$archive"; done
libarchive=libarchive-3.8.11
lzma=xz-5.8.4/src/liblzma

# Only what unpacks: no other library, and nothing that asks the system for its files, users or programs.
(cd xz-5.8.4 && emconfigure ./configure --host=wasm32-unknown-emscripten --disable-shared --disable-threads \
  --disable-encoders --enable-decoders=lzma1,lzma2,x86,delta,arm,arm64,armthumb,powerpc,sparc,riscv --enable-checks=crc32 \
  --disable-xz --disable-xzdec --disable-lzmadec --disable-lzmainfo --disable-scripts --disable-doc --disable-nls \
  --disable-lzip-decoder --disable-microlzma && emmake make -C src/liblzma) > xz.log 2>&1
(cd $libarchive && emconfigure ./configure --host=wasm32-unknown-emscripten --disable-shared --without-zlib --without-bz2lib \
  --without-libb2 --without-iconv --without-lz4 --without-zstd --without-lzma --without-openssl --without-xml2 --without-expat \
  --without-cng --disable-acl --disable-xattr --disable-bsdtar --disable-bsdcat --disable-bsdcpio --disable-bsdunzip) > libarchive.log 2>&1

parts="acl blake2s_ref blake2sp_ref check_magic cmdline crc32 cryptor digest entry entry_sparse entry_stat entry_strmode entry_xattr
  hmac pack_dev ppmd7 random rb read read_add_passphrase read_open_memory read_support_format_7zip read_support_format_rar
  read_support_format_rar5 string string_sprintf time util virtual"

# WASM=0 writes plain JavaScript: the security policy of the app allows no WebAssembly.
emcc -Oz -w -DHAVE_CONFIG_H -DHAVE_LZMA_H=1 -DHAVE_LIBLZMA=1 -DLIBARCHIVE_STATIC \
  -I$libarchive -I$libarchive/libarchive -I$lzma/api \
  $(printf "$libarchive/libarchive/archive_%s.c " $parts) "$here/unpack.c" $lzma/.libs/liblzma.a \
  -sWASM=0 --memory-init-file 0 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=startUnpacker -sENVIRONMENT=worker -sFILESYSTEM=0 \
  -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=2GB -sDYNAMIC_EXECUTION=0 -sEXPORTED_FUNCTIONS=_malloc,_free -o unpacker.mjs
mv unpacker.mjs "$here/../unpacker.js"
