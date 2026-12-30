// The sheet of a free book: what it is, the button that brings it, the hedgehog on the way, and then the way into the book.
import { netPort } from "@app/platform/net";
import type { ReactNode } from "react";
import { closeScreen, FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button, TextLink } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useLaterWords,
  useWords,
  writeBytes,
  writeMinutes,
} from "../../../shell/words/index.ts";
import { chosenBook } from "../chosen-book.ts";
import type { FreeBook } from "../free-book.ts";
import { canBring, libraryOf, pageOf } from "../libraries.ts";
import { useFetching } from "../use-fetching.ts";
import { cataloguesWords, freeWords } from "../words.ts";
import { BookComing } from "./book-coming.tsx";
import { CoverOf } from "./free-covers.tsx";
import "./catalogue.css";

/** How many bytes a minute of speech has: 64 kilobits a second, as LibriVox makes its files. */
const BYTES_PER_MINUTE = (64_000 / 8) * 60;

/** Shows the book that was chosen last. After a start of the app there is none. */
export function FreeBookSheet({ context }: PartProps): ReactNode {
  const say = useWords(cataloguesWords);
  const words = useLaterWords(freeWords);
  if (words === "missing") throw new Error("The texts of the free books did not load.");
  const book = chosenBook();
  if (words === "loading") return <Sheet title={book?.title ?? say("title")}>{null}</Sheet>;
  return book ? <OneBook context={context} book={book} /> : <NoBook />;
}

function NoBook(): ReactNode {
  const say = useWords(freeWords);
  return (
    <Sheet title={say("gone")} isToRead>
      <p>{say("gone.text")}</p>
    </Sheet>
  );
}

interface OneBookProps extends PartProps {
  readonly book: FreeBook;
}

function OneBook({ context, book }: OneBookProps): ReactNode {
  const fetching = useFetching(context, book);
  const { way, take, stop } = fetching;
  return (
    <Sheet title={book.title} isTall>
      {way.at === "there" ? (
        <div className="catalogue-one">
          <CoverOf {...book} />
          <Facts {...book} />
          {way.failure && <FailureNote failure={way.failure} />}
          <TakeIt context={context} book={book} onTake={() => void take()} />
          <Rights />
        </div>
      ) : (
        <BookComing
          {...{ book, way }}
          onStop={stop}
          onMore={() => {
            closeScreen("sheet.free-book");
          }}
        />
      )}
    </Sheet>
  );
}

function Facts({ author, language, medium, much }: FreeBook): ReactNode {
  const say = useWords(freeWords);
  const [appLanguage] = useLanguage();
  const bytes = medium === "text" ? much * 1024 : much * BYTES_PER_MINUTE;
  return (
    <div className="catalogue-facts">
      {author !== "" && <p className="catalogue-author">{author}</p>}
      <p className="catalogue-note">
        {fillText(say(`facts.${medium}`), {
          language: say(`language.${language}`),
          size: writeBytes(bytes, appLanguage),
          ...(medium === "audio" && { time: writeMinutes(much, appLanguage) }),
        })}
      </p>
    </div>
  );
}

/** Here and not below the covers: more of them come, so that nobody gets to the end. */
function Rights(): ReactNode {
  const say = useWords(freeWords);
  return <p className="catalogue-note">{say("rights")}</p>;
}

interface TakeItProps extends OneBookProps {
  readonly onTake: () => void;
}

/** The button that brings it, or the way to its library where only the reader can take it. */
function TakeIt({ context, book, onTake }: TakeItProps): ReactNode {
  const say = useWords(freeWords);
  const library = libraryOf(book);
  const link = (
    <TextLink href={pageOf(book)} target="_blank" rel="noreferrer">
      {fillText(say("page"), { library })}
    </TextLink>
  );
  if (!canBring(book, context.bodyOf(netPort))) {
    return (
      <div className="catalogue-act">
        {link}
        <p className="catalogue-note">{fillText(say("by.hand"), { library })}</p>
      </div>
    );
  }
  return (
    <div className="catalogue-act">
      <Button kind="main" onClick={onTake}>
        {say("take")}
      </Button>
      <p className="catalogue-note">{fillText(say("from"), { library })}</p>
      {link}
    </div>
  );
}
