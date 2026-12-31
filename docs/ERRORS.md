# ERRORS — every failure a reader can meet

Written by `pnpm generate`; never edited by hand. The codes and their owners are in [`errors.ts`](../packages/core/src/contracts/errors.ts), the words in `words/<language>.json` in the folder of the owner.

| Code | Owner | Language | What happened | What to do next |
|---|---|---|---|---|
| `RECORD_DAMAGED` | `core.contracts` | en | Part of the saved data is damaged and cannot be shown. | Remove it and add it again. Everything else works as before. |
| `RECORD_DAMAGED` | `core.contracts` | bg | Част от запазените данни е повредена и не може да се покаже. | Премахни я и я добави отново. Всичко останало работи както преди. |
| `RECORD_NEWER` | `core.contracts` | en | Part of the saved data comes from a newer version of the app. | Update the app to see it. Nothing is lost. |
| `RECORD_NEWER` | `core.contracts` | bg | Част от запазените данни е от по-нова версия на приложението. | Обнови приложението, за да се покаже. Нищо не е изгубено. |
| `READER_FILE_DAMAGED` | `core.contracts` | en | The file of this book is damaged, so the app cannot open it. | Download the book again from where you got it, and add the new file. |
| `READER_FILE_DAMAGED` | `core.contracts` | bg | Файлът на тази книга е повреден и приложението не може да го отвори. | Изтегли книгата отново оттам, откъдето я имаш, и добави новия файл. |
| `READER_FILE_LOCKED` | `core.contracts` | en | This book has copy protection (DRM). Only the app of the shop that sold it can open it. | Read it in the app of that shop, or look for the book without copy protection. |
| `READER_FILE_LOCKED` | `core.contracts` | bg | Тази книга е със защита срещу копиране (DRM). Отваря я само приложението на магазина, който я е продал. | Чети я в приложението на магазина или потърси книгата без защита. |
| `READER_FILE_PASSWORD` | `core.contracts` | en | This file is locked with a password, and the app cannot ask for it yet. | Save a copy of it without the password in another program, and add that one. |
| `READER_FILE_PASSWORD` | `core.contracts` | bg | Този файл е заключен с парола, а приложението още не може да я поиска. | Запази копие без паролата с друга програма и добави него. |
| `READER_FILE_NOT_UNPACKED` | `core.contracts` | en | The app cannot unpack this file, or it holds no comic. | If it is a comic, unpack it with another program, pack its pages as a ZIP file, and add that one. |
| `READER_FILE_NOT_UNPACKED` | `core.contracts` | bg | Приложението не може да разопакова този файл или в него няма комикс. | Ако е комикс, разопаковай го с друга програма, събери страниците му в ZIP файл и добави него. |
| `READER_FILE_TOO_LARGE` | `core.contracts` | en | The file of this book is too large for the app. | Look for a smaller edition, for example one with fewer pictures. |
| `READER_FILE_TOO_LARGE` | `core.contracts` | bg | Файлът на тази книга е твърде голям за приложението. | Потърси по-малко издание, например с по-малко картинки. |
| `STORAGE_BLOCKED` | `platform.storage` | en | The app cannot save anything on this device. | Close the app and open it again. In a browser, close its other tabs too, and use a normal window, not a private one. |
| `STORAGE_BLOCKED` | `platform.storage` | bg | Приложението не може да запази нищо на това устройство. | Затвори приложението и го отвори отново. В браузър затвори и другите му раздели и използвай обикновен прозорец, а не „инкогнито“. |
| `STORAGE_FULL` | `platform.storage` | en | There is no space left on this device, so the last change was not saved. | Free up some space and try again. What was saved before is still there. |
| `STORAGE_FULL` | `platform.storage` | bg | На устройството няма свободно място и последната промяна не е запазена. | Освободи място и опитай отново. Запазеното досега не е засегнато. |
| `FILE_NOT_READ` | `platform.files` | en | This file can no longer be read. | It may have been moved, changed or deleted. Find it on the device and add it again. |
| `FILE_NOT_READ` | `platform.files` | bg | Този файл вече не може да се прочете. | Може да е преместен, променен или изтрит. Намери го на устройството и го добави отново. |
| `FILE_NOT_SAVED` | `platform.files` | en | The file was not saved. | The device may be full. Make some room, or choose another place, and try again. |
| `FILE_NOT_SAVED` | `platform.files` | bg | Файлът не се запази. | Може би устройството е пълно. Освободи място или избери друго място и опитай отново. |
| `FOLDER_NOT_TAKEN` | `platform.files` | en | This is a folder, and the app takes only files. | Open the folder and drop the files in it. |
| `FOLDER_NOT_TAKEN` | `platform.files` | bg | Това е папка, а приложението приема само файлове. | Отвори папката и пусни файловете от нея. |
| `NO_FILE_DROPPED` | `platform.files` | en | This is a link, a text or a picture from a page, not a file. | If a book is behind it, save the book on this device first. Then add the saved file. |
| `NO_FILE_DROPPED` | `platform.files` | bg | Това е връзка, текст или картинка от страница, а не файл. | Ако зад нея има книга, първо я запази на устройството. После добави запазения файл. |
| `SERVER_NOT_REACHED` | `platform.net` | en | The server cannot be reached. | Check the connection and try again. |
| `SERVER_NOT_REACHED` | `platform.net` | bg | Няма връзка със сървъра. | Провери връзката с интернет и опитай пак. |
| `SERVER_BUSY` | `platform.net` | en | The server cannot answer right now. | Try again in a few minutes. Nothing on this device was lost. |
| `SERVER_BUSY` | `platform.net` | bg | Сървърът не може да отговори в момента. | Опитай пак след няколко минути. На това устройство нищо не е изгубено. |
| `SIGN_IN_FAILED` | `platform.identity` | en | Signing in did not work. | Try again. The app works as before without it, and nothing was lost. |
| `SIGN_IN_FAILED` | `platform.identity` | bg | Влизането не стана. | Опитай пак. Приложението работи и без него, нищо не е изгубено. |
| `SIGN_IN_IMPOSSIBLE` | `platform.identity` | en | This phone has no Google account to sign in with. | Add one in the settings of the phone and try again. |
| `SIGN_IN_IMPOSSIBLE` | `platform.identity` | bg | На този телефон няма Google профил, с който да влезеш. | Добави профил от настройките на телефона и опитай пак. |
| `SIGN_IN_NOT_OPEN` | `platform.profile` | en | Signing in is not open to everybody yet. | Everything works without it, and nothing on this device has changed. Try again after one of the next versions. |
| `SIGN_IN_NOT_OPEN` | `platform.profile` | bg | Влизането още не е отворено за всички. | Всичко работи и без него, а на това устройство нищо не се е променило. Опитай пак след някоя от следващите версии. |
| `SIGN_IN_INVITED_ONLY` | `platform.profile` | en | A new profile needs an invitation for now. | Write the code of your invitation. Everything works without a profile too. |
| `SIGN_IN_INVITED_ONLY` | `platform.profile` | bg | Нов профил засега се прави само с покана. | Напиши кода от поканата. Всичко работи и без профил. |
| `SIGN_IN_ENDED` | `platform.profile` | en | This device is signed out. | Sign in again. Everything on this device is still here. |
| `SIGN_IN_ENDED` | `platform.profile` | bg | Това устройство вече не е в профила ти. | Влез отново. Всичко на устройството си е тук. |
| `PROFILE_FULL` | `platform.profile` | en | Your profile takes no more. | Write to us from Help. Everything on this device is still here. |
| `PROFILE_FULL` | `platform.profile` | bg | Профилът ти не побира повече. | Пиши ни от Помощ. Всичко на това устройство си е тук. |
| `FILE_EMPTY` | `shell.import` | en | There is nothing in this file. | Perhaps it was not downloaded to the end. Get it again and add the new one. |
| `FILE_EMPTY` | `shell.import` | bg | В този файл няма нищо. | Може да не се е изтеглил докрай. Изтегли го отново и добави новия. |
| `FORMAT_NOT_TAKEN` | `shell.import` | en | This file is in the format {format}, which the app does not open. | Look for the book as an EPUB or FB2 file and add that one. |
| `FORMAT_NOT_TAKEN` | `shell.import` | bg | Този файл е във формат {format}, който приложението не отваря. | Потърси книгата като EPUB или FB2 файл и добави него. |
| `FORMAT_OLD_OFFICE` | `shell.import` | en | This file comes from an old version of Word or another Office program, or it has a password. The app does not open such files. | Open it in its program, save it as DOCX without a password, and add the new file. |
| `FORMAT_OLD_OFFICE` | `shell.import` | bg | Този файл е от стара версия на Word или на друга офис програма, или е с парола. Приложението не отваря такива файлове. | Отвори го в програмата му, запиши го като DOCX без парола и добави новия файл. |
| `NO_SPACE_FOR_BOOK` | `shell.import` | en | There is not enough space for this book, so it was not added. It needs {needed}, and the books in the app already take up {used}. | Free up some space on the device and add the book again. What was there before has not changed. |
| `NO_SPACE_FOR_BOOK` | `shell.import` | bg | Няма достатъчно място за тази книга и тя не е добавена. Нужни са ѝ {needed}, а книгите в приложението вече заемат {used}. | Освободи място на устройството и я добави отново. Каквото имаше досега, не е засегнато. |
| `BOOKS_NOT_ARRIVED` | `shell.import` | en | The app was closed while it was adding books. These did not arrive: {names}. | Add them again. What was added before is still there. |
| `BOOKS_NOT_ARRIVED` | `shell.import` | bg | Приложението беше затворено, докато добавяше книги. Тези не пристигнаха: {names}. | Добави ги отново. Добавеното преди тях си е на място. |
| `FONT_NOT_LOADED` | `feature.reader` | en | This font is not on your device yet, so the page keeps its letters. | Check the connection and choose the font again. |
| `FONT_NOT_LOADED` | `feature.reader` | bg | Този шрифт още не е на устройството ти и страницата остава с досегашните букви. | Провери връзката и избери шрифта отново. |
| `FONT_NOT_TAKEN` | `feature.reader` | en | {names}: not a font, or the file is damaged. | Choose a file that ends in .ttf, .otf, .woff or .woff2, or download it again. |
| `FONT_NOT_TAKEN` | `feature.reader` | bg | {names}: не е шрифт или файлът е повреден. | Избери файл, който завършва на .ttf, .otf, .woff или .woff2, или го изтегли отново. |
| `FONT_READER_NOT_LOADED` | `feature.reader` | en | The part of the app that adds fonts did not load. | Check the connection and try again. |
| `FONT_READER_NOT_LOADED` | `feature.reader` | bg | Частта за добавяне на шрифтове не се зареди. | Провери връзката с интернет и опитай пак. |
| `OWN_FONT_GONE` | `feature.reader` | en | The file of this font is not on your device any more. | Take the font away and add it again. |
| `OWN_FONT_GONE` | `feature.reader` | bg | Файлът на този шрифт вече не е на устройството ти. | Махни шрифта и го добави отново. |
| `BOOK_STILL_OPEN` | `feature.library` | en | This book is open in another window, so it stays on your shelf. | Close it there and remove it again. |
| `BOOK_STILL_OPEN` | `feature.library` | bg | Тази книга е отворена в друг прозорец и затова остава на рафта ти. | Затвори я там и я махни отново. |
| `BOOK_NOT_REMOVED` | `feature.library` | en | The book is still on your shelf, because something went wrong in the app. | Close the app, open it again and try once more. |
| `BOOK_NOT_REMOVED` | `feature.library` | bg | Книгата още е на рафта ти, защото нещо в приложението се обърка. | Затвори приложението, отвори го отново и опитай пак. |
| `LICENCES_NOT_LOADED` | `feature.help` | en | The licences cannot be shown now. | Check the connection, close this screen and open it again. |
| `LICENCES_NOT_LOADED` | `feature.help` | bg | Лицензите не могат да се покажат сега. | Провери връзката, затвори този екран и го отвори отново. |
| `SOUND_NOT_PLAYED` | `feature.player` | en | This recording cannot be played now. | Press Play once more. If it stays silent, this device does not play such files: add the book as MP3 or M4B. |
| `SOUND_NOT_PLAYED` | `feature.player` | bg | Този запис не може да се пусне сега. | Натисни „Пусни“ още веднъж. Ако пак не се чуе нищо, това устройство не пуска такива файлове: добави книгата като MP3 или M4B. |
| `VOICE_FAILED` | `feature.readaloud` | en | The voice of this device stopped. | Press Play to go on. If it stops again, choose another voice. |
| `VOICE_FAILED` | `feature.readaloud` | bg | Гласът на устройството спря. | Натисни „Пусни“, за да продължи. Ако пак спре, избери друг глас. |
| `NO_VOICE` | `feature.readaloud` | en | This device has no voice for the language of this book. | Add one in the settings of the device, under text-to-speech, and try again. |
| `NO_VOICE` | `feature.readaloud` | bg | Това устройство няма глас за езика на книгата. | Добави го от настройките на устройството, в „Преобразуване на текст в говор“, и опитай пак. |
| `VOICES_NOT_HERE` | `feature.readaloud` | en | This device has no voice for the language of this book. | We have six. Listen to them and download them if you like them. |
| `VOICES_NOT_HERE` | `feature.readaloud` | bg | Това устройство няма глас за езика на книгата. | Ние имаме шест. Чуй ги и ги свали, ако ти харесат. |
| `VOICES_NOT_KEPT` | `feature.readaloud` | en | The voices did not fit on this device. | Free some space and try again. What is here already is not downloaded again. |
| `VOICES_NOT_KEPT` | `feature.readaloud` | bg | Гласовете не се побраха на това устройство. | Освободи малко място и опитай пак. Което вече е свалено, не се сваля отново. |
| `VOICES_CHANGED` | `feature.readaloud` | en | The voices arrived damaged, or for another version of the app. | Try again. If it happens again, update the app. |
| `VOICES_CHANGED` | `feature.readaloud` | bg | Гласовете дойдоха повредени или за друга версия на приложението. | Опитай пак. Ако се повтори, обнови приложението. |
| `DICTIONARY_NOT_TAKEN` | `feature.lookup` | en | {names}: not a dictionary that Hoglit can read, or the file is damaged. | Choose a StarDict dictionary as a ZIP, or all its files together: .ifo, .idx and .dict.dz. |
| `DICTIONARY_NOT_TAKEN` | `feature.lookup` | bg | {names}: не е речник, който Hoglit може да прочете, или файлът е повреден. | Избери речник StarDict като ZIP или всичките му файлове заедно: .ifo, .idx и .dict.dz. |
| `DICTIONARY_DAMAGED` | `feature.lookup` | en | This dictionary cannot be read any more. | Remove it in Settings and add it again. |
| `DICTIONARY_DAMAGED` | `feature.lookup` | bg | Този речник вече не може да се прочете. | Махни го от Настройки и го добави отново. |
| `DICTIONARY_NOT_LOADED` | `feature.lookup` | en | The dictionary did not load. | Check the connection and try again. |
| `DICTIONARY_NOT_LOADED` | `feature.lookup` | bg | Речникът не се зареди. | Провери връзката с интернет и опитай пак. |
| `BACKUP_UNKNOWN` | `feature.backup` | en | This file is not a Hoglit backup. | Choose the file whose name begins with “Hoglit backup”. |
| `BACKUP_UNKNOWN` | `feature.backup` | bg | Този файл не е копие от Hoglit. | Избери файла, чието име започва с „Hoglit“. |
| `BACKUP_DAMAGED` | `feature.backup` | en | This backup is damaged or not whole. | Copy the file to this device again, or choose an older one. Nothing here has changed. |
| `BACKUP_DAMAGED` | `feature.backup` | bg | Това копие е повредено или не е цяло. | Копирай файла на устройството отново или избери по-старо копие. Тук нищо не е променено. |
| `BACKUP_NEWER` | `feature.backup` | en | A newer version of Hoglit made this backup. | Update the app and try again. |
| `BACKUP_NEWER` | `feature.backup` | bg | Това копие е направено с по-нова версия на Hoglit. | Обнови приложението и опитай пак. |
| `APP_NOT_STARTED` | `shell.layers` | en | Hoglit has not opened yet. | Check the connection and load the page again. |
| `APP_NOT_STARTED` | `shell.layers` | bg | Hoglit все още не се е отворил. | Провери връзката с интернет и зареди страницата отново. |
| `PAGE_NOT_KEPT` | `shell.layers` | en | This page is not on this device yet. | Check the connection and load the page again. |
| `PAGE_NOT_KEPT` | `shell.layers` | bg | Тази страница още не е на устройството ти. | Провери връзката с интернет и зареди страницата отново. |
| `PART_NOT_SHOWN` | `shell.layers` | en | This part of the app did not open. | Try again. If that does not help, close the app and open it again. |
| `PART_NOT_SHOWN` | `shell.layers` | bg | Тази част от приложението не се отвори. | Опитай отново. Ако това не помогне, затвори приложението и го отвори отново. |
| `FORMAT_UNKNOWN` | `shell.registry` | en | The app cannot open this kind of file. | If it is a book, look for it as an EPUB or FB2 file and add that one. |
| `FORMAT_UNKNOWN` | `shell.registry` | bg | Приложението не може да отвори такъв файл. | Ако е книга, потърси я като EPUB или FB2 файл и добави него. |
| `FORMAT_OFF` | `shell.registry` | en | The part of the app that opens books of this kind is switched off. | The book is not lost. If you switched this part off in Settings, turn it on there. Otherwise see whether there is an update of the app. |
| `FORMAT_OFF` | `shell.registry` | bg | Частта от приложението, която отваря такива книги, е изключена. | Книгата не е изгубена. Ако тази част е изключена от „Настройки“, включи я оттам. Ако не е, провери дали има обновление на приложението. |
| `ENGINE_NOT_LOADED` | `shell.registry` | en | The part of the app that opens this book did not load. | Check the connection and try again. |
| `ENGINE_NOT_LOADED` | `shell.registry` | bg | Частта от приложението, която отваря тази книга, не се зареди. | Провери връзката с интернет и опитай отново. |
| `SESSION_DAMAGED` | `shell.recorder` | en | The record of your last reading session is damaged and could not be kept. | You need to do nothing. What you read from now on is recorded as always. |
| `SESSION_DAMAGED` | `shell.recorder` | bg | Записът на последното ти четене е повреден и не можа да се запази. | Не е нужно да правиш нищо. Това, което четеш оттук нататък, се записва както винаги. |
| `BOOKS_ARRIVING` | `shell.recorder` | en | Nothing was deleted yet: books are being added right now. | Wait until they are on the shelf and try again. If the app is open in another window too, close that one. |
| `BOOKS_ARRIVING` | `shell.recorder` | bg | Още нищо не е изтрито: в момента се добавят книги. | Изчакай ги да се появят на рафта и опитай отново. Ако приложението е отворено и в друг прозорец, затвори го там. |
| `HISTORY_NOT_DELETED` | `shell.recorder` | en | Nothing was deleted, because something went wrong in the app. | Close the app, open it again and try once more. |
| `HISTORY_NOT_DELETED` | `shell.recorder` | bg | Нищо не е изтрито, защото нещо в приложението се обърка. | Затвори приложението, отвори го отново и опитай пак. |
| `WORDS_NOT_LOADED` | `shell.words` | en | Some texts did not load. | Check the connection and try again. |
| `WORDS_NOT_LOADED` | `shell.words` | bg | Някои текстове не се заредиха. | Провери връзката и опитай отново. |
