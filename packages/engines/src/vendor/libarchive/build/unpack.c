/* The small door between the app and libarchive: it goes through a RAR or a 7z that lies in memory, one file after the other. */
#include <emscripten.h>
#include <string.h>
#include "archive.h"
#include "archive_entry.h"

static struct archive *opened;
static struct archive_entry *entry;

/* Goes to the beginning. Returns 0, or -1 for something that is neither a RAR nor a 7z. The bytes have to stay where they are. */
EMSCRIPTEN_KEEPALIVE int unpack_open(const void *bytes, size_t size) {
  if (opened) archive_read_free(opened);
  opened = archive_read_new();
  if (!opened) return -1;
  archive_read_support_format_rar(opened);
  archive_read_support_format_rar5(opened);
  archive_read_support_format_7zip(opened);
  return archive_read_open_memory(opened, bytes, size) == ARCHIVE_OK ? 0 : -1;
}

/* Returns 1 for a way of packing that libarchive does not know. It has no number for that, only a sentence. */
static int is_unknown_way(void) {
  const char *error = archive_error_string(opened);
  return error && strstr(error, "support"); /* also "Unsupported" */
}

/* Goes to the next file. Returns 1 for one, 0 at the end, -1 for damage, -2 for a password, -3 for an unknown way of packing. */
EMSCRIPTEN_KEEPALIVE int unpack_next(void) {
  for (;;) {
    int answer = archive_read_next_header(opened, &entry);
    if (answer == ARCHIVE_EOF) return 0;
    if (archive_read_has_encrypted_entries(opened) == 1) return -2;
    if (answer != ARCHIVE_OK && answer != ARCHIVE_WARN) return is_unknown_way() ? -3 : -1;
    if (archive_entry_filetype(entry) == AE_IFREG) return 1;
  }
}

/* The path of the file, which ends with a zero. */
EMSCRIPTEN_KEEPALIVE const char *unpack_name(void) {
  const char *name = archive_entry_pathname_utf8(entry);
  return name && *name ? name : archive_entry_pathname(entry);
}

/* How many bytes it has. */
EMSCRIPTEN_KEEPALIVE double unpack_size(void) { return (double)archive_entry_size(entry); }

/* Unpacks it. Returns how many bytes came: fewer than its size when it is damaged. */
EMSCRIPTEN_KEEPALIVE double unpack_read(char *into, size_t size) {
  size_t done = 0;
  while (done < size) {
    la_ssize_t count = archive_read_data(opened, into + done, size - done);
    if (count <= 0) break;
    done += (size_t)count;
  }
  return (double)done;
}
