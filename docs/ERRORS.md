# ERRORS — every failure a reader can meet

Written by `pnpm generate`; never edited by hand. The codes and their owners are in [`errors.ts`](../packages/core/src/contracts/errors.ts), the words in `words/<language>.json` in the folder of the owner.

| Code | Owner | Language | What happened | What to do next |
|---|---|---|---|---|
| `RECORD_DAMAGED` | `core.contracts` | en | Part of the saved data is damaged and cannot be shown. | Remove it and add it again. Everything else works as before. |
| `RECORD_DAMAGED` | `core.contracts` | bg | Част от запазените данни е повредена и не може да се покаже. | Премахнете я и я добавете отново. Всичко останало работи както преди. |
| `RECORD_NEWER` | `core.contracts` | en | Part of the saved data comes from a newer version of the app. | Update the app to see it. Nothing is lost. |
| `RECORD_NEWER` | `core.contracts` | bg | Част от запазените данни е от по-нова версия на приложението. | Обновете приложението, за да се покаже. Нищо не е изгубено. |
| `READER_FILE_DAMAGED` | `core.contracts` | en | The file of this book is damaged, so the app cannot open it. | Download the book again from where you got it, and add the new file. |
| `READER_FILE_DAMAGED` | `core.contracts` | bg | Файлът на тази книга е повреден и приложението не може да го отвори. | Изтегли книгата отново оттам, откъдето я имаш, и добави новия файл. |
| `READER_FILE_LOCKED` | `core.contracts` | en | This book has copy protection (DRM). Only the app of the shop that sold it can open it. | Read it in the app of that shop, or look for the book without copy protection. |
| `READER_FILE_LOCKED` | `core.contracts` | bg | Тази книга е със защита срещу копиране (DRM). Отваря я само приложението на магазина, който я е продал. | Чети я в приложението на магазина или потърси книгата без защита. |
| `READER_FILE_TOO_LARGE` | `core.contracts` | en | The file of this book is too large for the app. | Look for a smaller edition, for example one with fewer pictures. |
| `READER_FILE_TOO_LARGE` | `core.contracts` | bg | Файлът на тази книга е твърде голям за приложението. | Потърси по-малко издание, например с по-малко картинки. |
| `STORAGE_BLOCKED` | `platform.storage` | en | The app cannot save anything on this device. | Close the app and open it again. In a browser, close its other tabs too, and use a normal window, not a private one. |
| `STORAGE_BLOCKED` | `platform.storage` | bg | Приложението не може да запази нищо на това устройство. | Затворете приложението и го отворете отново. В браузър затворете и другите му раздели и използвайте обикновен прозорец, а не „инкогнито“. |
| `STORAGE_FULL` | `platform.storage` | en | There is no space left on this device, so the last change was not saved. | Free up some space and try again. What was saved before is still there. |
| `STORAGE_FULL` | `platform.storage` | bg | На устройството няма свободно място и последната промяна не е запазена. | Освободете място и опитайте отново. Запазеното досега не е засегнато. |
| `FILE_NOT_READ` | `platform.files` | en | This file can no longer be read. | It may have been moved, changed or deleted. Find it on the device and add it again. |
| `FILE_NOT_READ` | `platform.files` | bg | Този файл вече не може да се прочете. | Може да е преместен, променен или изтрит. Намери го на устройството и го добави отново. |
| `FOLDER_NOT_TAKEN` | `platform.files` | en | This is a folder, and the app takes only files. | Open the folder and drop the files in it. |
| `FOLDER_NOT_TAKEN` | `platform.files` | bg | Това е папка, а приложението приема само файлове. | Отвори папката и пусни файловете от нея. |
| `NO_FILE_DROPPED` | `platform.files` | en | This is a link, a text or a picture from a page, not a file. | If a book is behind it, save the book on this device first. Then add the saved file. |
| `NO_FILE_DROPPED` | `platform.files` | bg | Това е връзка, текст или картинка от страница, а не файл. | Ако зад нея има книга, първо я запази на устройството. После добави запазения файл. |
| `APP_NOT_STARTED` | `shell.layers` | en | Hoglit has not opened yet. | Check the connection and load the page again. |
| `APP_NOT_STARTED` | `shell.layers` | bg | Hoglit все още не се е отворил. | Проверете връзката с интернет и заредете страницата отново. |
| `PART_NOT_SHOWN` | `shell.layers` | en | This part of the app did not open. | Try again. If that does not help, close the app and open it again. |
| `PART_NOT_SHOWN` | `shell.layers` | bg | Тази част от приложението не се отвори. | Опитайте отново. Ако това не помогне, затворете приложението и го отворете отново. |
| `FORMAT_UNKNOWN` | `shell.registry` | en | The app cannot open this kind of file. | If it is a book, look for it as an EPUB file and add that one. |
| `FORMAT_UNKNOWN` | `shell.registry` | bg | Приложението не може да отвори такъв файл. | Ако е книга, потърси я като EPUB файл и добави него. |
| `FORMAT_OFF` | `shell.registry` | en | The part of the app that opens books of this kind is switched off. | The book is not lost. If you switched this part off in Settings, turn it on there. Otherwise see whether there is an update of the app. |
| `FORMAT_OFF` | `shell.registry` | bg | Частта от приложението, която отваря такива книги, е изключена. | Книгата не е изгубена. Ако тази част е изключена от „Настройки“, включи я оттам. Ако не е, провери дали има обновление на приложението. |
| `ENGINE_NOT_LOADED` | `shell.registry` | en | The part of the app that opens this book did not load. | Check the connection and try again. |
| `ENGINE_NOT_LOADED` | `shell.registry` | bg | Частта от приложението, която отваря тази книга, не се зареди. | Провери връзката с интернет и опитай отново. |
| `SESSION_DAMAGED` | `shell.recorder` | en | The record of your last reading session is damaged and could not be kept. | You need to do nothing. What you read from now on is recorded as always. |
| `SESSION_DAMAGED` | `shell.recorder` | bg | Записът на последното ти четене е повреден и не можа да се запази. | Не е нужно да правиш нищо. Това, което четеш оттук нататък, се записва както винаги. |
| `WORDS_NOT_LOADED` | `shell.words` | en | Some texts did not load. | Check the connection and try again. |
| `WORDS_NOT_LOADED` | `shell.words` | bg | Някои текстове не се заредиха. | Проверете връзката и опитайте отново. |
