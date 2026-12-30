package com.hoglit.app.copy

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import androidx.core.database.sqlite.transaction

/**
 * The one table of the copy. A record is cut into pieces, because Android reads a row only up to about two megabytes, and one that is
 * longer would keep all the others from being read too.
 */
class CopyTable(context: Context) : SQLiteOpenHelper(context, "copy.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) =
        db.execSQL("CREATE TABLE pieces (key TEXT NOT NULL, at INTEGER NOT NULL, json TEXT NOT NULL, PRIMARY KEY (key, at))")

    /** There is one version yet. The next one changes the table here. */
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    /** What is deleted here is written over, and not only forgotten. */
    override fun onConfigure(db: SQLiteDatabase) = db.rawQuery("PRAGMA secure_delete = ON", null).use { it.moveToFirst(); Unit }

    /** Returns every record, by its key. */
    fun readAll(): Map<String, String> {
        val records = LinkedHashMap<String, StringBuilder>()
        readableDatabase.rawQuery("SELECT key, json FROM pieces ORDER BY key, at", null).use { row ->
            while (row.moveToNext()) records.getOrPut(row.getString(0), ::StringBuilder).append(row.getString(1))
        }
        return records.mapValues { (_, json) -> json.toString() }
    }

    /** Keeps records, all of them or none. One without JSON goes; `isAll` lets every other one go too. */
    fun write(cells: List<Pair<String, String?>>, isAll: Boolean) {
        writableDatabase.transaction {
            if (isAll) delete("pieces", null, null)
            cells.forEach { (key, json) -> put(this, key, json) }
        }
    }

    private fun put(db: SQLiteDatabase, key: String, json: String?) {
        db.delete("pieces", "key = ?", arrayOf(key))
        json?.chunked(PIECE_LETTERS)?.forEachIndexed { at, piece ->
            val values = ContentValues().apply {
                put("key", key)
                put("at", at)
                put("json", piece)
            }
            db.insertOrThrow("pieces", null, values)
        }
    }

    private companion object {
        /** At most four bytes each. */
        const val PIECE_LETTERS = 200_000
    }
}
